/*
 * Auto Crop for IINA 1.4.4+
 *
 * Press C once to analyze the current local video with FFmpeg cropdetect and
 * apply the detected crop. Press C again to remove only this plugin's filter.
 */

const { core, event, file, menu, mpv, utils, console, preferences } = iina;

const FILTER_LABEL = "@autocrop_ultrawide";
const LEGACY_FILTER_LABEL = "@fitheight";
// Earlier caches contain candidates without multi-point validation.
const CACHE_PATH = "@data/crops-v7.json";
// Experimental top/bottom bar threshold; production cache is never read or written.
const MIN_VERTICAL_BAR_FRACTION = 0.03;
const DEBUG_DIRECTORY = "@data/diagnostics";
const DEBUG_PATH = `${DEBUG_DIRECTORY}/autocrop-debug.jsonl`;
const DEBUG_PREVIOUS_PATH = `${DEBUG_DIRECTORY}/autocrop-debug.previous.jsonl`;
const DEBUG_MAX_BYTES = 1048576;
const DISCOVERY_POINTS = [0.30, 0.03, 0.53, 0.83, 0.12];
const VALIDATION_VERSION = 1;
const VALIDATION_POINTS = [0.03, 0.53, 0.12, 0.83, 0.22, 0.67, 0.41, 0.93, 0.075, 0.75, 0.36, 0.61];
const SAMPLE_SECONDS = 0.5;
const SAMPLE_WIDTH = 384;
// Four seconds gives cropdetect enough frames to settle while keeping the
// first toggle responsive even for software-decoded 2160p sources.
const ANALYSIS_SECONDS = 4;
const ANALYSIS_OSD_REFRESH_MS = 500;

let cropIsActive = false;
let sessionCandidate = null;
let manualActivationGeneration = -1;
let activeAnalysis = null;
let fileGeneration = 0;
let cropCache = loadCropCache();
let pendingAnalyses = 0;

function diagnosticsEnabled() {
  return preferences.get("diagnosticsEnabled") === true;
}

function diagnosticEpoch() {
  return Number(preferences.get("diagnosticEpoch")) || 0;
}

function cacheEpoch() {
  return Number(preferences.get("cacheEpoch")) || 0;
}

function canLog(analysis) {
  return analysis.debugEnabled && diagnosticsEnabled() && analysis.debugEpoch === diagnosticEpoch();
}

function utf8Size(text) {
  let size = 0;
  for (const character of text) {
    const point = character.codePointAt(0);
    size += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
  }
  return size;
}

function boundedLog(text) {
  const lines = text.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  const kept = [];
  let size = 0;
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index] + "\n";
    const bytes = utf8Size(line);
    if (size + bytes > DEBUG_MAX_BYTES) break;
    kept.push(line);
    size += bytes;
  }
  return kept.reverse().join("");
}

async function ensureDiagnosticDirectory() {
  if (file.exists(DEBUG_DIRECTORY)) return;
  const directory = utils.resolvePath(DEBUG_DIRECTORY);
  if (!directory) throw new Error("Could not resolve diagnostics directory");
  const result = await utils.exec("/bin/mkdir", ["-p", directory]);
  if (result.status !== 0) throw new Error(`Could not create diagnostics directory: ${result.stderr || result.status}`);
}

function debugRecord(analysis, stage, details = {}) {
  if (!canLog(analysis)) return;
  try {
    if (!analysis.debugRecords) analysis.debugRecords = [];
    analysis.debugRecords.push(JSON.stringify({
      timestamp: new Date().toISOString(), version: "1.5.0-rc.3", minVerticalBarFraction: MIN_VERTICAL_BAR_FRACTION,
      path: analysis.path, stage, ...details,
    }));
  } catch (error) {
    console.warn(`Could not collect crop diagnostics: ${error}`);
  }
}

async function flushDebug(analysis) {
  if (!canLog(analysis) || !analysis.debugRecords?.length) return;
  try {
    await ensureDiagnosticDirectory();
    if (!canLog(analysis)) return;
    const batch = boundedLog(analysis.debugRecords.join("\n") + "\n");
    let previous = file.exists(DEBUG_PATH) ? file.read(DEBUG_PATH) : "";
    if (utf8Size(previous) + utf8Size(batch) > DEBUG_MAX_BYTES) {
      file.write(DEBUG_PREVIOUS_PATH, boundedLog(previous));
      previous = "";
    }
    file.write(DEBUG_PATH, previous + batch);
  } catch (error) {
    console.warn(`Could not save crop diagnostics: ${error}`);
  }
}

function show(message) {
  core.osd(message);
}

function isCurrentAnalysis(analysis) {
  return activeAnalysis === analysis && analysis.generation === fileGeneration &&
    core.status.url === analysis.path && !core.status.idle;
}

function refreshAnalysisOSD(analysis) {
  if (!isCurrentAnalysis(analysis)) return;
  show("Auto Crop: analyzing...");
  analysis.timer = setTimeout(() => refreshAnalysisOSD(analysis), ANALYSIS_OSD_REFRESH_MS);
}

function stopAnalysisOSD(analysis) {
  if (!analysis) return;
  clearTimeout(analysis.timer);
  if (activeAnalysis === analysis) activeAnalysis = null;
  updateDiagnosticMenu();
}

function loadCropCache() {
  try {
    if (!file.exists(CACHE_PATH)) return {};
    const parsed = JSON.parse(file.read(CACHE_PATH));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (error) {
    console.warn(`Could not read crop cache: ${error}`);
    return {};
  }
}

function saveCropCache() {
  try {
    if (activeAnalysis) {
      if (activeAnalysis.cacheEpoch !== cacheEpoch()) {
        cropCache = loadCropCache();
        return;
      }
      cropCache = {...loadCropCache(), [activeAnalysis.path]: cropCache[activeAnalysis.path]};
    }
    file.write(CACHE_PATH, JSON.stringify(cropCache));
  } catch (error) {
    // Crop still works if the cache cannot be saved.
    console.warn(`Could not save crop cache: ${error}`);
  }
}

function isValidCrop(crop, source) {
  return Boolean(crop) &&
    Boolean(source) &&
    Number.isFinite(crop.width) &&
    Number.isFinite(crop.height) &&
    Number.isFinite(crop.x) &&
    Number.isFinite(crop.y) &&
    Number.isFinite(source.width) &&
    Number.isFinite(source.height) &&
    crop.width >= 2 &&
    crop.height >= 2 &&
    crop.x >= 0 &&
    crop.y >= 0 &&
    crop.width === source.width &&
    crop.x === 0 &&
    crop.height <= source.height &&
    crop.y + crop.height <= source.height &&
    ((source.height - crop.height) / source.height) >= MIN_VERTICAL_BAR_FRACTION &&
    crop.value === `${crop.width}:${crop.height}:${crop.x}:${crop.y}`;
}

function isValidCachedCrop(crop) {
  return Boolean(crop) && isValidCrop(crop, {
    width: crop.sourceWidth,
    height: crop.sourceHeight,
  });
}

function rememberedDecision(path) {
  const entry = cropCache[path];
  if (!entry || entry.validation !== VALIDATION_VERSION) return null;
  if (["variable", "no-bars", "side-bars"].includes(entry.state)) return entry;
  return entry.state === "on" && isValidCachedCrop(entry.crop) ? entry : null;
}

function presentDecision(entry) {
  if (entry.state === "on") applyCrop(entry.crop);
  else show({
    variable: "Auto Crop: OFF [variable aspect ratio]",
    "no-bars": "Auto Crop: OFF [not needed]",
    "side-bars": "Auto Crop: OFF [side bars not supported]",
    uncertain: "Auto Crop: OFF [analysis inconclusive]",
  }[entry.state]);
}

function findTool(name) {
  // GUI applications often do not inherit Homebrew's PATH, so test its two
  // standard macOS locations before falling back to PATH.
  const candidates = [
    `/opt/homebrew/bin/${name}`,
    `/usr/local/bin/${name}`,
    name,
  ];

  for (const candidate of candidates) {
    if (utils.fileInPath(candidate)) return candidate;
  }
  return null;
}

function removeCrop(showMessage) {
  try {
    mpv.command("vf", ["remove", FILTER_LABEL]);
    mpv.command("vf", ["remove", LEGACY_FILTER_LABEL]);
  } catch (error) {
    console.warn(`Could not remove crop filter: ${error}`);
  }
  cropIsActive = false;
  if (showMessage) show("Auto Crop: OFF");
}

function latestCrop(stderr, source) {
  const expression = /crop=(\d+):(\d+):(\d+):(\d+)/g;
  let match;
  let latest = null;

  while ((match = expression.exec(stderr)) !== null) {
    latest = {
      width: Number(match[1]),
      height: Number(match[2]),
      x: Number(match[3]),
      y: Number(match[4]),
      value: `${match[1]}:${match[2]}:${match[3]}:${match[4]}`,
    };
  }

  if (latest && !isValidCrop(latest, source)) {
    console.log(
      `Rejected unsafe crop ${latest.value} for ${source.width}x${source.height}: ` +
      "Auto Crop only removes top/bottom bars.",
    );
    return null;
  }
  return latest;
}

async function sourceDimensions(ffprobe, path) {
  const result = await utils.exec(ffprobe, [
    "-v", "error",
    "-select_streams", "v:0",
    "-show_entries", "stream=width,height:format=duration",
    "-of", "json",
    path,
  ]);

  if (result.status !== 0) return null;

  try {
    const metadata = JSON.parse(result.stdout || "{}");
    const stream = metadata.streams?.[0];
    const source = {
      width: Number(stream?.width),
      height: Number(stream?.height),
      duration: Number(metadata.format?.duration),
    };
    return Number.isFinite(source.width) && Number.isFinite(source.height) &&
      source.width >= 2 && source.height >= 2 ? source : null;
  } catch (error) {
    console.warn(`Could not read source dimensions: ${error}`);
    return null;
  }
}

async function detectCrop(ffmpeg, path, source, fraction = 0.30) {
  const start = Math.max(0, Math.min(source.duration * fraction, source.duration - ANALYSIS_SECONDS)).toFixed(3);
  const result = await utils.exec(ffmpeg, [
    "-hide_banner",
    "-nostdin",
    "-loglevel", "info",
    "-ss", start,
    "-i", path,
    "-t", String(ANALYSIS_SECONDS),
    "-map", "0:v:0",
    // A 0..1 value is scaled by FFmpeg to the input bit depth. This is
    // equivalent to 24/255 for 8-bit and also works with 10-bit limited black.
    "-vf", "cropdetect=limit=0.094117647:round=2:reset=0",
    "-an",
    "-sn",
    "-dn",
    "-f", "null",
    "-",
  ]);

  if (result.status !== 0) {
    throw new Error(`FFmpeg exited with status ${result.status}`);
  }
  return latestCrop(result.stderr || "", source);
}

// bbox independently measures non-black pixels on grayscale miniatures.
// Require broad illuminated content; dark edges do not imply side cropping.
function pixelBounds(stderr) {
  return [...stderr.matchAll(/\[Parsed_bbox_[^\]]+\][^\n]*x1:(\d+) x2:(\d+) y1:(\d+) y2:(\d+) w:(\d+) h:(\d+)/g)]
    .map(m => ({x1: +m[1], x2: +m[2], y1: +m[3], y2: +m[4], w: +m[5], h: +m[6]}));
}

function frameFormat(stderr, height) {
  const frames = pixelBounds(stderr);
  if (frames.length < 2) return null;
  const first = frames[0];
  if (!frames.every(f => ["x1", "x2", "y1", "y2"].every(k => Math.abs(f[k] - first[k]) <= 1))) return null;
  const left = first.x1, right = SAMPLE_WIDTH - 1 - first.x2;
  const top = first.y1, bottom = height - 1 - first.y2;
  if (Math.max(left, right, top, bottom) <= 1) return {kind: "full", ...first};
  if (left <= 1 && right <= 1 && Math.abs(top - bottom) <= 2 && top + bottom >= height * MIN_VERTICAL_BAR_FRACTION)
    return {kind: "letterbox", ...first};
  if (top <= 1 && bottom <= 1 && Math.abs(left - right) <= 2 && left + right >= SAMPLE_WIDTH * 0.05)
    return {kind: "pillarbox", ...first};
  return null;
}

async function samplePixels(ffmpeg, path, source, fraction, offset = 0, seconds = SAMPLE_SECONDS) {
  const height = Math.max(2, Math.round(source.height * SAMPLE_WIDTH / source.width / 2) * 2);
  const start = Math.min(source.duration * fraction + offset, source.duration - seconds);
  const result = await utils.exec(ffmpeg, [
    "-hide_banner", "-nostdin", "-loglevel", "info", "-threads", "4",
    "-ss", start.toFixed(3), "-i", path, "-t", String(seconds),
    "-map", "0:v:0", "-vf", `fps=4,scale=${SAMPLE_WIDTH}:${height},format=gray,bbox=min_val=24`,
    "-an", "-sn", "-dn", "-f", "null", "-",
  ]);
  if (result.status !== 0) throw new Error(`Pixel analysis exited with status ${result.status}`);
  return {stderr: result.stderr || "", height, fraction, offset};
}

function letterboxEvidence(stderr, height) {
  const frames = pixelBounds(stderr).filter(frame => {
    const left = frame.x1, right = SAMPLE_WIDTH - 1 - frame.x2;
    const top = frame.y1, bottom = height - 1 - frame.y2;
    return left <= 1 && right <= 1 && Math.abs(top - bottom) <= 2 &&
      top + bottom >= height * MIN_VERTICAL_BAR_FRACTION;
  });
  for (let index = 0; index < frames.length; index += 1) {
    const first = frames[index];
    const second = frames.slice(index + 1).find(frame =>
      ["x1", "x2", "y1", "y2"].every(key => Math.abs(frame[key] - first[key]) <= 1));
    if (second) return [first, second];
  }
  return null;
}

async function discoverFormats(ffmpeg, path, source, analysis) {
  const samples = [], formats = [];
  let partialLetterbox = null;
  const finish = result => {
    if (canLog(analysis)) console.log(`Auto Crop discovery decision: ${result.state}`);
    debugRecord(analysis, "discovery-decision", {state: result.state,
      candidate: result.candidate || null, formats});
    return result;
  };
  for (const fraction of DISCOVERY_POINTS) {
    let format = null;
    for (const offset of [0, 2, 5]) {
      if (!isCurrentAnalysis(analysis)) return finish({state: "cancelled"});
      const sample = await samplePixels(ffmpeg, path, source, fraction, offset);
      if (!isCurrentAnalysis(analysis)) return finish({state: "cancelled"});
      samples.push(sample);
      format = frameFormat(sample.stderr, sample.height);
      const position = Math.min(source.duration * fraction + offset, source.duration - SAMPLE_SECONDS);
      const sampleLabel = `Auto Crop discovery point=${fraction} offset=+${offset}s position=${position.toFixed(3)}s`;
      if (canLog(analysis)) console.log(`${sampleLabel}: frameFormat=${format ? format.kind : "null"}`);
      debugRecord(analysis, "discovery-sample", {fraction, offset, position,
        frameFormat: format ? format.kind : null, format,
        height: sample.height, bounds: pixelBounds(sample.stderr)});
      if (!format && !partialLetterbox) {
        const bounds = letterboxEvidence(sample.stderr, sample.height);
        if (bounds) partialLetterbox = {fraction, offset, position, height: sample.height, bounds};
      }
      if (partialLetterbox && (format?.kind === "full" || formats.some(entry => entry.kind === "full"))) {
        debugRecord(analysis, "variable-evidence", {
          reason: "confirmed-full-and-partial-letterbox", letterbox: partialLetterbox,
          full: format?.kind === "full" ? {fraction, offset, position, format}
            : formats.find(entry => entry.kind === "full"),
        });
        return finish({state: "variable"});
      }
      if (format) {
        formats.push({...format, fraction: fraction + offset / source.duration});
        break;
      }
      const known = formats.find(f => f.kind === "letterbox");
      if (known) {
        const provisional = {y: known.y1 * source.height / sample.height,
          height: known.h * source.height / sample.height};
        const state = classifySample(sample.stderr, provisional, source, sample.height);
        if (canLog(analysis)) console.log(`${sampleLabel}: classifySample=${state}`);
        debugRecord(analysis, "discovery-classification", {fraction, offset, position,
          classifySample: state, candidate: known, provisional});
        if (state === "stable") break;
      }
    }
    if (formats.length > 1) {
      const first = formats[0];
      if (formats.some(f => f.kind !== first.kind || ["x1", "x2", "y1", "y2"].some(k => Math.abs(f[k] - first[k]) > 2)))
        return finish({state: "variable"});
    }
  }
  const candidate = formats.find(f => f.kind === "letterbox");
  if (candidate) return finish({state: "candidate", candidate, samples});
  if (formats.length !== DISCOVERY_POINTS.length) return finish({state: "uncertain"});
  return finish({state: formats[0].kind === "pillarbox" ? "side-bars" : "no-bars"});
}

// Manual-only search: a full/IMAX frame is not a reason to stop looking.
function centeredForcedCrop(crop, source) {
  if (!crop || !isValidCrop(crop, source)) return null;
  // Even, equal margins preserve chroma alignment and the entire source width.
  const y = Math.floor((source.height - crop.height) / 4) * 2;
  const height = source.height - 2 * y;
  const result = {width: source.width, height, x: 0, y,
    value: `${source.width}:${height}:0:${y}`};
  return isValidCrop(result, source) ? result : null;
}

async function findForcedCrop(ffmpeg, path, source, analysis) {
  let best = null;
  // Longer samples are only needed when the short pass finds no wide frame.
  for (const seconds of [SAMPLE_SECONDS, 2]) {
    for (const fraction of DISCOVERY_POINTS) {
      for (const offset of [0, 2, 5]) {
        if (!isCurrentAnalysis(analysis)) return null;
        const sample = await samplePixels(ffmpeg, path, source, fraction, offset, seconds);
        if (!isCurrentAnalysis(analysis)) return null;
        const evidence = letterboxEvidence(sample.stderr, sample.height);
        debugRecord(analysis, "forced-sample", {fraction, offset, seconds,
          height: sample.height, bounds: pixelBounds(sample.stderr),
          letterbox: Boolean(evidence)});
        if (!evidence) continue;
        // Use the outer edge of agreeing frames, then round outwards.
        const top = Math.min(...evidence.map(f => f.y1));
        const bottom = Math.max(...evidence.map(f => f.y2));
        const margin = Math.floor(Math.min(top, sample.height - 1 - bottom) *
          source.height / sample.height / 2) * 2;
        const height = source.height - 2 * margin;
        const crop = {width: source.width, height, x: 0, y: margin,
          value: `${source.width}:${height}:0:${margin}`};
        if (isValidCrop(crop, source) && (!best || height < best.crop.height))
          best = {crop, fraction: fraction + offset / source.duration, sampleHeight: sample.height};
        break;
      }
    }
    if (best) break;
  }
  if (!best || !isCurrentAnalysis(analysis)) return null;
  const native = await detectCrop(ffmpeg, path, source, best.fraction);
  if (!isCurrentAnalysis(analysis)) return null;
  // cropdetect may span an IMAX transition. Only refine near the measured bars.
  const tolerance = 2 * source.height / best.sampleHeight;
  const refined = native && Math.abs(native.y - best.crop.y) <= tolerance &&
    Math.abs(native.y + native.height - best.crop.y - best.crop.height) <= tolerance;
  const crop = centeredForcedCrop(refined ? native : best.crop, source);
  debugRecord(analysis, "forced-candidate", {crop, native, refined: Boolean(refined),
    baselineFraction: best.fraction});
  return crop;
}

function classifySample(stderr, crop, source, height, baseline = false) {
  const frames = pixelBounds(stderr);
  const top = crop.y * height / source.height;
  const bottom = (crop.y + crop.height) * height / source.height - 1;
  const fullWidth = f => f.w >= SAMPLE_WIDTH * 0.8;
  const matches = f => fullWidth(f) && (baseline
    ? Math.abs(f.y1 - top) <= 1 && Math.abs(f.y2 - bottom) <= 1
    : f.y1 >= top - 1 && f.y2 <= bottom + 1 && f.h >= (bottom - top + 1) * 0.5);
  const expanded = f => fullWidth(f) && (f.y1 < top - 2 || f.y2 > bottom + 2);
  if (frames.filter(expanded).length >= 2) return "variable";
  if (frames.some(expanded)) return "conflict";
  if (frames.length >= 2 && frames.every(matches)) return "stable";
  return "uncertain";
}

async function validateCrop(ffmpeg, path, source, crop, analysis, baselineFraction, previousSamples) {
  if (!Number.isFinite(source.duration) || source.duration < 10) return "uncertain";
  const height = Math.max(2, Math.round(source.height * SAMPLE_WIDTH / source.width / 2) * 2);
  // Recheck saved pixels against cropdetect, without decoding the baseline again.
  let baselineVerified = false;
  let hasUncertain = false;
  for (const sample of previousSamples) {
    const baseline = Math.abs(sample.fraction + sample.offset / source.duration - baselineFraction) < 1e-9;
    const state = classifySample(sample.stderr, crop, source, sample.height, baseline);
    debugRecord(analysis, "validation-sample", {reused: true,
      fraction: sample.fraction, offset: sample.offset, baseline,
      position: Math.min(source.duration * sample.fraction + sample.offset, source.duration - SAMPLE_SECONDS),
      classifySample: state, height: sample.height, bounds: pixelBounds(sample.stderr)});
    if (state === "uncertain") hasUncertain = true;
    else if (state !== "stable") return state;
    if (baseline && state === "stable") baselineVerified = true;
  }
  for (const fraction of [baselineFraction, ...VALIDATION_POINTS]) {
    if (fraction === baselineFraction && baselineVerified) continue;
    if (fraction !== baselineFraction && previousSamples.some(s => s.fraction === fraction && s.offset === 0)) continue;
    let state = "uncertain";
    for (const offset of [0, 2, 5]) {
      if (!isCurrentAnalysis(analysis)) return "cancelled";
      const start = Math.min(source.duration * fraction + offset, source.duration - SAMPLE_SECONDS);
      const result = await utils.exec(ffmpeg, [
        "-hide_banner", "-nostdin", "-loglevel", "info", "-threads", "4",
        "-ss", start.toFixed(3), "-i", path, "-t", String(SAMPLE_SECONDS),
        "-map", "0:v:0", "-vf", `fps=4,scale=${SAMPLE_WIDTH}:${height},format=gray,bbox=min_val=24`,
        "-an", "-sn", "-dn", "-f", "null", "-",
      ]);
      if (!isCurrentAnalysis(analysis)) return "cancelled";
      if (result.status !== 0) throw new Error(`Validation exited with status ${result.status}`);
      state = classifySample(result.stderr || "", crop, source, height, fraction === baselineFraction);
      if (canLog(analysis)) console.log(`Auto Crop validation ${start.toFixed(3)}s: ${state}`);
      debugRecord(analysis, "validation-sample", {reused: false, fraction, offset,
        position: start, baseline: fraction === baselineFraction,
        classifySample: state, height, bounds: pixelBounds(result.stderr || "")});
      if (state !== "uncertain") break;
    }
    if (state === "uncertain") hasUncertain = true;
    else if (state !== "stable") return state;
  }
  return hasUncertain ? "uncertain" : "stable";
}

function applyCrop(crop, forced = false) {
  mpv.command("vf", ["remove", FILTER_LABEL]);
  // Older manual configuration used this label. IINA may restore it from
  // watch_later even after the old key binding has been removed.
  mpv.command("vf", ["remove", LEGACY_FILTER_LABEL]);
  mpv.command("vf", ["add", `${FILTER_LABEL}:crop=${crop.value}`]);
  cropIsActive = true;

  show(forced ? "Auto Crop: forced ON" : "Auto Crop: ON");
}

async function activateAutoCrop(automatic, forceAnalysis = false, forced = false) {
  if (!automatic) manualActivationGeneration = fileGeneration;
  if (activeAnalysis && isCurrentAnalysis(activeAnalysis)) return;
  if (core.status.idle || !core.status.url) {
    if (!automatic) show("Auto Crop: no video");
    return;
  }

  if (core.status.isNetworkResource) {
    if (!automatic) show("Auto Crop: local files only");
    return;
  }

  const path = core.status.url;
  cropCache = loadCropCache();
  const remembered = (forceAnalysis || forced) ? null : rememberedDecision(path);

  if (remembered) {
    presentDecision(remembered);
    return;
  }

  const ffmpeg = findTool("ffmpeg");
  const ffprobe = findTool("ffprobe");
  if (!ffmpeg || !ffprobe) {
    show("Auto Crop: FFmpeg / FFprobe not found");
    console.error("FFmpeg and FFprobe are required in Homebrew or PATH.");
    return;
  }

  if (forceAnalysis) {
    try {
      delete cropCache[path];
      file.write(CACHE_PATH, JSON.stringify(cropCache));
    } catch (error) {
      console.error(`Could not clear current crop decision: ${error}`);
      utils.ask("Could not clear the saved decision for this video. Analysis was not started.");
      return;
    }
    removeCrop(false);
  }
  sessionCandidate = null;
  const analysis = { path, forced, generation: fileGeneration, timer: null,
    debugEnabled: diagnosticsEnabled(), debugEpoch: diagnosticEpoch(), cacheEpoch: cacheEpoch() };
  debugRecord(analysis, "analysis-start", {automatic, forceAnalysis, forced});
  activeAnalysis = analysis;
  pendingAnalyses += 1;
  updateDiagnosticMenu();
  refreshAnalysisOSD(analysis);

  try {
    const source = await sourceDimensions(ffprobe, path);
    debugRecord(analysis, "source", {source});
    if (!isCurrentAnalysis(analysis)) return;
    if (!source) {
      analysis.debugDecision = "source-unavailable";
      show("Auto Crop: OFF [analysis failed]");
      return;
    }

    if (!Number.isFinite(source.duration) || source.duration < 10) {
      analysis.debugDecision = "uncertain";
      if (forced) show("Auto Crop: no crop candidate");
      else presentDecision({state: "uncertain"});
      return;
    }
    if (forced) {
      const crop = await findForcedCrop(ffmpeg, path, source, analysis);
      if (!isCurrentAnalysis(analysis)) return;
      analysis.debugDecision = crop ? "forced-on" : "no-crop-candidate";
      if (crop) {
        sessionCandidate = {path, generation: fileGeneration, crop, source};
        applyCrop(crop, true);
      } else show("Auto Crop: no crop candidate");
      return;
    }
    const discovery = await discoverFormats(ffmpeg, path, source, analysis);
    if (!isCurrentAnalysis(analysis)) return;
    if (discovery.state !== "candidate") {
      analysis.debugDecision = discovery.state;
      if (!forced && discovery.state !== "uncertain") {
        cropCache[path] = {validation: VALIDATION_VERSION, state: discovery.state};
        saveCropCache();
      }
      if (forced) show("Auto Crop: no crop candidate");
      else presentDecision(discovery);
      return;
    }
    const crop = await detectCrop(ffmpeg, path, source, discovery.candidate.fraction);
    debugRecord(analysis, "crop-candidate", {crop, baseline: discovery.candidate});

    if (!isCurrentAnalysis(analysis)) {
      console.log("Discarded crop result because the current file changed.");
      return;
    }

    if (!crop) {
      analysis.debugDecision = "uncertain";
      if (forced) show("Auto Crop: no crop candidate");
      else presentDecision({state: "uncertain"});
      return;
    }

    sessionCandidate = {path, generation: fileGeneration, crop, source};
    if (forced) {
      analysis.debugDecision = "forced-on";
      applyCrop(crop, true);
      return;
    }

    const validation = await validateCrop(ffmpeg, path, source, crop, analysis, discovery.candidate.fraction, discovery.samples);
    debugRecord(analysis, "validation-decision", {state: validation});
    if (!isCurrentAnalysis(analysis)) return;
    if (validation === "variable") {
      analysis.debugDecision = "variable";
      cropCache[path] = { validation: VALIDATION_VERSION, state: "variable" };
      saveCropCache();
      show("Auto Crop: OFF [variable aspect ratio]");
    } else if (validation === "stable") {
      analysis.debugDecision = "on";
      cropCache[path] = {
        validation: VALIDATION_VERSION, state: "on",
        crop: { ...crop, sourceWidth: source.width, sourceHeight: source.height },
      };
      saveCropCache();
      applyCrop(crop);
    } else {
      analysis.debugDecision = "uncertain";
      if (forced) show("Auto Crop: no crop candidate");
      else presentDecision({state: "uncertain"});
    }
  } catch (error) {
    analysis.debugDecision = "error";
    debugRecord(analysis, "error", {message: String(error)});
    console.error(`Auto Crop failed: ${error}`);
    if (isCurrentAnalysis(analysis)) show("Auto Crop: OFF [analysis failed]");
  } finally {
    debugRecord(analysis, "auto-crop-decision", {state: analysis.debugDecision || "cancelled"});
    stopAnalysisOSD(analysis);
    try {
      await flushDebug(analysis);
    } finally {
      pendingAnalyses -= 1;
      updateDiagnosticMenu();
    }
  }
}

async function toggleAutoCrop() {
  manualActivationGeneration = fileGeneration;
  if (activeAnalysis && isCurrentAnalysis(activeAnalysis)) {
    show("Auto Crop: analyzing...");
    return;
  }

  if (cropIsActive) {
    removeCrop(true);
    return;
  }

  await activateAutoCrop(false);
}

async function toggleForcedCrop() {
  manualActivationGeneration = fileGeneration;
  if (activeAnalysis && isCurrentAnalysis(activeAnalysis)) {
    show("Auto Crop: analyzing...");
    return;
  }
  if (cropIsActive) {
    removeCrop(true);
    return;
  }
  if (core.status.idle || !core.status.url) {
    show("Auto Crop: no video");
    return;
  }
  if (core.status.isNetworkResource) {
    show("Auto Crop: local files only");
    return;
  }
  const candidate = sessionCandidate;
  if (candidate && candidate.path === core.status.url &&
      candidate.generation === fileGeneration && isValidCrop(candidate.crop, candidate.source)) {
    try {
      const crop = centeredForcedCrop(candidate.crop, candidate.source);
      if (!crop) { show("Auto Crop: no crop candidate"); return; }
      applyCrop(crop, true);
      const record = {path: candidate.path, debugEnabled: diagnosticsEnabled(),
        debugEpoch: diagnosticEpoch()};
      debugRecord(record, "forced-crop", {state: "forced-on", crop});
      await flushDebug(record);
    } catch (error) {
      console.error("Forced Crop failed: " + error);
      show("Auto Crop: OFF [analysis failed]");
    }
    return;
  }
  await activateAutoCrop(false, false, true);
}

function activationMode() {
  return preferences.get("activationMode") === "manual" ? "manual" : "auto";
}

function setActivationMode(mode) {
  preferences.set("activationMode", mode);
  preferences.sync();
  autoModeItem.selected = mode === "auto";
  manualModeItem.selected = mode === "manual";
}

let autoModeItem;
let manualModeItem;
let diagnosticToggleItem;
let reanalyzeItem;
let clearLogsItem;
let clearCacheItem;

function updateDiagnosticMenu() {
  if (!diagnosticToggleItem) return;
  diagnosticToggleItem.selected = diagnosticsEnabled();
  reanalyzeItem.enabled = diagnosticsEnabled() && pendingAnalyses === 0 &&
    !core.status.idle && Boolean(core.status.url) && !core.status.isNetworkResource;
  clearLogsItem.enabled = pendingAnalyses === 0;
  clearCacheItem.enabled = pendingAnalyses === 0;
}

function toggleDiagnostics() {
  const enabled = !diagnosticsEnabled();
  preferences.set("diagnosticsEnabled", enabled);
  preferences.set("diagnosticEpoch", diagnosticEpoch() + 1);
  preferences.sync();
  updateDiagnosticMenu();
}

async function reanalyzeCurrentFile() {
  if (!diagnosticsEnabled() || pendingAnalyses !== 0) return;
  await activateAutoCrop(false, true);
}

async function showDiagnosticDirectory() {
  try {
    await ensureDiagnosticDirectory();
    if (!utils.open(DEBUG_DIRECTORY)) throw new Error("Could not open diagnostics directory");
  } catch (error) {
    console.error(`Could not show diagnostics directory: ${error}`);
    utils.ask("Could not open the diagnostics folder.");
  }
}

function clearDiagnosticLogs() {
  if (pendingAnalyses !== 0) return;
  if (!utils.ask("Delete the current and previous diagnostic logs? Cached decisions and archived files will be kept.")) return;
  if (pendingAnalyses !== 0) return;
  try {
    preferences.set("diagnosticEpoch", diagnosticEpoch() + 1);
    preferences.sync();
    for (const path of [DEBUG_PATH, DEBUG_PREVIOUS_PATH]) {
      if (file.exists(path)) file.delete(path);
    }
  } catch (error) {
    console.error(`Could not clear diagnostics: ${error}`);
    utils.ask("Could not delete all diagnostic logs.");
  }
}

function clearAllCropCache() {
  if (pendingAnalyses !== 0) return;
  if (!utils.ask("Clear saved decisions for all videos? Videos will be analyzed again when next opened in Auto mode. The current crop will not change.")) return;
  if (pendingAnalyses !== 0) return;
  try {
    file.write(CACHE_PATH, "{}");
    cropCache = {};
    preferences.set("cacheEpoch", cacheEpoch() + 1);
    preferences.sync();
  } catch (error) {
    console.error(`Could not clear crop cache: ${error}`);
    utils.ask("Could not clear the cache.");
  }
}

function buildMenu() {
  const mode = activationMode();
  const modeMenu = menu.item("Auto Crop", null);
  autoModeItem = menu.item("Auto", () => setActivationMode("auto"), {
    selected: mode === "auto",
  });
  manualModeItem = menu.item("Manual", () => setActivationMode("manual"), {
    selected: mode === "manual",
  });
  modeMenu.addSubMenuItem(autoModeItem);
  modeMenu.addSubMenuItem(manualModeItem);
  menu.addItem(modeMenu);
  // Lower-case c is the physical C key without Shift, as in previous releases.
  menu.addItem(menu.item("Toggle Crop", () => toggleAutoCrop(), { keyBinding: "c" }));
  menu.addItem(menu.item("Forced Crop", () => toggleForcedCrop(), { keyBinding: "Alt+c" }));
  const diagnosticsMenu = menu.item("Diagnostics", null);
  diagnosticToggleItem = menu.item("Enable Diagnostic Logging", () => toggleDiagnostics(), {
    selected: diagnosticsEnabled(),
  });
  reanalyzeItem = menu.item("Reanalyze Current Video", () => reanalyzeCurrentFile(), {enabled: false});
  clearLogsItem = menu.item("Clear Diagnostic Logs…", () => clearDiagnosticLogs());
  clearCacheItem = menu.item("Clear Cache for All Videos…", () => clearAllCropCache());
  diagnosticsMenu.addSubMenuItem(diagnosticToggleItem);
  diagnosticsMenu.addSubMenuItem(reanalyzeItem);
  diagnosticsMenu.addSubMenuItem(menu.item("Show Diagnostics Folder", () => showDiagnosticDirectory()));
  diagnosticsMenu.addSubMenuItem(clearLogsItem);
  diagnosticsMenu.addSubMenuItem(clearCacheItem);
  menu.addItem(diagnosticsMenu);
  // IINA builds the native menu after plugin initialization. Forcing an update
  // here re-enters PlayerCore initialization and crashes the host.
}

buildMenu();

event.on("iina.file-loaded", () => {
  stopAnalysisOSD(activeAnalysis);
  fileGeneration += 1;
  sessionCandidate = null;
  manualActivationGeneration = -1;
  removeCrop(false);
  updateDiagnosticMenu();
  // Capture the mode at file load: mode changes do not alter this file's work.
  if (activationMode() === "manual") return;
  const generationToActivate = fileGeneration;

  // IINA 1.4.4 reliably emits file-loaded, but some playback paths do not emit
  // file-started to plugins. A modest delay lets a 2160p HEVC video chain settle
  // without depending on that optional later event.
  setTimeout(() => {
    if (generationToActivate !== fileGeneration ||
        manualActivationGeneration === generationToActivate) return;
    activateAutoCrop(true);
  }, 750);
});

event.on("mpv.end-file", () => {
  stopAnalysisOSD(activeAnalysis);
  fileGeneration += 1;
  sessionCandidate = null;
  cropIsActive = false;
  updateDiagnosticMenu();
});

console.log(`Auto Crop 1.5.0-rc.3 loaded. Mode: ${activationMode()}; press C to toggle.`);

const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8');
const oldSource = fs.readFileSync(path.join(__dirname, 'fixtures/1.4.5-main.js'), 'utf8').replace('@data/crops-v6.json', '@data/crops-v7.json');
const osdMapping = {"Auto Crop: analyzing": "Auto Crop: analyzing...", "Auto Crop: ✅": "Auto Crop: ON", "Auto Crop: ❌": "Auto Crop: OFF", "Auto Crop: variable aspect ratio ❌": "Auto Crop: OFF [variable aspect ratio]", "Auto Crop: not needed": "Auto Crop: OFF [not needed]", "Auto Crop: side bars ❌": "Auto Crop: OFF [side bars not supported]", "Auto Crop: analysis inconclusive ❌": "Auto Crop: OFF [analysis inconclusive]", "Auto Crop: open a video first": "Auto Crop: no video", "Auto Crop: local videos only": "Auto Crop: local files only", "Auto Crop: FFmpeg/FFprobe not found": "Auto Crop: FFmpeg / FFprobe not found", "Auto Crop: could not read video size": "Auto Crop: OFF [analysis failed]", "Auto Crop: analysis failed": "Auto Crop: OFF [analysis failed]"};
const normalizedEffects = effects => effects.map(effect => effect[0] === 'osd' ? ['osd', osdMapping[effect[1]] || effect[1]] : effect);
const cachePath = '@data/crops-v7.json';
const directory = '@data/diagnostics';
const logPath = directory + '/autocrop-debug.jsonl';
const previousPath = directory + '/autocrop-debug.previous.jsonl';
const video = '/test/żółć 😀.mkv';
const crop = {width: 1920, height: 960, x: 0, y: 60, value: '1920:960:0:60', sourceWidth: 1920, sourceHeight: 1080};
const cached = {[video]: {validation: 1, state: 'on', crop}, '/other.mkv': {validation: 1, state: 'variable'}};
const bounds = (top, bottom, left = 0, right = 383) =>
  `[Parsed_bbox_0] x1:${left} x2:${right} y1:${top} y2:${bottom} w:${right-left+1} h:${bottom-top+1}`;
const samples = [
  [bounds(0, 215), bounds(0, 215)],
  [bounds(12, 203), bounds(12, 203)],
  [bounds(0, 215, 40, 343), bounds(0, 215, 40, 343)],
  [],
  [bounds(12, 203), bounds(0, 215)],
  [bounds(12, 203, 50, 300), bounds(12, 203)],
  [bounds(12, 203, 50, 300), bounds(12, 203), bounds(12, 203)],
].map(frames => frames.join('\n'));

function create(code = source, options = {}) {
  const storage = options.storage || {};
  const prefs = options.prefs || {activationMode: 'auto', diagnosticsEnabled: false, diagnosticEpoch: 0, cacheEpoch: 0};
  const effects = [], calls = [], writes = [], logs = [], dialogs = [], timers = [], opened = [];
  const events = {}, items = [];
  const directories = new Set(options.directoryExists ? [directory] : []);
  let sampleIndex = 0;
  const status = {url: video, idle: false, isNetworkResource: false, ...options.status};
  const menuItem = (title, action, settings = {}) => {
    const item = {title, action, enabled: true, selected: false, ...settings,
      items: [], addSubMenuItem(child) {this.items.push(child); return this;}};
    return Object.seal(item);
  };
  const context = {
    setTimeout: (callback, milliseconds) => {timers.push({callback, milliseconds}); return timers.length;},
    clearTimeout: () => {},
    iina: {
      core: {status, osd: message => effects.push(['osd', message])},
      event: {on: (name, callback) => {events[name] = callback;}},
      file: {
        exists: name => Object.hasOwn(storage, name) || directories.has(name),
        read: name => {assert.ok(Object.hasOwn(storage, name)); return storage[name];},
        write: (name, content) => {
          if (options.failWrite === name) throw Error('disk unavailable');
          if (name.startsWith(directory + '/')) assert.ok(directories.has(directory), 'parent directory must exist');
          writes.push(name); storage[name] = content;
        },
        delete: name => {writes.push(name); delete storage[name];},
      },
      menu: {item: menuItem, addItem: item => items.push(item),
        forceUpdate: () => {throw Error('unsafe menu rebuild');},
        removeAllItems: () => {throw Error('unsafe menu rebuild');}},
      mpv: {command: (...args) => effects.push(['mpv', ...args])},
      preferences: {get: key => prefs[key], set: (key, value) => {prefs[key] = value;}, sync: () => {}},
      console: {log: message => logs.push(message), warn: message => logs.push(message), error: message => logs.push(message)},
      utils: {
        fileInPath: () => !options.missingTools,
        resolvePath: name => name === directory ? '/mock/diagnostics' : null,
        open: name => {opened.push(name); return true;},
        ask: message => {dialogs.push(message); options.onAsk?.(); return options.confirm !== false;},
        exec: async (tool, args) => {
          calls.push([tool, args]);
          if (tool === '/bin/mkdir') {
            assert.deepEqual(Array.from(args), ['-p', '/mock/diagnostics']);
            await options.onMkdir?.();
            if (options.failMkdir) return {status: 1, stderr: 'denied'};
            directories.add(directory); return {status: 0};
          }
          await options.onExec?.(calls.length);
          if (options.errorAt === calls.length) throw Error('decode failed');
          if (tool.endsWith('ffprobe') && options.invalidSource) return {status: 1};
          if (tool.endsWith('ffprobe')) return {status: 0, stdout: JSON.stringify({
            streams: [{width: 1920, height: 1080}], format: {duration: 1000},
          })};
          if (args.some(value => value.startsWith('cropdetect=')))
            return {status: 0, stderr: 'crop=1920:960:0:60'};
          const sequence = options.samples || [samples[1]];
          return {status: 0, stderr: sequence[sampleIndex++ % sequence.length]};
        },
      },
    },
  };
  vm.createContext(context);
  vm.runInContext(code, context);
  return {storage, prefs, status, effects, calls, writes, logs, dialogs, events, items, timers, opened,
    eval: expression => vm.runInContext(expression, context), context,
    item: title => items.flatMap(item => [item, ...item.items]).find(item => item.title === title)};
}

const evaluate = client => client.eval('activateAutoCrop(true)');
const decoderCalls = client => client.calls.filter(call => call[0] !== '/bin/mkdir');
const equal = (actual, expected) => assert.deepEqual(JSON.parse(JSON.stringify(actual)), JSON.parse(JSON.stringify(expected)));
const enabledPrefs = () => ({activationMode: 'auto', diagnosticsEnabled: true, diagnosticEpoch: 0, cacheEpoch: 0});
const records = client => client.storage[logPath].trim().split('\n').map(JSON.parse);

(async () => {
  let differential = 0;
  for (const first of samples) for (const second of samples) for (const third of samples) {
    const sequence = [first, second, third];
    const old = create(oldSource, {samples: sequence, prefs: enabledPrefs()});
    await evaluate(old);
    for (const enabled of [false, true]) {
      const client = create(source, {samples: sequence, prefs: {...enabledPrefs(), diagnosticsEnabled: enabled}});
      await evaluate(client);
      equal(client.effects, normalizedEffects(old.effects));
      equal(decoderCalls(client), decoderCalls(old));
      assert.equal(client.storage[cachePath], old.storage[cachePath]);
      if (enabled) {
        equal(client.logs.slice(1), old.logs.slice(1));
        assert.equal(records(client).at(-1).stage, 'auto-crop-decision');
      } else {
        assert.ok(!client.writes.some(name => name.includes('debug')));
        equal(decoderCalls(client), decoderCalls(old));
        assert.ok(!client.logs.some(message => /discovery|validation/.test(message)));
      }
      differential++;
    }
  }

  const client = create(source, {storage: {[cachePath]: JSON.stringify(cached)}});
  equal(client.items.map(item => item.title), ['Auto Crop', 'Toggle Crop', 'Forced Crop', 'Diagnostics']);
  assert.equal(client.item('Toggle Crop').keyBinding, 'c');
  assert.equal(client.item('Enable Diagnostic Logging').selected, false);
  assert.equal(client.item('Reanalyze Current Video').enabled, false);
  client.item('Enable Diagnostic Logging').action();
  assert.equal(client.item('Enable Diagnostic Logging').selected, true);
  assert.equal(client.item('Reanalyze Current Video').enabled, true);
  assert.equal(client.calls.length, 0);
  await evaluate(client);
  assert.equal(client.calls.length, 0, 'cached playback does not decode');
  assert.ok(!client.storage[logPath], 'cached playback does not create log');
  await client.item('Reanalyze Current Video').action();
  assert.ok(decoderCalls(client).length > 0);
  assert.equal(records(client)[0].forceAnalysis, true);
  equal(JSON.parse(client.storage[cachePath]), cached);

  const uncertain = create(source, {prefs: enabledPrefs(), storage: {[cachePath]: JSON.stringify(cached)}, samples: [samples[3]]});
  await uncertain.eval('reanalyzeCurrentFile()');
  const uncertainCache = JSON.parse(uncertain.storage[cachePath]);
  assert.ok(!uncertainCache[video]);
  equal(uncertainCache['/other.mkv'], cached['/other.mkv']);
  assert.ok(!uncertain.effects.some(effect => effect[0] === 'mpv' && effect[2][0] === 'add'));
  assert.equal(records(uncertain).at(-1).state, 'uncertain');

  const cancelled = create(source, {confirm: false, storage: {[cachePath]: JSON.stringify(cached), [logPath]: 'keep'}});
  cancelled.eval('clearAllCropCache(); clearDiagnosticLogs()');
  assert.equal(cancelled.writes.length, 0);
  const cleared = create(source, {storage: {[cachePath]: JSON.stringify(cached), [logPath]: 'keep', '@data/OLD/crops-v6.json': 'archive'}});
  await evaluate(cleared);
  const effectsBeforeClear = JSON.stringify(cleared.effects);
  cleared.eval('clearAllCropCache()');
  assert.equal(cleared.storage[cachePath], '{}');
  assert.equal(cleared.eval('JSON.stringify(cropCache)'), '{}');
  assert.equal(JSON.stringify(cleared.effects), effectsBeforeClear);
  assert.equal(cleared.storage[logPath], 'keep');
  assert.equal(cleared.storage['@data/OLD/crops-v6.json'], 'archive');
  await evaluate(cleared);
  assert.ok(decoderCalls(cleared).length > 0);

  const logClear = create(source, {storage: {[logPath]: 'current', [previousPath]: 'previous',
    [cachePath]: JSON.stringify(cached), '@data/autocrop-debug.jsonl': 'legacy', '@data/OLD/test.json': 'archive'}});
  logClear.eval('clearDiagnosticLogs()');
  assert.ok(!logClear.storage[logPath] && !logClear.storage[previousPath]);
  equal(logClear.writes, [logPath, previousPath]);
  assert.equal(logClear.storage['@data/autocrop-debug.jsonl'], 'legacy');
  assert.equal(logClear.storage['@data/OLD/test.json'], 'archive');
  assert.equal(logClear.storage[cachePath], JSON.stringify(cached));

  let release;
  const pending = create(source, {prefs: enabledPrefs(), onExec: count => count === 1 ? new Promise(resolve => {release = resolve;}) : undefined});
  const running = evaluate(pending);
  assert.equal(pending.item('Clear Cache for All Videos…').enabled, false);
  assert.equal(pending.item('Clear Diagnostic Logs…').enabled, false);
  pending.eval('clearAllCropCache(); clearDiagnosticLogs()');
  assert.equal(pending.dialogs.length, 0);
  pending.eval('toggleDiagnostics(); toggleDiagnostics()');
  release(); await running;
  assert.ok(!pending.storage[logPath], 'off/on cannot resurrect buffered analysis');
  assert.equal(pending.item('Clear Cache for All Videos…').enabled, true);

  let resume;
  const sharedStorage = {}, sharedPrefs = enabledPrefs();
  const firstWindow = create(source, {storage: sharedStorage, prefs: sharedPrefs,
    onExec: count => count === 1 ? new Promise(resolve => {resume = resolve;}) : undefined});
  const otherWindow = create(source, {storage: sharedStorage, prefs: sharedPrefs});
  const inFlight = evaluate(firstWindow);
  otherWindow.eval('clearAllCropCache(); clearDiagnosticLogs()');
  resume(); await inFlight;
  assert.equal(sharedStorage[cachePath], '{}', 'other window cannot restore cleared cache');
  assert.ok(!sharedStorage[logPath], 'other window cannot restore cleared logs');
  await evaluate(firstWindow);
  assert.ok(JSON.parse(sharedStorage[cachePath])[video], 'a new analysis can save again');

  const existing = (JSON.stringify({text: 'ż😀'.repeat(1000)}) + '\n').repeat(174);
  assert.ok(Buffer.byteLength(existing) < 1048576);
  const rotation = create(source, {prefs: enabledPrefs(), storage: {[logPath]: existing}, directoryExists: true});
  await evaluate(rotation);
  assert.equal(rotation.storage[previousPath], existing);
  for (const filename of [logPath, previousPath]) {
    assert.ok(Buffer.byteLength(rotation.storage[filename]) <= 1048576);
    rotation.storage[filename].trim().split('\n').forEach(line => JSON.parse(line));
  }
  rotation.context.bigText = (JSON.stringify({text: 'ż😀'.repeat(1000)}) + '\n').repeat(400);
  const limited = rotation.eval('boundedLog(bigText)');
  assert.ok(Buffer.byteLength(limited) <= 1048576);
  limited.trim().split('\n').forEach(line => JSON.parse(line));
  rotation.context.unicodeText = 'aą😀\ud800';
  assert.equal(rotation.eval('utf8Size(unicodeText)'), Buffer.byteLength(rotation.context.unicodeText));

  for (const options of [{failMkdir: true}, {failWrite: logPath}, {errorAt: 2}]) {
    const failing = create(source, {prefs: enabledPrefs(), ...options});
    await evaluate(failing);
    assert.equal(failing.eval('pendingAnalyses'), 0);
    if (!options.errorAt) assert.ok(JSON.parse(failing.storage[cachePath])[video]);
    else assert.equal(records(failing).at(-1).state, 'error');
  }
  const folder = create();
  await folder.eval('showDiagnosticDirectory()');
  equal(folder.opened, [directory]);
  assert.equal(folder.writes.length, 0);
  const manual = create(source, {prefs: {...enabledPrefs(), activationMode: 'manual'}});
  manual.events['iina.file-loaded']();
  assert.equal(manual.calls.length, 0);
  await manual.item('Toggle Crop').action();
  assert.ok(manual.calls.length > 0);

  // Exercise user-visible failures separately from inconclusive results.
  for (const [options, expected] of [
    [{status: {idle: true, url: null}}, 'Auto Crop: no video'],
    [{status: {isNetworkResource: true}}, 'Auto Crop: local files only'],
    [{missingTools: true}, 'Auto Crop: FFmpeg / FFprobe not found'],
    [{invalidSource: true}, 'Auto Crop: OFF [analysis failed]'],
    [{errorAt: 2}, 'Auto Crop: OFF [analysis failed]'],
    [{samples: [samples[3]]}, 'Auto Crop: OFF [analysis inconclusive]'],
  ]) {
    const scenario = create(source, options);
    await scenario.eval('activateAutoCrop(false)');
    equal(scenario.effects.filter(e => e[0] === 'osd').at(-1), ['osd', expected]);
    assert.ok(!scenario.effects.some(e => e[0] === 'mpv' && e[2]?.[0] === 'add'));
  }
  const toggle = create();
  await toggle.eval('toggleAutoCrop()');
  equal(toggle.effects.filter(e => e[0] === 'osd').at(-1), ['osd', 'Auto Crop: ON']);
  await toggle.eval('toggleAutoCrop()');
  equal(toggle.effects.filter(e => e[0] === 'osd').at(-1), ['osd', 'Auto Crop: OFF']);
  // Delayed Auto must never undo a manual choice for the same file opening.
  const drain = () => new Promise(resolve => setImmediate(resolve));
  const delayed = client => client.timers.filter(t => t.milliseconds === 750).at(-1);
  const cachedToggle = create(source, {storage: {[cachePath]: JSON.stringify(cached)}});
  cachedToggle.events['iina.file-loaded']();
  const cachedTimer = delayed(cachedToggle);
  await cachedToggle.item('Toggle Crop').action();
  await cachedToggle.item('Toggle Crop').action();
  const beforeTimer = JSON.stringify(cachedToggle.effects);
  cachedTimer.callback(); await drain();
  assert.equal(JSON.stringify(cachedToggle.effects), beforeTimer);
  assert.equal(cachedToggle.eval('cropIsActive'), false);
  assert.equal(cachedToggle.calls.length, 0);

  // No cache: complete manual analysis and turn OFF before delayed Auto.
  const freshToggle = create();
  freshToggle.events['iina.file-loaded']();
  const freshTimer = delayed(freshToggle);
  await freshToggle.item('Toggle Crop').action();
  await freshToggle.item('Toggle Crop').action();
  const freshEffects = JSON.stringify(freshToggle.effects);
  const freshCalls = freshToggle.calls.length;
  freshTimer.callback(); await drain();
  assert.equal(JSON.stringify(freshToggle.effects), freshEffects);
  assert.equal(freshToggle.calls.length, freshCalls);
  assert.equal(freshToggle.eval('cropIsActive'), false);

  // Inconclusive manual result must not trigger a second automatic analysis.
  const uncertainToggle = create(source, {samples: [samples[3]]});
  uncertainToggle.events['iina.file-loaded']();
  const uncertainTimer = delayed(uncertainToggle);
  await uncertainToggle.item('Toggle Crop').action();
  const uncertainCalls = uncertainToggle.calls.length;
  uncertainTimer.callback(); await drain();
  assert.equal(uncertainToggle.calls.length, uncertainCalls);

  // Same file reopened: manual override expires, normal Auto works again.
  cachedToggle.events['iina.file-loaded']();
  delayed(cachedToggle).callback(); await drain();
  assert.equal(cachedToggle.eval('cropIsActive'), true);

  // A timer from an older file must not interfere with the new file.
  const switching = create();
  switching.events['iina.file-loaded']();
  const staleTimer = delayed(switching);
  switching.status.url = '/test/new.mkv';
  switching.events['iina.file-loaded']();
  staleTimer.callback(); await drain();
  assert.equal(switching.calls.length, 0);
  delayed(switching).callback(); await drain();
  assert.equal(switching.eval('cropIsActive'), true);

  // C during an active analysis neither cancels it nor creates another job.
  let finishProbe;
  const during = create(source, {onExec: count => count === 1
    ? new Promise(resolve => {finishProbe = resolve;}) : undefined});
  during.events['iina.file-loaded']();
  delayed(during).callback();
  await during.item('Toggle Crop').action();
  assert.equal(during.calls.length, 1);
  finishProbe(); await drain();
  assert.equal(during.eval('cropIsActive'), true);
  assert.equal(during.eval('pendingAnalyses'), 0);
  console.log('PASS: manual precedence with/without cache, uncertain retry prevention, reopen, stale timer, C during analysis.');
  const atomicFailure = create(source, {storage: {[cachePath]: JSON.stringify(cached)}, failWrite: cachePath});
  atomicFailure.eval('clearAllCropCache()');
  assert.equal(atomicFailure.storage[cachePath], JSON.stringify(cached));
  assert.equal(atomicFailure.eval('JSON.stringify(cropCache)'), JSON.stringify(cached));
  console.log(`PASS: ${differential} comparisons against 1.4.5 (cache path normalized); diagnostics OFF/ON, menu, cache bypass/clear, log clear, confirmations, active-job guards, multi-window invalidation, UTF-8 rotation, errors, directory creation and Manual/C.`);
})().catch(error => { console.error(error); process.exitCode = 1; });

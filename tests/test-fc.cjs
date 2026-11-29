const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8');
const oldSource = fs.readFileSync(path.join(__dirname, 'fixtures/1.4.5-main.js'), 'utf8').replace('@data/crops-v6.json', '@data/crops-v7.json');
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
      input: {onKeyDown: (key, callback, priority) => {events["key:" + key] = callback;}},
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
        fileInPath: () => true,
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
          if (tool.endsWith('ffprobe')) return {status: 0, stdout: JSON.stringify({
            streams: [{width: 1920, height: 1080}], format: {duration: 1000},
          })};
          if (args.some(value => value.startsWith('cropdetect=')))
            return {status: 0, stderr: 'crop=' + (options.nativeCrop || '1920:960:0:60')};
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
  let comparisons=0;
  for (const first of samples) for(const second of samples) for(const third of samples) {
    const options={samples:[first,second,third]};
    const old=create(oldSource,options), beta=create(source,options);
    await evaluate(old); await evaluate(beta);
    equal(beta.effects,old.effects);
    equal(decoderCalls(beta),decoderCalls(old));
    assert.equal(beta.storage[cachePath],old.storage[cachePath]);
    comparisons++;
  }
  const narrow=[bounds(12,203,100,383),bounds(12,203,100,383)].join('\n');
  const blocked=create(source,{samples:[samples[1],narrow],prefs:enabledPrefs()});
  await evaluate(blocked);
  assert.equal(records(blocked).at(-1).state,'uncertain');
  assert.ok(blocked.eval('sessionCandidate'));
  const before=blocked.calls.length;
  const cacheBefore=blocked.storage[cachePath];
  await blocked.eval('toggleForcedCrop()');
  assert.equal(blocked.calls.length,before);
  assert.equal(blocked.effects.at(-1)[1],'Auto Crop: forced ON');
  assert.equal(blocked.storage[cachePath],cacheBefore);
  await blocked.eval('toggleAutoCrop()');
  assert.equal(blocked.eval('cropIsActive'),false);
  await blocked.eval('toggleForcedCrop()');
  await blocked.eval('toggleForcedCrop()');
  assert.equal(blocked.eval('cropIsActive'),false);
  assert.equal(blocked.item('Forced Crop').keyBinding,'Alt+c');
  assert.equal(blocked.events['key:C'],undefined);
  assert.equal(blocked.events['key:Alt+c'],undefined);
  await blocked.item('Forced Crop').action();
  assert.equal(blocked.eval('cropIsActive'),true);
  await blocked.item('Forced Crop').action();
  assert.equal(blocked.eval('cropIsActive'),false);
  assert.equal(blocked.item('Toggle Crop').keyBinding,'c');
  blocked.events['iina.file-loaded']();
  assert.equal(blocked.eval('sessionCandidate'),null);

  const cachedVariable=JSON.stringify({[video]:{validation:1,state:'variable'}});
  const fresh=create(source,{storage:{[cachePath]:cachedVariable},samples:[samples[1]],prefs:enabledPrefs()});
  await fresh.eval('toggleForcedCrop()');
  assert.equal(fresh.effects.at(-1)[1],'Auto Crop: forced ON');
  assert.equal(fresh.storage[cachePath],cachedVariable);
  assert.ok(!records(fresh).some(x=>x.stage==='validation-sample'));
  assert.equal(records(fresh).at(-1).state,'forced-on');

  for(const sample of [samples[0],samples[2],samples[3]]) {
    const none=create(source,{samples:[sample]});
    await none.eval('toggleForcedCrop()');
    assert.equal(none.effects.at(-1)[1],'Auto Crop: no crop candidate');
    assert.ok(!none.storage[cachePath]);
    assert.equal(none.eval('cropIsActive'),false);
  }
  const invalid=create();
  invalid.eval('detectCrop = async () => null');
  await invalid.eval('toggleForcedCrop()');
  assert.equal(invalid.effects.at(-1)[1],'Auto Crop: forced ON');

  const early=create();
  early.events['iina.file-loaded']();
  const automatic=early.timers.find(t=>t.milliseconds===750);
  await early.eval('toggleForcedCrop()');
  const count=early.calls.length;
  automatic.callback();
  assert.equal(early.calls.length,count,'delayed Auto cannot override Forced');

  let release;
  const pending=create(source,{onExec:n=>n===1?new Promise(r=>release=r):undefined});
  const work=pending.eval('toggleForcedCrop()');
  await pending.eval('toggleForcedCrop()');
  assert.equal(pending.calls.length,1);
  pending.events['mpv.end-file']();
  release(); await work;
  assert.equal(pending.eval('cropIsActive'),false);
  assert.equal(pending.eval('sessionCandidate'),null);
  assert.equal(pending.eval('pendingAnalyses'),0);

  for(const status of [{idle:true},{isNetworkResource:true}]) {
    const client=create(source,{status});
    await client.eval('toggleForcedCrop()');
    assert.equal(client.calls.length,0);
  }
  const failing=create(source,{errorAt:2});
  await failing.eval('toggleForcedCrop()');
  assert.equal(failing.eval('pendingAnalyses'),0);
  assert.equal(failing.eval('cropIsActive'),false);
  assert.ok(!failing.storage[cachePath]);

  const variable=create(source,{storage:{[cachePath]:cachedVariable},
    samples:[samples[0],samples[1]],prefs:enabledPrefs()});
  await variable.eval('toggleForcedCrop()');
  assert.equal(variable.effects.at(-1)[1],'Auto Crop: forced ON');
  assert.equal(variable.storage[cachePath],cachedVariable);
  assert.ok(records(variable).some(x=>x.stage==='forced-candidate'));
  assert.equal(variable.eval('sessionCandidate.crop.y * 2 + sessionCandidate.crop.height'),1080);
  assert.equal(variable.eval('sessionCandidate.crop.width'),1920);

  const long=create(source,{samples:[samples[0]]});
  long.eval('samplePixels = async (f,p,s,fraction,offset,seconds) => ({height:216,stderr: seconds===2 ? "[Parsed_bbox_0] x1:0 x2:383 y1:28 y2:187 w:384 h:160\\n[Parsed_bbox_0] x1:0 x2:383 y1:28 y2:187 w:384 h:160" : ""})');
  await long.eval('toggleForcedCrop()');
  assert.equal(long.effects.at(-1)[1],'Auto Crop: forced ON');

  const center=create();
  const centered=center.eval('centeredForcedCrop({width:1920,height:802,x:0,y:130,value:"1920:802:0:130"},{width:1920,height:1080})');
  assert.equal(centered.y,138);
  assert.equal(centered.height,804);
  assert.equal(centered.width,1920);
  // Thin bars: 4+4 pixels / 216 = 3.70%, representative of Aliens.
  const thin = [bounds(4,211), bounds(4,211), bounds(4,211)].join('\n');
  const thinOptions = {samples:[thin], nativeCrop:'1920:1040:0:20'};
  const stableThin = create(oldSource, thinOptions);
  await evaluate(stableThin);
  assert.equal(stableThin.eval('cropIsActive'), false);
  const betaThin = create(source, thinOptions);
  await evaluate(betaThin);
  assert.equal(betaThin.eval('cropIsActive'), true);
  assert.equal(JSON.parse(betaThin.storage[cachePath])[video].crop.value,'1920:1040:0:20');
  const forcedThin = create(source, thinOptions);
  await forcedThin.eval('toggleForcedCrop()');
  assert.equal(forcedThin.eval('cropIsActive'),true);
  assert.equal(forcedThin.eval('sessionCandidate.crop.value'),'1920:1040:0:20');
  assert.ok(!forcedThin.storage[cachePath]);

  // Under 3% must still be rejected by Auto and FC.
  const tiny=[bounds(3,212),bounds(3,212)].join('\n');
  for (const action of ['activateAutoCrop(true)','toggleForcedCrop()']) {
    const rejected = create(source,{samples:[tiny],nativeCrop:'1920:1050:0:15'});
    await rejected.eval(action);
    assert.equal(rejected.eval('cropIsActive'),false);
  }
  assert.equal(betaThin.eval('isValidCrop({width:1920,height:1048,x:0,y:16,value:"1920:1048:0:16"},{width:1920,height:1080})'),false);
  assert.equal(betaThin.eval('isValidCrop({width:1920,height:1046,x:0,y:17,value:"1920:1046:0:17"},{width:1920,height:1080})'),true);
  // Thin bars do not bypass automatic variable-AR protection.
  const thinVariable = create(source,{samples:[thin,samples[0]],nativeCrop:'1920:1040:0:20'});
  await evaluate(thinVariable);
  assert.equal(thinVariable.eval('cropIsActive'),false);
  assert.equal(JSON.parse(thinVariable.storage[cachePath])[video].state,'variable');
  // Real production-cache path is never read, written, or cleared by beta.
  const productionPath='@data/crops-v6.json';
  const production=JSON.stringify({[video]:{validation:1,state:'variable'}});
  const isolated=create(source,{...thinOptions,storage:{[productionPath]:production}});
  await evaluate(isolated);
  assert.ok(isolated.calls.length>0);
  assert.equal(isolated.eval('cropIsActive'),true);
  isolated.eval('clearAllCropCache()');
  assert.equal(isolated.storage[cachePath],'{}');
  assert.equal(isolated.storage[productionPath],production);
  assert.ok(!isolated.writes.includes(productionPath));
  // Option+C ON then OFF before Auto must stay OFF.
  const forcedEarly=create();
  forcedEarly.events['iina.file-loaded']();
  const forcedTimer=forcedEarly.timers.find(t=>t.milliseconds===750);
  await forcedEarly.eval('toggleForcedCrop()');
  await forcedEarly.eval('toggleForcedCrop()');
  const forcedEffects=JSON.stringify(forcedEarly.effects);
  forcedTimer.callback(); await new Promise(resolve=>setImmediate(resolve));
  assert.equal(JSON.stringify(forcedEarly.effects),forcedEffects);
  assert.equal(forcedEarly.eval('cropIsActive'),false);
  console.log('PASS: 3% boundary, thin bars Auto/FC, sub-3% rejection, thin variable AR, production-cache isolation/clear and Option+C precedence.');
  console.log('PASS: '+comparisons+' automatic differential scenarios vs 1.4.5 (cache path normalized); forced reuse, cache preservation, candidate search/missing, C/Option+C toggles, file reset, cancellation, duplicate requests, Auto timer, errors and menu bindings.');
})().catch(error=>{console.error(error);process.exitCode=1;});

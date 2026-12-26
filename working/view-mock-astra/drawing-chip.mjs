// Which chip draws the pages of a Chrome that is driven over its debug port. chipWatch() reads the chip's real name from
// every WebGL context the pages make, and once more at the end from a new one, as Chrome can go on with another chip
// after its graphics process crashed. A run fails that another kind of chip drew, that no chip drew, that lost a context, or
// whose graphics process was not the same all along: a page that is left right after a crash never tells of its lost context.
//   const chip = chipWatch({ kind: 'card', call, graphicsProcess: () => graphicsProcessAt('127.0.0.1:9222') });
//                                                     // call(method, params) sends the page one command and gives its result
//   chip.message(method, params);                     // for every event Chrome sends
//   await chip.install();                             // after Page.enable and Runtime.enable, before the first page
//   if (!await chip.verdict()) process.exitCode = 1;  // while the page is still open; also after a failed check
import { setTimeout as sleep } from 'node:timers/promises';

const SOFTWARE = /SwiftShader|llvmpipe|Basic Render|WARP|Software/i, NO_NAME = 'not told';
const FITS = { cpu: name => SOFTWARE.test(name), card: name => name !== NO_NAME && !SOFTWARE.test(name) };
const BINDING = 'drawnBy', LOOK = 'lookAtChip', ANSWER_MS = 10000, AGAIN_MS = 50;

// Page side, before the page's own code.
function watchContexts(binding, look, noName) {
  const tell = what => window[binding](JSON.stringify(what)), seen = new WeakSet(), lost = new WeakSet(), asked = new WeakSet(), all = [];   // `all` holds none of them back from being cleared away
  const lose = context => {
    if (asked.delete(context)) tell({ lostOnPurpose: true });
    else if (!lost.has(context)) { lost.add(context); tell({ lost: true }); }
  };
  // A check that calls loseContext() itself, to see the page recover, has lost nothing by it. The browser gives one such object for each context.
  const watchLoser = context => {
    const loser = context.getExtension('WEBGL_lose_context'), loseContext = loser?.loseContext;
    if (loser) loser.loseContext = () => { asked.add(context); loseContext.call(loser); };
  };
  for (const kind of [window.HTMLCanvasElement, window.OffscreenCanvas]) {
    const { getContext } = kind.prototype;
    kind.prototype.getContext = function (type, ...rest) {
      const context = getContext.call(this, type, ...rest);
      if (!/webgl/.test(type)) return context;
      if (!context) tell({ missing: type });
      else if (!seen.has(context)) {
        seen.add(context);
        all.push(new WeakRef(context));
        watchLoser(context);
        const info = context.getExtension('WEBGL_debug_renderer_info');
        tell({ name: info && context.getParameter(info.UNMASKED_RENDERER_WEBGL) || noName });
        this.addEventListener('webglcontextlost', () => lose(context));
      }
      return context;
    };
  }
  // The end of a run: contexts lost without their event so far, and a new context's name.
  window[look] = () => {
    for (const context of all.map(one => one.deref())) if (context?.isContextLost()) lose(context);
    new OffscreenCanvas(1, 1).getContext('webgl');
  };
}

// The id of the graphics process of the Chrome whose debug port is at `host`, or null while it has none. Only the browser itself tells it, not a page.
export async function graphicsProcessAt(host) {
  const { webSocketDebuggerUrl } = await (await fetch(`http://${host}/json/version`)).json(), ws = new WebSocket(webSocketDebuggerUrl);
  try {
    const { result, error } = await new Promise((ok, no) => {
      ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'SystemInfo.getProcessInfo' }));
      ws.onmessage = event => ok(JSON.parse(event.data));
      ws.onerror = ws.onclose = () => no(Error('the browser does not answer'));
    });
    if (error) throw Error(error.message);
    return result.processInfo.find(({ type }) => type === 'GPU')?.id ?? null;
  } finally { ws.close(); }
}

export function chipWatch({ kind, call, graphicsProcess, print = console.log }) {
  const fits = Object.hasOwn(FITS, kind) ? FITS[kind] : null;
  if (!fits) throw Error(`The kind of chip is ${Object.keys(FITS).join(' or ')}, not ${kind}`);
  const names = new Map(), processes = new Set(), reads = [];
  let lost = 0, onPurpose = 0, missing = 0, told = 0, unread = 0;
  // Before the first page Chrome may still be starting its graphics process: `wait` gives it time.
  const readProcess = async wait => {
    try {
      let id = await graphicsProcess();
      for (const end = Date.now() + ANSWER_MS; wait && id === null && Date.now() < end; id = await graphicsProcess()) await sleep(AGAIN_MS);
      if (id === null) throw Error('there is none');
      processes.add(id);
    } catch (error) { unread++; print(`CHIP graphics process not read: ${error.message}`); }
  };
  return {
    async install() {
      await readProcess(true);   // a crash between the first context and its answer would else go unseen
      await call('Runtime.addBinding', { name: BINDING });
      await call('Page.addScriptToEvaluateOnNewDocument', { source: `(${watchContexts})(${[BINDING, LOOK, NO_NAME].map(x => JSON.stringify(x)).join()})` });
    },
    message(method, params) {
      if (method !== 'Runtime.bindingCalled' || params.name !== BINDING) return;
      const what = JSON.parse(params.payload);
      told++;
      if (what.lost) { lost++; print('CHIP a context was lost'); }
      else if (what.lostOnPurpose) { onPurpose++; print('CHIP a context was lost by the check itself'); }
      else if (what.missing) { missing++; print(`CHIP no ${what.missing} context could be made`); }
      else {
        if (!names.has(what.name)) print(`CHIP drawn by ${what.name}`);
        names.set(what.name, (names.get(what.name) ?? 0) + 1);
        reads.push(readProcess(false));
      }
    },
    // Prints what drew, and tells whether it was what was asked for, all of it, to the end, with nothing lost.
    async verdict() {
      const during = names.size, before = told;
      let end = 'read at the end', timer;
      try {
        const late = new Promise((_, no) => { timer = setTimeout(() => no(Error('no answer')), ANSWER_MS); });
        const { exceptionDetails } = await Promise.race([call('Runtime.evaluate', { expression: `${LOOK}()` }), late]);
        if (exceptionDetails) throw Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
        if (told === before) throw Error('nothing told');
      } catch (error) { end = `NOT READ AT THE END (${error.message.split('\n')[0]})`; }
      finally { clearTimeout(timer); }
      reads.push(readProcess(false));
      await Promise.all(reads);
      const ok = during > 0 && [...names.keys()].every(fits) && !lost && !missing && !end.startsWith('NOT') && processes.size === 1 && !unread;
      for (const [name, contexts] of names) print(`CHIP ${name} | ${contexts} contexts`);
      print(`CHIP ${ok ? 'PASS' : 'FAIL'} asked for ${kind}; ${names.size} names, ${lost} contexts lost, ${onPurpose} lost by the check itself, ${missing} not made, ${processes.size} graphics processes, ${end}`);
      return ok;
    },
  };
}

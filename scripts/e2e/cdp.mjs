// Tiny Chrome DevTools Protocol driver: one isolated "phone" (browser context) per test user.
// Needs Node 20 with --experimental-websocket (or Node 22+).
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ port = Number(process.env.CDP_PORT) || 9333 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'gm-e2e-'));
  const proc = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', 'about:blank',
  ], { stdio: 'ignore' });
  let wsUrl;
  for (let i = 0; i < 60 && !wsUrl; i++) {
    try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await sleep(250); }
  }
  if (!wsUrl) throw new Error('Chrome did not start');
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let nextId = 1;
  const pending = new Map();
  const listeners = new Set();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(`${msg.error.message} ${msg.error.data || ''}`)) : resolve(msg.result);
    } else listeners.forEach((l) => l(msg));
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

  async function newPhone(name, { width = 390, height = 844 } = {}) {
    const { browserContextId } = await send('Target.createBrowserContext');
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId);
    const errors = [];
    listeners.add((msg) => {
      if (msg.sessionId !== sessionId) return;
      if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text);
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        errors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
      }
    });
    await s('Page.enable');
    await s('Runtime.enable');
    await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
    await s('Emulation.setTouchEmulationEnabled', { enabled: true });

    const phone = {
      name,
      errors,
      async goto(url, wait = 2500) {
        await s('Page.navigate', { url });
        await sleep(wait);
      },
      async reload(wait = 2500) {
        await s('Page.reload', {});
        await sleep(wait);
      },
      async eval(expression) {
        const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(`${name}: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
        return r.result.value;
      },
      /** Raw DevTools command for this phone, e.g. ('Emulation.setCPUThrottlingRate', { rate: 6 }). */
      cdp: s,
      /** Runs `source` in every new document before the page's own scripts. */
      async onNewDocument(source) {
        await s('Page.addScriptToEvaluateOnNewDocument', { source });
      },
      text() {
        return phone.eval('document.body.innerText');
      },
      /** Clicks the smallest visible button/link whose text or aria-label contains `label`. */
      async click(label, wait = 900) {
        const ok = await phone.eval(`(() => {
          const want = ${JSON.stringify(label)};
          const els = [...document.querySelectorAll('button, a, [role=button]')].filter((e) => {
            const r = e.getBoundingClientRect();
            const t = (e.innerText || '') + ' ' + (e.getAttribute('aria-label') || '');
            return r.width > 0 && r.height > 0 && t.includes(want);
          });
          els.sort((a, b) => a.innerText.length - b.innerText.length);
          if (!els[0]) return false;
          els[0].click();
          return true;
        })()`);
        if (!ok) throw new Error(`${name}: no button "${label}"`);
        await sleep(wait);
      },
      /** Types into the input matched by `selector` the way React notices. */
      async type(selector, value) {
        const ok = await phone.eval(`(() => {
          const el = document.querySelector(${JSON.stringify(selector)});
          if (!el) return false;
          const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
          Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)});
          el.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        })()`);
        if (!ok) throw new Error(`${name}: no input ${selector}`);
        await sleep(200);
      },
      async shot(file) {
        const { data } = await s('Page.captureScreenshot', { format: 'png' });
        writeFileSync(file, Buffer.from(data, 'base64'));
      },
    };
    return phone;
  }

  return {
    newPhone,
    async close() {
      try { await send('Browser.close'); } catch {}
      proc.kill();
    },
  };
}

export { sleep };

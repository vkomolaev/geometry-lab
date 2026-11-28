import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export async function launch(url, { width = 1100, height = 900, port = 9333, level } = {}) {
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, '--disable-gpu', `--window-size=${width},${height}`, `--user-data-dir=${tmpdir()}/geometry-lab-cdp-${port}`, 'about:blank'], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (targets.length) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, (d) => (d.error ? rej(new Error(method + ': ' + d.error.message)) : res(d.result))); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await new Promise((r) => setTimeout(r, 800));
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
  const mouse = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const touch = (type, x, y) => send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  // The profile dir is reused between runs: start from clean storage, optionally on a given cut level.
  const KEY = 'geometricka-laborator:game-progress:v2';
  await ev(`localStorage.clear(); ${level ? `localStorage.setItem('${KEY}', JSON.stringify({ current: '${level}', done: [] }));` : ''} location.reload()`);
  await new Promise((r) => setTimeout(r, 800));
  const close = () => { ws.close(); proc.kill(); };
  return { send, ev, mouse, touch, close };
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

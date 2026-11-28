import { launch, sleep } from './cdp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const b = await launch('http://localhost:4173/#/hra', { level: 'c2', port: 9344 });
const states = [
  ['hra', ''],
  ['vyuka', ''],
  ['vyuka', `[...document.querySelectorAll('.lesson-tabs button')][1].click()`],
  ['test', ''],
  ['test', `[...document.querySelectorAll('button')].find(x=>x.textContent==='Začít test').click()`],
];
for (const [w, h] of [[820, 1180], [1280, 800], [375, 740]]) {
  await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 800 });
  for (const [route, act] of states) {
    await b.send('Page.navigate', { url: `http://localhost:4173/?r=${Math.random()}#/${route}` }); await sleep(500);
    if (act) { await b.ev(act); await sleep(150); }
    const m = await b.ev(`({ sw: document.scrollingElement.scrollWidth, cw: document.scrollingElement.clientWidth, small: [...document.querySelectorAll('button, nav a')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim()).slice(0, 5) })`);
    ok(m.sw <= m.cw, `${w}×${h} #/${route}${act ? ' (next state)' : ''}: no horizontal scroll (${m.sw}/${m.cw})`);
    ok(m.small.length === 0, `${w}×${h} #/${route}${act ? ' (next state)' : ''}: all buttons ≥44 px tall ${m.small.length ? JSON.stringify(m.small) : ''}`);
  }
}
// keyboard reachability at tablet size, per state
await b.send('Emulation.setDeviceMetricsOverride', { width: 820, height: 1180, deviceScaleFactor: 1, mobile: false });
for (const [route, act] of states) {
  await b.send('Page.navigate', { url: `http://localhost:4173/?k=${Math.random()}#/${route}` }); await sleep(500);
  if (act) { await b.ev(act); await sleep(150); }
  const want = await b.ev(`[...document.querySelectorAll('a[href], button:not(:disabled), [tabindex="0"]')].filter(e => e.getClientRects().length && !e.closest('[hidden]')).length`);
  await b.ev(`document.activeElement?.blur(); window.__seen = new Set(); document.addEventListener('focusin', e => __seen.add(e.target))`);
  for (let i = 0; i < want + 5; i++) { await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); }
  const missing = await b.ev(`[...document.querySelectorAll('a[href], button:not(:disabled), [tabindex="0"]')].filter(e => e.getClientRects().length && !e.closest('[hidden]') && !__seen.has(e)).map(e => e.getAttribute('aria-label') || e.textContent.trim())`);
  ok(missing.length === 0, `#/${route}${act ? ' (next state)' : ''}: Tab reaches all ${want} controls ${missing.length ? JSON.stringify(missing) : ''}`);
  const named = await b.ev(`[...document.querySelectorAll('button, [role="button"], a[href]')].filter(e => e.getClientRects().length && !(e.getAttribute('aria-label') || e.textContent.trim())).length`);
  ok(named === 0, `#/${route}${act ? ' (next state)' : ''}: every control has an accessible name`);
}
b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);

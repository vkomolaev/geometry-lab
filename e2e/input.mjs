// Input variety: 44 px cut targets on a phone, stylus (pen) events, and a second finger being ignored.
import { launch, sleep } from './cdp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const xy = (q, r) => ({ x: q + r / 2, y: (r * Math.sqrt(3)) / 2 });
const pt = (b, q, r) => b.ev(`(() => { const s=document.querySelector('svg.board'); const v=s.createSVGPoint(); v.x=${xy(q, r).x}; v.y=${-xy(q, r).y}; const c=v.matrixTransform(s.getScreenCTM()); return {x:c.x,y:c.y}; })()`);
const parts = (b) => b.ev(`[...document.querySelectorAll('.piece-body')].map(g=>g.querySelectorAll('polygon').length).sort((x,y)=>x-y).join('+')`);
const touches = (b, type, pts) => b.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
const pen = (b, type, x, y) => b.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });

// phone: targets and an off-centre touch
let b = await launch('http://localhost:4173/#/hra', { level: 'c2', width: 390, height: 844, port: 9348 });
await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await b.send('Page.reload'); await sleep(800);
const min = await b.ev(`Math.min(...[...document.querySelectorAll('.cut-hit')].map(c=>c.getBoundingClientRect().width))`);
ok(min >= 43.9, `phone: cut point targets at least 44 px (${min.toFixed(2)})`);
await b.ev(`document.querySelector('svg.board').scrollIntoView({ block: 'center' })`); await sleep(100);
{
  const a = await pt(b, 2, 0), c = await pt(b, 0, 2), nb = await pt(b, 1, 0);
  const d = Math.hypot(nb.x - a.x, nb.y - a.y), s = { x: a.x + ((nb.x - a.x) / d) * 14, y: a.y + ((nb.y - a.y) / d) * 14 };
  await touches(b, 'touchStart', [{ ...s, id: 1 }]);
  for (let i = 1; i <= 10; i++) await touches(b, 'touchMove', [{ x: s.x + ((c.x - s.x) * i) / 10, y: s.y + ((c.y - s.y) * i) / 10, id: 1 }]);
  await touches(b, 'touchEnd', []); await sleep(150);
  ok((await parts(b)) === '4+12', 'phone: touch 14 px off-centre starts at the nearest node and cuts (2,0)->(0,2)');
}

// largest level (3, hexagon 3) on the phone: figure fully inside the board and targets still 44 px
await b.ev(`localStorage.setItem('geometricka-laborator:game-progress:v2', JSON.stringify({ current: 'c3', done: [] })); location.reload()`); await sleep(800);
{
  const r = await b.ev(`(() => { const s=document.querySelector('svg.board').getBoundingClientRect(); const p=[...document.querySelectorAll('.board polygon')].map(x=>x.getBoundingClientRect()); const hits=[...document.querySelectorAll('.cut-hit')].map(c=>c.getBoundingClientRect().width); return { inside: p.every(q=>q.left>=s.left-0.5&&q.right<=s.right+0.5&&q.top>=s.top-0.5&&q.bottom<=s.bottom+0.5), min: Math.min(...hits), n: hits.length, cells: p.length }; })()`);
  ok(r.inside && r.cells > 0, `phone level 3: figure and target fully visible in the board (${r.cells} cells)`);
  ok(r.min >= 43.9 && r.n > 0, `phone level 3: ${r.n} cut point targets at least 44 px (${r.min.toFixed(2)})`);
}
b.close();

// stylus and two fingers on a tablet
b = await launch('http://localhost:4173/#/hra', { level: 'c2', width: 820, height: 1180, port: 9349 });
await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
{
  const a = await pt(b, 2, 0), c = await pt(b, 0, 2);
  await b.ev(`window.__types=[]; addEventListener('pointerdown', e => __types.push(e.pointerType), true)`);
  await pen(b, 'mousePressed', a.x, a.y);
  for (let i = 1; i <= 10; i++) await pen(b, 'mouseMoved', a.x + ((c.x - a.x) * i) / 10, a.y + ((c.y - a.y) * i) / 10);
  await pen(b, 'mouseReleased', c.x, c.y); await sleep(150);
  ok((await parts(b)) === '4+12' && (await b.ev('__types[0]')) === 'pen', 'stylus: pen events cut the polygon');
  const tf = () => b.ev(`[...document.querySelectorAll('.piece')].map(g=>g.getAttribute('transform'))`);
  const grab = (i) => b.ev(`(() => { const g=document.querySelectorAll('.piece')[${i}]; for (const p of g.querySelectorAll('polygon')) { const r=p.getBoundingClientRect(); const x=r.x+r.width/2, y=r.y+r.height*0.62; if (document.elementFromPoint(x,y)?.closest('.piece')===g) return {x,y}; } })()`);
  let g = await grab(0); const t0 = await tf();
  await pen(b, 'mousePressed', g.x, g.y);
  for (let i = 1; i <= 8; i++) await pen(b, 'mouseMoved', g.x + i * 8, g.y + i * 4);
  await pen(b, 'mouseReleased', g.x + 64, g.y + 32); await sleep(150);
  ok((await tf()).filter((t) => !t0.includes(t)).length === 1, 'stylus: pen drag moves one piece');
  // second finger on the other piece while the first one drags
  const g0 = await grab(0), g1 = await grab(1), before = await tf();
  await touches(b, 'touchStart', [{ ...g0, id: 1 }]);
  await touches(b, 'touchStart', [{ ...g0, id: 1 }, { ...g1, id: 2 }]);
  for (let i = 1; i <= 8; i++) await touches(b, 'touchMove', [{ x: g0.x + i * 6, y: g0.y + i * 3, id: 1 }, { x: g1.x - i * 6, y: g1.y - i * 6, id: 2 }]);
  await touches(b, 'touchEnd', [{ x: g0.x + 48, y: g0.y + 24, id: 1 }]); await touches(b, 'touchEnd', []); await sleep(200);
  ok((await tf()).filter((t) => !before.includes(t)).length === 1, 'two fingers on pieces: only the first finger moves a piece');
}
// second finger on another node while the first one cuts
await b.send('Page.reload'); await sleep(800);
{
  const a = await pt(b, 2, 0), c = await pt(b, 0, 2), o = await pt(b, 4, 0);
  await touches(b, 'touchStart', [{ ...a, id: 1 }]);
  await touches(b, 'touchStart', [{ ...a, id: 1 }, { ...o, id: 2 }]);
  for (let i = 1; i <= 10; i++) await touches(b, 'touchMove', [{ x: a.x + ((c.x - a.x) * i) / 10, y: a.y + ((c.y - a.y) * i) / 10, id: 1 }, { x: o.x + i * 3, y: o.y, id: 2 }]);
  await touches(b, 'touchEnd', [{ x: c.x, y: c.y, id: 1 }]); await touches(b, 'touchEnd', []); await sleep(150);
  ok((await parts(b)) === '4+12', 'two fingers while cutting: the first finger\'s cut is applied');
}
b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);

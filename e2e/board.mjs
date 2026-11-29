import { launch, sleep } from './cdp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const b = await launch('http://localhost:4173/#/hra', { level: 'c2', port: 9337 });
const xy = (q, r) => ({ x: q + r / 2, y: (r * Math.sqrt(3)) / 2 });
const scr = (X, Y) => b.ev(`(() => { const s=document.querySelector('svg.board'); const p=s.createSVGPoint(); p.x=${X}; p.y=${-Y}; const c=p.matrixTransform(s.getScreenCTM()); return {x:c.x,y:c.y,scale:s.getScreenCTM().a}; })()`);
const button = (t) => b.ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(t)}).click()`).then(() => sleep(60));
const info = (id) => b.ev(`(() => { const g=[...document.querySelectorAll('.piece')].find(p=>p.querySelector('[aria-label="Dílek ${id}"]')); const m=/translate\\(([-\\d.e]+) ([-\\d.e]+)\\) rotate\\(([-\\d.e]+)\\)/.exec(g.getAttribute('transform')); return {x:+m[1], y:-m[2], angle:-m[3], free:g.classList.contains('is-free'), sel:g.classList.contains('is-selected')}; })()`);
const grabPoint = (id) => b.ev(`(() => { const g=[...document.querySelectorAll('.piece')].find(p=>p.querySelector('[aria-label="Dílek ${id}"]')); for (const poly of g.querySelectorAll('.piece-body polygon')) { const r=poly.getBoundingClientRect(); const x=r.x+r.width/2, y=r.y+r.height*0.62; if (document.elementFromPoint(x,y)?.closest('.piece')===g) return {x,y}; } return null; })()`);
const moveSeq = async (a, c, n = 10, release = true) => { await b.mouse('mousePressed', a.x, a.y); for (let i = 1; i <= n; i++) await b.mouse('mouseMoved', a.x + ((c.x - a.x) * i) / n, a.y + ((c.y - a.y) * i) / n); if (release) await b.mouse('mouseReleased', c.x, c.y); await sleep(60); };
async function cutRef() { const p = xy(2, 0), q = xy(0, 2); await moveSeq(await scr(p.x, p.y), await scr(q.x, q.y), 8); }
// small piece A (cells of triangle (0,0),(2,0),(0,2)) has lattice-local centroid:
const cA = { x: 1, y: Math.sqrt(3) / 3 };
const world = (i) => { const a = (i.angle * Math.PI) / 180; return { x: cA.x * Math.cos(a) - cA.y * Math.sin(a) + i.x, y: cA.x * Math.sin(a) + cA.y * Math.cos(a) + i.y }; };

await cutRef();
// drag A by 3 lattice units
const A0 = await info('A'), B0 = await info('B'); const { scale } = await scr(0, 0);
let g = await grabPoint('A');
const H = Math.sqrt(3) / 2; await moveSeq(g, { x: g.x - 2.5 * scale + 3, y: g.y - 3 * H * scale + 2 }, 10, false);
ok((await info('A')).free, 'no snapping while dragging');
await b.mouse('mouseReleased', g.x - 2.5 * scale + 3, g.y - 3 * H * scale + 2); await sleep(60);
const A1 = await info('A'), B1 = await info('B');
ok(!A1.free && Math.abs(A1.x - A0.x + 2.5) < 1e-9 && Math.abs(A1.y - A0.y - 3 * H) < 1e-9, `drag snapped onto the lattice (dx=${(A1.x - A0.x).toFixed(3)}, dy=${(A1.y - A0.y).toFixed(3)})`);
ok(B1.x === B0.x && B1.y === B0.y, 'other piece did not move');
// pointer leaves the outline: capture keeps the drag
g = await grabPoint('A');
await moveSeq(g, { x: g.x, y: g.y + 120 }, 8);
const A2 = await info('A'); ok(A1.y - A2.y > 1, `drag continued outside the piece outline (dy=${(A2.y - A1.y).toFixed(2)})`);
ok(await b.ev(`getComputedStyle(document.querySelector('.board-grid')).pointerEvents==='none'`), 'grid does not capture pointer events');
await button('Zpět'); const A3 = await info('A');
ok(Math.abs(A3.x - A1.x) < 1e-9 && Math.abs(A3.y - A1.y) < 1e-9, 'Zpět restores the previous pose');

// rotation handle through 37 degrees about a fixed centre
g = await grabPoint('A'); await b.mouse('mousePressed', g.x, g.y); await b.mouse('mouseReleased', g.x, g.y); await sleep(50);
ok((await info('A')).sel, 'click selects the piece');
const before = await info('A'); const w0 = world(before); const c = await scr(w0.x, w0.y);
const h = await b.ev(`(() => { const r=document.querySelector('.rotate-handle circle').getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
const r = Math.hypot(h.x - c.x, h.y - c.y), a0 = Math.atan2(h.y - c.y, h.x - c.x), t = (37 * Math.PI) / 180;
await b.mouse('mousePressed', h.x, h.y);
for (let i = 1; i <= 10; i++) { const a = a0 + (t * i) / 10; await b.mouse('mouseMoved', c.x + r * Math.cos(a), c.y + r * Math.sin(a)); }
const rot = await info('A'); const w1 = world(rot);
ok(Math.abs(Math.abs(rot.angle - before.angle) - 37) < 0.5, `handle rotated by ${(rot.angle - before.angle).toFixed(2)}°`);
ok(Math.hypot(w1.x - w0.x, w1.y - w0.y) < 0.01, `centre stayed fixed (${Math.hypot(w1.x - w0.x, w1.y - w0.y).toExponential(1)})`);
await b.mouse('mouseReleased', c.x + r * Math.cos(a0 + t), c.y + r * Math.sin(a0 + t)); await sleep(50);
ok((await info('A')).free, 'released 37° off stays free (no false snap)');

// keyboard: focus piece, Enter selects, Enter on "Otočit vpravo" rotates by 60 and snaps
await button('Znovu'); await cutRef();
const key = async () => { await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await sleep(50); };
await b.ev(`document.querySelector('[aria-label="Dílek A"]').focus()`); await key();
await b.ev(`document.querySelector('[aria-label="Otočit vpravo o 60°"]').focus()`); await key();
const kb = await info('A'); ok(((kb.angle % 360) + 360) % 360 === 300 && !kb.free, `keyboard rotation: ${kb.angle}° and snapped`);

// touch drag on a small scrollable viewport
await b.send('Emulation.setDeviceMetricsOverride', { width: 420, height: 560, deviceScaleFactor: 2, mobile: true });
await b.send('Emulation.setTouchEmulationEnabled', { enabled: true }); await sleep(300);
await b.ev(`document.querySelector('.shell').style.paddingBottom = '600px'`); // the page now fits 560 px; force a scroll range
const sy = await b.ev('document.scrollingElement.scrollHeight > innerHeight'); ok(sy, 'page is scrollable at this viewport');
await b.ev(`document.querySelector('[aria-label="Dílek A"]').scrollIntoView({ block: 'center' })`); await sleep(100);
const s0 = await b.ev('scrollY'); const T0 = await info('A'); g = await grabPoint('A');
await b.touch('touchStart', g.x, g.y); for (let i = 1; i <= 10; i++) await b.touch('touchMove', g.x + i * 3, g.y - i * 6); await b.touch('touchEnd'); await sleep(100);
const T1 = await info('A'); const s1 = await b.ev('scrollY');
ok(Math.hypot(T1.x - T0.x, T1.y - T0.y) > 0.5, `touch drag moved the piece (${Math.hypot(T1.x - T0.x, T1.y - T0.y).toFixed(2)} units)`);
ok(s0 === s1, `page did not scroll (scrollY ${s0} → ${s1})`);
b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);

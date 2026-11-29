// "Slož obrazec": switcher, filling by real drags, check messages, hints, reset, Next, phone fit.
import { launch, sleep } from './cdp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
let b = await launch('http://localhost:4173/#/hra', { port: 9351 });
const xy = (q, r) => ({ x: q + r / 2, y: (r * Math.sqrt(3)) / 2 });
const scr = (X, Y) => b.ev(`(() => { const s=document.querySelector('svg.board'); const p=s.createSVGPoint(); p.x=${X}; p.y=${-Y}; const c=p.matrixTransform(s.getScreenCTM()); return {x:c.x,y:c.y,scale:s.getScreenCTM().a}; })()`);
const click = (text) => b.ev(`(() => { const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(text)} || x.getAttribute('aria-label')===${JSON.stringify(text)}); x.click(); return true; })()`).then(() => sleep(60));
const openLevel = (n) => b.ev(`document.querySelector('.puzzle-picker button[aria-label^="Úloha ${n}"]').click()`).then(() => sleep(60));
const status = () => b.ev(`document.querySelector('.status').textContent`);
const levelBar = () => b.ev(`document.querySelector('.level-title').textContent`);
const goal = () => b.ev(`document.querySelector('.game-goal').textContent`);
const transforms = () => b.ev(`[...document.querySelectorAll('.piece')].map(p=>p.getAttribute('transform')).join(';')`);
const drag = async (a, c) => { await b.mouse('mousePressed', a.x, a.y); for (let i = 1; i <= 12; i++) await b.mouse('mouseMoved', a.x + ((c.x - a.x) * i) / 12, a.y + ((c.y - a.y) * i) / 12); await b.mouse('mouseReleased', c.x, c.y); await sleep(60); };
const info = (id) => b.ev(`(() => { const g=[...document.querySelectorAll('.piece')].find(p=>p.querySelector('[aria-label="Dílek ${id}"]')); const m=/translate\\(([-\\d.e]+) ([-\\d.e]+)\\) rotate\\(([-\\d.e]+)\\)/.exec(g.getAttribute('transform')); return {x:+m[1], y:-m[2], angle:((-m[3])%360+360)%360, free:g.classList.contains('is-free')}; })()`);
const grabPoint = (id) => b.ev(`(() => { const g=[...document.querySelectorAll('.piece')].find(p=>p.querySelector('[aria-label="Dílek ${id}"]')); for (const poly of g.querySelectorAll('.piece-body polygon')) { const r=poly.getBoundingClientRect(); const x=r.x+r.width/2, y=r.y+r.height*0.62; if (document.elementFromPoint(x,y)?.closest('.piece')===g) return {x,y}; } return null; })()`);
async function place(id, pose) {
  const g = await grabPoint(id); await b.mouse('mousePressed', g.x, g.y); await b.mouse('mouseReleased', g.x, g.y); await sleep(40);
  let cur = await info(id); const steps = ((pose.k - Math.round(cur.angle / 60)) % 6 + 6) % 6;
  for (let i = 0; i < steps; i++) await click('Otočit vlevo o 60°');
  cur = await info(id); const t = xy(pose.dq, pose.dr); const g2 = await grabPoint(id); const { scale } = await scr(0, 0);
  await drag(g2, { x: g2.x + (t.x - cur.x) * scale, y: g2.y - (t.y - cur.y) * scale });
  const end = await info(id);
  return Math.abs(end.x - t.x) < 1e-6 && Math.abs(end.y - t.y) < 1e-6 && Math.round(end.angle) === (pose.k * 60) % 360 && !end.free;
}

// switcher keeps each game's level; the chosen game survives a reload
await openLevel(2);
await click('Slož obrazec');
ok((await b.ev(`document.querySelector('.game-switch [aria-pressed="true"]').textContent`)) === 'Slož obrazec' && /Vyplň dílky/.test(await goal()) && (await levelBar()) === 'Úloha 1 z 3', 'switcher opens "Slož obrazec" on level 1');
ok((await b.ev(`document.querySelectorAll('.piece').length`)) === 3 && (await b.ev(`!!document.querySelector('.board-target') && document.querySelector('.target-label')?.textContent === 'Cíl'`)) && /Obsah cíle: 16 /.test(await b.ev('document.body.textContent')), 'level 1: outline captioned Cíl, area 16 and 5 pieces');
await click('Rozděl a slož');
ok((await levelBar()) === 'Úloha 2 z 3', 'cut game kept its level 2');
await click('Slož obrazec');
await b.ev('location.reload()'); await sleep(800);
ok(/Vyplň dílky/.test(await goal()), 'last chosen game is open after reload');

// hints highlight places without moving pieces
const start = await transforms();
await click('Nápověda'); const h1 = await b.ev(`document.querySelectorAll('.board-hint polygon').length`);
await click('Nápověda'); const h2 = await b.ev(`document.querySelectorAll('.board-hint polygon').length`);
ok(h1 > 0 && h2 > h1 && (await transforms()) === start, `progressive hint: ${h1} then ${h2} cells, pieces unmoved`);

// "Přehrát řešení" animates the pieces into the outline; "Znovu" returns them
const playBtn = `[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Přehrát řešení'))`;
await b.ev(`${playBtn}.click()`); await sleep(100);
ok(await b.ev(`${playBtn}.disabled`), 'play button is disabled while the animation runs');
await sleep(4200);
ok(/Takto dílky/.test(await status()) && (await transforms()) !== start && (await b.ev(`!document.querySelector('.rotate-handle')`)), 'solution played: pieces moved, board locked: ' + (await status()));
await click('Znovu');
ok((await transforms()) === start, 'Znovu after the animation returns all pieces to the tray');

// check messages: sticking out, then a gap
ok(await place('C', { k: 2, dq: -1, dr: 3 }), 'piece C placed across the outline edge');
await click('Zkontrolovat');
ok(/přečnívá/.test(await status()), 'sticking out reported: ' + (await status()));
await click('Znovu');
ok((await transforms()) === start, 'Znovu returns all pieces to the tray');
ok(await place('A', { k: 5, dq: 3, dr: 0 }), 'piece A placed inside');
await click('Zkontrolovat');
ok(/Zbývá nepokryto: 10 /.test(await status()), 'gap count reported: ' + (await status()));

// solve: A is already in place, add B and C
ok((await place('B', { k: 3, dq: 0, dr: 4 })) && (await place('C', { k: 2, dq: 1, dr: 3 })), 'solution placed');
ok(/^Hotovo!/.test(await status()) && /3 dílky/.test(await status()) && (await b.ev(`!document.querySelector('.rotate-handle')`)), 'solved automatically: ' + (await status()));
await sleep(1400);
ok(await b.ev(`!document.querySelector('.is-blinking') && !document.querySelector('.target-label')`), 'blink ends, outline merged');
await click('Další úloha');
ok((await levelBar()) === 'Úloha 2 z 3' && (await b.ev(`document.querySelectorAll('.piece').length`)) === 5 && (await b.ev(`document.querySelector('.puzzle-picker button[aria-label^="Úloha 1"]').getAttribute('aria-label')`)) === 'Úloha 1, splněno', 'Next opens level 2; level 1 completed');

// last level: its unique solution, then no Next
await openLevel(3);
const sol3 = [['B', { k: 0, dq: -3, dr: 1 }], ['D', { k: 1, dq: -1, dr: 0 }], ['A', { k: 3, dq: -3, dr: 2 }], ['C', { k: 0, dq: -2, dr: 2 }]];
let placedAll = true; for (const [id, pose] of sol3) placedAll = (await place(id, pose)) && placedAll;
ok(placedAll && /^Hotovo!/.test(await status()) && (await b.ev(`!document.querySelector('.next-level')`)), 'level 3 solved by its unique solution, no Next');
b.close();

// phone: level 3 fits the width, lattice side ≥ 40 px
b = await launch('http://localhost:4173/#/hra', { width: 390, height: 844, port: 9352 });
await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await b.ev(`localStorage.setItem('geometricka-laborator:game-mode:v1', 'assembly'); localStorage.setItem('geometricka-laborator:assembly-progress:v1', JSON.stringify({ current: 'a3', done: [] })); location.reload()`); await sleep(800);
const r = await b.ev(`(() => { const s=document.querySelector('svg.board'); const br=s.getBoundingClientRect(); const ps=[...s.querySelectorAll('polygon')].map(p=>p.getBoundingClientRect()); return { side: s.getScreenCTM().a, sw: document.documentElement.scrollWidth, inside: ps.every(q=>q.left>=br.left-0.5&&q.right<=br.right+0.5&&q.top>=br.top-0.5&&q.bottom<=br.bottom+0.5), n: document.querySelectorAll('.piece').length, bar: document.querySelector('.level-title').textContent }; })()`);
ok(r.bar === 'Úloha 3 z 3' && r.n === 4 && r.inside, `phone level 3: outline and ${r.n} pieces inside the board`);
ok(r.side >= 40 && r.sw <= 390, `phone level 3: lattice side ${r.side.toFixed(1)} px, page width ${r.sw}`);
b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);

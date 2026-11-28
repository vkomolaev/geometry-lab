import { launch, sleep } from './cdp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const b = await launch('http://localhost:4173/#/hra', { port: 9335 });
const xy = (q, r) => ({ x: q + r / 2, y: (r * Math.sqrt(3)) / 2 });
const scr = (X, Y) => b.ev(`(() => { const s=document.querySelector('svg.board'); const p=s.createSVGPoint(); p.x=${X}; p.y=${-Y}; const c=p.matrixTransform(s.getScreenCTM()); return {x:c.x,y:c.y,scale:s.getScreenCTM().a}; })()`);
const click = (text) => b.ev(`(() => { const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(text)} || x.getAttribute('aria-label')===${JSON.stringify(text)}); x.click(); return true; })()`).then(() => sleep(60));
const status = () => b.ev(`document.querySelector('.status').textContent`);
const drag = async (a, c) => { await b.mouse('mousePressed', a.x, a.y); for (let i = 1; i <= 12; i++) await b.mouse('mouseMoved', a.x + ((c.x - a.x) * i) / 12, a.y + ((c.y - a.y) * i) / 12); await b.mouse('mouseReleased', c.x, c.y); await sleep(60); };
const cut = async (from, to) => { const p = xy(...from), q = xy(...to); await drag(await scr(p.x, p.y), await scr(q.x, q.y)); };
const info = (id) => b.ev(`(() => { const g=[...document.querySelectorAll('.piece')].find(p=>p.querySelector('[aria-label="Dílek ${id}"]')); const m=/translate\\(([-\\d.e]+) ([-\\d.e]+)\\) rotate\\(([-\\d.e]+)\\)/.exec(g.getAttribute('transform')); return {x:+m[1], y:-m[2], angle:((-m[3])%360+360)%360, free:g.classList.contains('is-free')}; })()`);
// screen point inside piece id that is not covered by another piece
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

// first open: level 1 of 3, nothing completed; the parallelogram scenarios below run on level 2
const levelBar = () => b.ev(`document.querySelector('.level-title').textContent`);
const openLevel = (n) => b.ev(`document.querySelector('.puzzle-picker button[aria-label^="Úloha ${n}"]').click()`).then(() => sleep(60));
const chip = (n) => b.ev(`document.querySelector('.puzzle-picker button[aria-label^="Úloha ${n}"]')?.getAttribute('aria-label')`);
ok((await levelBar()) === 'Úloha 1 z 3' && (await b.ev(`document.querySelectorAll('.puzzle-picker button').length`)) === 3, 'level bar shows "Úloha 1 z 3" with 3 chips on first open');
ok(!(await b.ev(`document.body.textContent`)).includes('Další úloha'), 'no Next button before success');
await openLevel(2);
ok((await levelBar()) === 'Úloha 2 z 3' && (await b.ev(`document.querySelector('.puzzle-picker button[aria-pressed="true"]').textContent.trim()`)) === '2', 'chip 2 opens level 2 and is pressed');

// initial state
const labels = await b.ev(`[...document.querySelectorAll('.toolbar button')].map(x=>x.textContent.trim()).join('|')`);
ok(['Řezat', 'Přesunout', 'Otočit', 'Mřížka', 'Zpět', 'Nápověda', 'Zkontrolovat', 'Znovu'].every((l) => labels.includes(l)), 'all Czech controls visible: ' + labels);
ok(await b.ev(`!!document.querySelector('.board-target')`), 'target silhouette shown before cutting');
ok(/Krok 1 ze 2/.test(await b.ev(`document.querySelector('.game-step').textContent`)) && /sestav rovnostranný trojúhelník/.test(await b.ev(`document.querySelector('.game-goal').textContent`)) && (await b.ev(`document.querySelector('.target-label')?.textContent`)) === 'Cíl', 'goal, step 1 of 2 and the target caption are shown');
ok(/Obsah útvaru: 16 jednotkových trojúhelníků/.test(await b.ev('document.body.textContent')), 'area shown in unit triangles');
await click('Nápověda');
ok(await b.ev(`!!document.querySelector('.cut-hint') && !document.querySelector('.piece-body')`), 'hint before cut highlights a cut without applying it');

// reference cut, second cut blocked, hints progressive
await cut([2, 0], [0, 2]);
ok((await b.ev(`document.querySelectorAll('.piece-body').length`)) === 2, 'cut produced two pieces');
await click('Řezat');
ok(/Pro nový řez použij Znovu/.test(await status()) && (await b.ev(`document.querySelectorAll('.cut-hit').length`)) === 0, 'second cut blocked until Znovu');
await click('Nápověda'); const h1 = await b.ev(`document.querySelectorAll('.board-hint polygon').length`);
await click('Nápověda'); const h2 = await b.ev(`document.querySelectorAll('.board-hint polygon').length`);
ok(h1 === 12 && h2 === 16, `progressive hint: ${h1} then ${h2} highlighted cells`);

// solve reference cut by real drags/rotations
ok(await place('A', { k: 0, dq: -2, dr: 4 }), 'piece A placed on its solution pose by drag');
ok(await place('B', { k: 5, dq: -4, dr: 8 }), 'piece B rotated by button and placed by drag');
ok(/^Hotovo!/.test(await status()) && /Použité nápovědy: 3/.test(await status()), 'reference cut solved automatically, without Zkontrolovat: ' + (await status()));
ok(await b.ev(`!document.querySelector('.rotate-handle') && !!document.querySelector('.is-blinking') && /Hotovo/.test(document.querySelector('.game-step').textContent)`), 'solved: handle hidden, pieces blink, step says done');
await sleep(1400);
ok(await b.ev(`document.querySelectorAll('.piece-body').length === 1 && !document.querySelector('.is-blinking') && !document.querySelector('.target-label')`), 'after blinking the pieces merge into one figure');
await click('Zkontrolovat');
ok(/^Hotovo!/.test(await status()), 'Zkontrolovat keeps the success state');

// Next opens level 3 in cut mode; level 2 is marked completed, progress survives a reload
ok(await b.ev(`!!document.querySelector('.next-level')`), 'Next button shown after success');
await click('Další úloha');
ok((await levelBar()) === 'Úloha 3 z 3' && (await b.ev(`document.querySelectorAll('.cut-hit').length > 0 && !document.querySelector('.piece-body') && !document.querySelector('.next-level')`)), 'Next opens level 3 uncut, Next button gone');
ok((await chip(2)) === 'Úloha 2, splněno' && (await chip(3)) === 'Úloha 3', 'level 2 carries the completed label');
await b.ev('location.reload()'); await sleep(800);
ok((await levelBar()) === 'Úloha 3 z 3' && (await chip(2)) === 'Úloha 2, splněno', 'reload keeps current level and completed marks');
await b.ev(`localStorage.setItem('geometricka-laborator:game-progress:v2', '{broken')`); await b.ev('location.reload()'); await sleep(800);
ok((await levelBar()) === 'Úloha 1 z 3' && (await chip(2)) === 'Úloha 2', 'corrupt storage opens level 1 with nothing completed');
await openLevel(2);

// mirror cut: overlap first, then solve
await click('Znovu');
ok((await b.ev(`document.querySelectorAll('.cut-hit').length`)) > 0, 'Znovu returns to the uncut polygon');
await cut([4, 0], [2, 2]);
ok(await place('A', { k: 0, dq: -2, dr: 4 }), 'mirror: large piece placed');
ok(await place('B', { k: 1, dq: 0, dr: 0 }), 'mirror: small piece placed overlapping');
await click('Zkontrolovat');
ok(/překrývají/.test(await status()), 'overlap reported: ' + (await status()));
ok(await place('B', { k: 1, dq: 0, dr: 2 }), 'mirror: small piece moved to its place');
await click('Zkontrolovat');
ok(/^Hotovo!/.test(await status()), 'mirror cut solved');

// wrong but legal cut stays playable and is reported unsolvable
await click('Znovu');
await cut([1, 0], [1, 2]);
ok((await b.ev(`document.querySelectorAll('.piece-body').length`)) === 2, 'wrong legal cut applied as drawn');
const before = await info('B'); const g = await grabPoint('B'); const { scale } = await scr(0, 0);
await drag(g, { x: g.x + 2 * scale, y: g.y });
const after = await info('B');
ok(Math.abs(after.x - before.x - 2) < 1e-6, 'pieces of a wrong cut are draggable');
await click('Zkontrolovat');
ok(/nevede k cíli/.test(await status()), 'wrong cut reported unsolvable on check');

// last level: solved by its own cut, and then there is no Next
await openLevel(3);
ok(/Obsah útvaru: 54 /.test(await b.ev('document.body.textContent')), 'level 3 opens (54 unit triangles)');
await cut([-3, 0], [-1, 0]);
ok(await place('A', { k: 0, dq: -5, dr: 8 }) && (await place('B', { k: 4, dq: -2, dr: 4 })), 'level 3 pieces placed');
ok(/^Hotovo!/.test(await status()) && (await b.ev(`!document.querySelector('.next-level')`)), 'level 3 solved and has no Next button');
await openLevel(2);

// Zpět with no moves after a cut returns to cutting
await click('Znovu'); await cut([2, 0], [0, 2]); await click('Zpět');
ok((await b.ev(`document.querySelectorAll('.cut-hit').length`)) > 0, 'Zpět right after a cut returns to the cut step');
b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);

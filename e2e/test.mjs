import { launch, sleep } from './cdp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const b = await launch('http://localhost:4173/#/test', { port: 9343 });
await b.ev('localStorage.clear()'); await b.send('Page.reload'); await sleep(700);
const xy = (q, r) => ({ x: q + r / 2, y: (r * Math.sqrt(3)) / 2 });
const click = (t) => b.ev(`(() => { const x=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(t)}); if (!x) throw new Error('no button ' + ${JSON.stringify(t)}); x.click(); })()`).then(() => sleep(60));
const has = (sel) => b.ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const body = () => b.ev('document.querySelector("main").textContent');
const tapNode = async (q, r) => { const p = xy(q, r); const s = await b.ev(`(() => { const s=document.querySelector('svg.board'); s.scrollIntoView({block:'center'}); const p=s.createSVGPoint(); p.x=${p.x}; p.y=${-p.y}; const c=p.matrixTransform(s.getScreenCTM()); return {x:c.x,y:c.y}; })()`); await b.mouse('mousePressed', s.x, s.y); await b.mouse('mouseReleased', s.x, s.y); await sleep(50); };
const tapNumber = (n) => b.ev(`document.querySelector('[aria-label="Bod ${n}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`).then(() => sleep(40));

ok(/ne o IQ test ani vědecky ověřený nástroj/.test(await body()), 'intro states it is not an IQ or validated test');
await click('Začít test');
ok(!(await has('.board-grid')) && !(await has('.rotate-handle')) && !(await has('.piece-body')), 'task view has no grid, no draggable pieces, no rotation handle');
ok(!/Nápověda|Otočit|Přehrát řešení|Procvičit/.test(await b.ev('document.querySelector("main").innerHTML')), 'no hint, rotate, replay or practice controls before submission');
ok(await b.ev(`[...document.querySelectorAll('button')].find(x=>x.textContent==='Odevzdat odpověď').disabled`), 'submit disabled without two points');
const labelsClear = () => b.ev(`(() => { const r=[...document.querySelectorAll('.picker-point text')].map(t=>t.getBoundingClientRect()); const shape=document.querySelector('.picker-shape').getBoundingClientRect(); return r.length >= 8 && r.every((a,i)=>a.height >= 12 && r.every((c,j)=>i===j || a.right<=c.left || c.right<=a.left || a.bottom<=c.top || c.bottom<=a.top)); })()`);
for (const w of [820, 390]) {
  await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: w === 820 ? 1180 : 844, deviceScaleFactor: 1, mobile: w < 500 }); await sleep(150);
  ok(await labelsClear(), `${w} px: all point labels readable and not overlapping`);
}
await b.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(150);
await tapNumber(2); await tapNumber(7); await tapNumber(5);
ok(/Navržený řez: 2 – 5/.test(await body()) && (await b.ev(`document.querySelectorAll('.picker-cut').length`)) === 1, 'choosing 2,7 then 5 leaves only the cut 2–5');
await tapNumber(2); await tapNumber(5);
// real pointer taps on the correct pair of task 1
await tapNode(4, 0); await tapNode(2, 2);
ok(/Navržený řez: \d+ – \d+/.test(await body()), 'real pointer taps choose two points');
await sleep(1500);
await click('Odevzdat odpověď');
ok(/Úloha 2 z 3/.test(await body()) && /1 · odevzdáno/.test(await body()), 'submit locks task 1 and moves on without feedback');
ok(!/správně|špatně/.test(await body()), 'no correctness shown before the end');
// return to task 1: read-only
await b.ev(`[...document.querySelectorAll('.test-steps button')][0].click()`); await sleep(50);
const before = await body(); await tapNumber(1);
ok((await body()) === before && /Odpověď je uzamčena/.test(before) && !(await b.ev(`[...document.querySelectorAll('button')].some(x=>x.textContent==='Odevzdat odpověď')`)), 'locked answer is read-only');
await b.ev(`[...document.querySelectorAll('.test-steps button')][1].click()`); await sleep(50);
// task 2: a distractor (legal, non-solving cut 3–5); task 3: correct pair tapped in reverse order
await tapNumber(3); await tapNumber(5); await click('Odevzdat odpověď');
await tapNode(0, 4); await tapNode(0, 2); await click('Odevzdat odpověď');
ok(/Výsledky/.test(await body()) && /Správně: 2 z 3/.test(await body()), 'results: distractor wrong, reversed correct pair right, score 2 of 3: ' + /Správně: \d z 3/.exec(await body()));
const times = await b.ev(`[...document.querySelectorAll('.test-list button span:last-child')].map(x=>parseFloat(x.textContent.replace(',','.')))`);
ok(times.length === 3 && times[0] >= 1.4 && times[0] < 4, 'per-task times recorded: ' + JSON.stringify(times));
// replay
await click('Přehrát řešení'); await sleep(500);
const midFree = await b.ev(`[...document.querySelectorAll('.piece')].some(g=>g.classList.contains('is-free'))`);
await sleep(2600);
const endFree = await b.ev(`[...document.querySelectorAll('.piece')].some(g=>g.classList.contains('is-free'))`);
ok(midFree && !endFree, 'replay animates the verified solution and ends on lattice poses');
// practice after lock
await click('Procvičit');
const tf = () => b.ev(`[...document.querySelectorAll('.piece')].find(p=>p.querySelector('[aria-label="Dílek A"]')).getAttribute('transform')`);
const g = await b.ev(`(() => { const grp=[...document.querySelectorAll('.piece')].find(p=>p.querySelector('[aria-label="Dílek A"]')); for (const poly of grp.querySelectorAll('.piece-body polygon')) { const r=poly.getBoundingClientRect(); const x=r.x+r.width/2, y=r.y+r.height*0.62; if (document.elementFromPoint(x,y)?.closest('.piece')===grp) return {x,y}; } })()`);
const t0 = await tf();
await b.mouse('mousePressed', g.x, g.y); for (let i = 1; i <= 6; i++) await b.mouse('mouseMoved', g.x + i * 15, g.y - i * 10); await b.mouse('mouseReleased', g.x + 90, g.y - 60); await sleep(60);
ok(t0 !== (await tf()), 'practice after lock: piece A moved by a real drag (' + t0 + ' -> ' + (await tf()) + ')');
// storage
const stored = await b.ev(`JSON.parse(localStorage.getItem('geometricka-laborator:test-results:v1'))`);
ok(stored.length === 1 && stored[0].score === 2 && Object.keys(stored[0]).sort().join() === 'at,score,seconds,total', 'one anonymous result stored: ' + JSON.stringify(stored[0]));
// retake
await click('Znovu');
ok(/Začít test/.test(await body()) && /2 z 3/.test(await body()), 'retake returns to intro with local history');
await click('Začít test');
ok(/Vyber dva body/.test(await body()) && !/odevzdáno/.test(await body()), 'fresh test shows no previous answers');
await b.send('Page.reload'); await sleep(700); await click('Smazat uložené výsledky');
ok((await b.ev(`localStorage.getItem('geometricka-laborator:test-results:v1')`)) === null, 'stored results can be cleared');
b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);

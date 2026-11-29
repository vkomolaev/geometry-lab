import { launch, sleep } from './cdp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const b = await launch('http://localhost:4173/#/vyuka', { port: 9339 });
const xy = (q, r) => ({ x: q + r / 2, y: (r * Math.sqrt(3)) / 2 });
const vis = `[...document.querySelectorAll('.lesson-main > div')].find(d=>!d.hidden)`;
const click = (t) => b.ev(`(() => { const x=[...${vis}.querySelectorAll('button'), ...document.querySelectorAll('.lesson-tabs button')].find(x=>x.textContent.trim()===${JSON.stringify(t)} || x.getAttribute('aria-label')===${JSON.stringify(t)}); if (!x) throw new Error('no button ${t}'); x.click(); })()`).then(() => sleep(40));
const info = (id) => b.ev(`(() => { const g=[...${vis}.querySelectorAll('.piece')].find(p=>p.querySelector('[aria-label="Dílek ${id}"]')); const m=/translate\\(([-\\d.e]+) ([-\\d.e]+)\\) rotate\\(([-\\d.e]+)\\)/.exec(g.getAttribute('transform')); return {x:+m[1], y:-m[2], angle:((-m[3])%360+360)%360, free:g.classList.contains('is-free')}; })()`);
const text = (sel) => b.ev(`${vis}.querySelector('${sel}')?.textContent ?? ''`);
const scr = (X, Y) => b.ev(`(() => { const s=${vis}.querySelector('svg.board'); const p=s.createSVGPoint(); p.x=${X}; p.y=${-Y}; const c=p.matrixTransform(s.getScreenCTM()); return {x:c.x,y:c.y,scale:s.getScreenCTM().a}; })()`);
const grabPoint = (id) => b.ev(`(() => { const g=[...${vis}.querySelectorAll('.piece')].find(p=>p.querySelector('[aria-label="Dílek ${id}"]')); for (const poly of g.querySelectorAll('.piece-body polygon')) { const r=poly.getBoundingClientRect(); const x=r.x+r.width/2, y=r.y+r.height*0.62; if (document.elementFromPoint(x,y)?.closest('.piece')===g) return {x,y}; } return null; })()`);
const settle = async () => { for (let i = 0; i < 60; i++) { if (!(await b.ev(`[...document.querySelectorAll('button')].some(x=>x.textContent==='Od začátku' && x.disabled)`))) return; await sleep(50); } };
const drag = async (a, c) => { await b.mouse('mousePressed', a.x, a.y); for (let i = 1; i <= 10; i++) await b.mouse('mouseMoved', a.x + ((c.x - a.x) * i) / 10, a.y + ((c.y - a.y) * i) / 10); await b.mouse('mouseReleased', c.x, c.y); await sleep(60); };
async function place(id, pose) {
  const g = await grabPoint(id); await b.mouse('mousePressed', g.x, g.y); await b.mouse('mouseReleased', g.x, g.y); await sleep(40);
  let cur = await info(id); const steps = ((pose.k - Math.round(cur.angle / 60)) % 6 + 6) % 6;
  for (let i = 0; i < steps; i++) await click('Otočit vlevo o 60°');
  cur = await info(id); const t = xy(pose.dq, pose.dr); const g2 = await grabPoint(id); const { scale } = await scr(0, 0);
  await drag(g2, { x: g2.x + (t.x - cur.x) * scale, y: g2.y - (t.y - cur.y) * scale });
}

ok(/přehrávaná ukázka/.test(await text('.lesson-note')), 'demo is labelled as an animation');
ok(/Krok 1 z 5/.test(await text('.lesson-step-index')), 'starts at step 1 of 5');
const whole = () => b.ev(`${vis}.querySelectorAll('.piece-body').length === 1 && !${vis}.querySelector('.cut-line')`);
ok(await whole(), 'step 1 shows the whole figure without the cut');
const s1 = await info('W');
await click('Další'); await settle();
ok(/Krok 2 z 5/.test(await text('.lesson-step-index')) && (await b.ev(`!!${vis}.querySelector('.cut-line')`)), 'Další shows step 2 with the cut');
await click('Zpět'); await settle();
const back = await info('W');
ok(/Krok 1 z 5/.test(await text('.lesson-step-index')) && back.x === s1.x && back.y === s1.y && back.angle === s1.angle, 'Zpět returns to step 1 with a consistent figure');
ok(await whole(), 'Zpět restores the uncut figure');
for (let i = 0; i < 4; i++) { await click('Další'); await settle(); }
const fin = await info('A');
ok(Math.abs(fin.angle - 180) < 1e-9 && Math.abs(fin.x - 4) < 1e-9 && Math.abs(fin.y) < 1e-9 && !fin.free, 'last step shows the half-turned piece in place');
ok(/4 \+ 12 = 16 jednotkových trojúhelníků/.test(await text('.lesson-count')), 'counts 4 + 12 = 16 with grid on');
// animation runs (free mid-way) and ends on the last step
await click('Od začátku'); await click('Přehrát celou ukázku'); await sleep(450);
ok((await info('A')).free, 'mid-animation the piece is between lattice poses');
ok(await b.ev(`![...${vis}.querySelectorAll('button')].some(x=>x.textContent==='Přeskočit animaci')`), 'no skip button while playing, the toolbar keeps its layout');
for (let i = 0; i < 40 && !/Krok 5 z 5/.test(await text('.lesson-step-index')); i++) await sleep(250);
const sk = await info('A');
ok(/Krok 5 z 5/.test(await text('.lesson-step-index')) && Math.abs(sk.angle - 180) < 1e-9, 'animation ends on the final arrangement');
// reduced motion
await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await click('Od začátku'); await click('Přehrát celou ukázku'); await sleep(30);
const rm = await info('A');
ok(Math.abs(rm.angle - 180) < 1e-9 && /Krok 5 z 5/.test(await text('.lesson-step-index')), 'reduced motion shows the final state at once');
await b.send('Emulation.setEmulatedMedia', { features: [] });

// practice: genuine manipulation
await click('Vyzkoušej sám');
ok(/přetáhni/.test(await text('.lesson-note')), 'practice mode explained');
await place('A', { k: 0, dq: 1, dr: 0 });
ok(/překrývají/.test(await text('.lesson-live')) && /Pokrytá plocha: (\d+)/.exec(await text('.lesson-live'))[1] < 16, 'overlap: covered area below 16 with Czech note: ' + (await text('.lesson-count')));
await place('A', { k: 3, dq: 4, dr: 0 });
ok(/rovnostranný trojúhelník/.test(await text('.lesson-live')), 'manual reassembly recognised: ' + (await text('.lesson-live')));
// switching tabs keeps the manual arrangement
await click('Ukázka (animace)'); await click('Vyzkoušej sám');
ok(/rovnostranný trojúhelník/.test(await text('.lesson-live')), 'manual arrangement survives switching tabs');
await click('Znovu'); const st = await info('A');
ok(st.x === -1 && st.y === 0 && st.angle === 0, 'Znovu returns pieces to the cut-apart start');
b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);

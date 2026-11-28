import { launch, sleep } from './cdp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const b = await launch('http://localhost:4173/#/hra', { level: 'c2', port: 9334 });
const scr = (q, r) => { const X = q + r / 2, Y = (r * Math.sqrt(3)) / 2; return b.ev(`(() => { const s=document.querySelector('svg.board'); const p=s.createSVGPoint(); p.x=${X}; p.y=${-Y}; const c=p.matrixTransform(s.getScreenCTM()); return {x:c.x,y:c.y}; })()`); };
const drag = async (from, to, release = true) => { const a = await scr(...from), c = await scr(...to); await b.mouse('mousePressed', a.x, a.y); for (let i = 1; i <= 10; i++) await b.mouse('mouseMoved', a.x + ((c.x - a.x) * i) / 10, a.y + ((c.y - a.y) * i) / 10); if (release) await b.mouse('mouseReleased', c.x, c.y); await sleep(60); };
const msg = () => b.ev(`document.querySelector('.cut-message')?.textContent`);

// illegal: along the outline
await drag([0, 0], [2, 0]);
ok((await b.ev(`document.querySelectorAll('.piece-body').length`)) === 0, 'outline cut applies nothing');
ok(/Řez nebyl použit.*Hrana na obvodu/.test(await msg()), 'rejected with Czech reason: ' + (await msg()));
// illegal preview while dragging
await drag([0, 0], [2, 0], false);
ok(await b.ev(`!!document.querySelector('.cut-line.is-invalid')`), 'live preview marked invalid while dragging');
ok(/Hrana na obvodu/.test(await msg()), 'live reason shown: ' + (await msg()));
await b.mouse('mouseReleased', 0, 0); await sleep(50);
// not a lattice direction
await drag([0, 0], [4, 1]);
ok(/mřížky/.test(await msg()), 'non-lattice direction rejected: ' + (await msg()));
// legal cut (2,0)->(0,2): preview valid, then apply
await drag([2, 0], [0, 2], false);
ok(await b.ev(`!!document.querySelector('.cut-line.is-valid')`) && /v pořádku/.test(await msg()), 'valid preview shown');
const a = await scr(0, 2); await b.mouse('mouseReleased', a.x, a.y); await sleep(100);
const sizes = await b.ev(`[...document.querySelectorAll('.piece')].map(g => g.querySelectorAll('polygon').length).sort((x,y)=>x-y)`);
ok(JSON.stringify(sizes) === '[4,12]', 'legal cut produced exactly two independent pieces of 4 and 12 cells: ' + JSON.stringify(sizes));
b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);

import { launch, sleep } from './cdp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const b = await launch('http://localhost:4173/#/hra', { level: 'c2', port: 9345 });
const enter = async () => { await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await sleep(60); };
// find the focusable point whose circle sits at lattice node (q,r)
const focusNode = (q, r) => b.ev(`(() => { const X=${q}+${r}/2, Y=-(${r}*Math.sqrt(3)/2); const g=[...document.querySelectorAll('.cut-point')].find(g=>{const c=g.querySelector('.cut-hit'); return Math.abs(+c.getAttribute('cx')-X)<1e-6 && Math.abs(+c.getAttribute('cy')-Y)<1e-6}); g.focus(); return g.getAttribute('aria-label'); })()`);
await focusNode(0, 0); await enter(); await focusNode(2, 0); await enter();
ok(/Hrana na obvodu/.test(await b.ev(`document.querySelector('.cut-message').textContent`)), 'keyboard: outline cut rejected with Czech reason');
const l1 = await focusNode(2, 0); await enter();
ok(/Začátek řezu vybrán/.test(await b.ev(`document.querySelector('.cut-message').textContent`)), 'keyboard: first point chosen (' + l1 + ')');
await focusNode(0, 2); await enter();
ok((await b.ev(`document.querySelectorAll('.piece-body').length`)) === 2, 'keyboard: legal cut applied, two pieces');
b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);

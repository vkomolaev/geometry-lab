import { launch, sleep } from './cdp.mjs';
const b = await launch('http://localhost:4173/#/hra', { level: 'c2', port: 9347, width: 1280, height: 800 });
for (const r of ['vyuka', 'test']) { await b.ev(`location.hash='#/${r}'`); await sleep(400); }
await b.ev(`[...document.querySelectorAll('button')].find(x=>x.textContent==='Začít test').click()`); await sleep(300);
const urls = await b.ev(`performance.getEntriesByType('resource').map(e=>e.name)`);
const external = urls.filter((u) => !u.startsWith('http://localhost:4173/'));
console.log(external.length ? 'FAIL external requests ' + JSON.stringify(external) : `PASS no external requests (${urls.length} local)`);
b.close();
process.exit(external.length ? 1 : 0);

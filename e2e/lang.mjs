// Language switch: Czech by default, English on demand, remembered across reloads.
import { launch, sleep } from './cdp.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const b = await launch('http://localhost:4173/#/hra', { level: 'c2', width: 1100, height: 900, port: 9350 });
await b.ev('localStorage.clear()'); await b.send('Page.reload'); await sleep(800);
const pick = (l) => b.ev(`document.querySelector('.lang-switch button[lang="${l}"]').click()`).then(() => sleep(150));
const h1 = () => b.ev(`document.querySelector('h1').textContent`);
const czech = /[áčďéěíňóřšťúůýž]/i;
const visible = () => b.ev(`(() => { const out=[]; const w=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ const s=n.textContent.trim(); if(s && n.parentElement.getClientRects().length) out.push(s);} document.querySelectorAll('[aria-label]').forEach(e=>out.push(e.getAttribute('aria-label'))); return out; })()`);
const clickText = (s) => b.ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(s)})?.click()`).then(() => sleep(150));

ok((await b.ev('document.documentElement.lang')) === 'cs' && (await h1()) === 'Geometrická hra', 'Czech by default');
ok((await b.ev(`document.querySelector('.lang-switch button[aria-pressed="true"]').lang`)) === 'cs', 'CS is the pressed option');
const size = await b.ev(`Math.min(...[...document.querySelectorAll('.lang-switch button')].map(x=>Math.min(x.getBoundingClientRect().width, x.getBoundingClientRect().height)))`);
ok(size >= 44, `language buttons at least 44 px (${size})`);

await pick('en');
ok((await b.ev('document.documentElement.lang')) === 'en' && (await h1()) === 'Geometry game' && (await b.ev('document.title')) === 'Geometry Lab', 'EN switches heading, html lang and title');
// Czech diacritics may remain only in the cited Czech titles in the footer
const leftover = async () => (await visible()).filter((s) => czech.test(s) && !/Slezáková|Palacký/.test(s));
let bad = await leftover();
await clickText('Hint'); bad = bad.concat(await leftover());
await b.send('Page.navigate', { url: 'http://localhost:4173/?l1#/vyuka' }); await sleep(600);
bad = bad.concat(await leftover());
for (let i = 0; i < 4; i++) { await clickText('Next'); await sleep(1100); bad = bad.concat(await leftover()); }
await clickText('Try it yourself'); bad = bad.concat(await leftover());
await b.send('Page.navigate', { url: 'http://localhost:4173/?l2#/test' }); await sleep(600);
bad = bad.concat(await leftover()); await clickText('Start the test'); bad = bad.concat(await leftover());
ok(bad.length === 0, `no Czech text left in English mode ${JSON.stringify([...new Set(bad)])}`);
ok((await b.ev('document.documentElement.lang')) === 'en', 'English is remembered after navigation and reload');

await pick('cs');
ok((await h1()) === 'Test geometrické představivosti' && (await b.ev('document.documentElement.lang')) === 'cs', 'CS switches back');
b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);

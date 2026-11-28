import { launch, sleep } from './cdp.mjs';
const b = await launch('http://localhost:4173/#/hra', { level: 'c2', port: 9346 });
const EN = /\b(the|and|of|to|is|are|button|grid|undo|reset|hint|check|piece|pieces|cut|move|rotate|results?|score|step|next|back|play|skip|error|loading|submit|start|board|target|correct|wrong|time|seconds?|cancel|close|menu|select|selected|done|success|try|again)\b/i;
const grab = () => b.ev(`(() => { const out=[]; const w=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ const t=n.textContent.trim(); if(t && n.parentElement.closest(':not(script):not(style)') && n.parentElement.getClientRects().length) out.push(t);} document.querySelectorAll('[aria-label],[title]').forEach(e=>{ if(e.getAttribute('aria-label')) out.push(e.getAttribute('aria-label')); if(e.title) out.push(e.title); }); return out; })()`);
const all = new Set();
const add = async () => (await grab()).forEach((t) => all.add(t));
const clickText = (t) => b.ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(t)})?.click()`).then(() => sleep(120));
await add(); await clickText('Nápověda'); await add(); await clickText('Zkontrolovat'); await add(); await clickText('Šestiúhelník'); await add();
await b.send('Page.navigate', { url: 'http://localhost:4173/?a#/vyuka' }); await sleep(500); await add();
for (let i = 0; i < 4; i++) { await clickText('Další'); await sleep(1100); await add(); }
await clickText('Vyzkoušej sám'); await add();
await b.send('Page.navigate', { url: 'http://localhost:4173/?b#/test' }); await sleep(500); await add(); await clickText('Začít test'); await add();
for (let i = 0; i < 3; i++) { await b.ev(`document.querySelector('[aria-label="Bod 1"]').dispatchEvent(new MouseEvent('click',{bubbles:true})); document.querySelector('[aria-label="Bod 2"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await sleep(50); await add(); await clickText('Odevzdat odpověď'); }
await add(); await clickText('Přehrát řešení'); await sleep(2500); await add(); await clickText('Procvičit'); await add();
const lang = await b.ev('document.documentElement.lang'), title = await b.ev('document.title');
const flagged = [...all].filter((t) => EN.test(t) && !/^\d/.test(t));
console.log('lang', lang, '| title', title, '| strings', all.size);
console.log('FLAGGED', JSON.stringify(flagged));
console.log('SAMPLE', JSON.stringify([...all].filter((t) => /^[\x20-\x7E]+$/.test(t) && /[a-z]{3,}/i.test(t))));
b.close();
process.exit(flagged.length ? 1 : 0);

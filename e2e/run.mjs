// Runs the browser suites against `vite preview`. Needs `npm run build` first and a local Chrome.
import { spawn, spawnSync } from 'node:child_process';
const suites = ['cut', 'game', 'board', 'lesson', 'test', 'keycut', 'a11y', 'copy', 'offline', 'input', 'lang', 'assembly'];
const preview = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2000));
let failed = 0;
for (const s of suites) {
  const r = spawnSync('node', [`e2e/${s}.mjs`], { encoding: 'utf8' });
  const last = r.stdout.trim().split('\n').pop();
  console.log(`${r.status === 0 ? 'ok  ' : 'FAIL'} ${s}: ${last}`);
  if (r.status !== 0) { failed++; console.log(r.stdout + r.stderr); }
}
preview.kill();
process.exit(failed ? 1 : 0);

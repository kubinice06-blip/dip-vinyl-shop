// 檢查每一頁寫在 HTML 裡面的程式語法對不對。壞一個字，整頁就打不開（2027-01-02 對戰頁被一句註解吃掉半行，推上預覽站才發現）。
//   用法：node scripts/check-page-scripts.mjs [資料夾]     不寫就是 repo 根目錄；有錯 exit 1。scripts/pages-build.sh 組完 dist 會跑，有錯就不部署
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const root = path.resolve(process.argv[2] || '.'), SKIP = new Set(['node_modules', 'dist', '.git', 'batch-progress', 'dev']), pages = [];
const walk = (d, k) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (k < 3 && !SKIP.has(e.name)) walk(p, k + 1); } else if (e.name.endsWith('.html')) pages.push(p); } };
walk(root, 0);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'page-js-')), files = [], seen = new Map();
for (const p of pages) {
  const s = fs.readFileSync(p, 'utf8');
  for (const m of s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const type = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(m[1]) || [])[1] || '', mod = type === 'module'; if (/\bsrc\s*=/i.test(m[1]) || !m[2].trim() || (type && !mod && !/javascript/i.test(type))) continue;
    const key = (mod ? 'm' : 'c') + m[2], line = s.slice(0, m.index).split('\n').length; if (seen.has(key)) continue;      // dist 有好幾頁是同一份首頁，查一次就好
    const f = path.join(tmp, files.length + (mod ? '.mjs' : '.cjs')); seen.set(key, f); fs.writeFileSync(f, '\n'.repeat(line - 1) + m[2]); files.push([f, path.relative(root, p)]);
  }
}
const bad = files.flatMap(([f, p]) => { const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' }); return r.status ? [r.stderr.split('\n').filter(x => x.trim()).slice(0, 4).join('\n').replaceAll(f, p)] : []; });
fs.rmSync(tmp, { recursive: true, force: true });
if (bad.length) { console.error('✘ 頁面裡的程式語法有錯：\n' + bad.join('\n\n')); process.exit(1); }
console.log(`✓ ${pages.length} 頁、${files.length} 段寫在頁面裡的程式，語法都對`);

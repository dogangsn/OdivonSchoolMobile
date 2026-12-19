#!/usr/bin/env node
/**
 * Web uygulamasındaki (OdivonSchool) çerçeveden bağımsız TypeScript mantığını
 * src/shared/ altına kopyalar. Angular, tarayıcı veya servis bağımlılığı olan
 * dosyalar SKIP listesinde. Kaynak: ../OdivonSchool (veya ODIVON_WEB_DIR).
 *
 *   node scripts/sync-shared.js            # kopyala
 *   node scripts/sync-shared.js --check    # fark varsa hata ver (CI)
 *
 * src/shared/ elle düzenlenmez: değişiklik web reposunda yapılır, sonra senkronlanır.
 */
const fs = require('fs');
const path = require('path');

const WEB = path.resolve(process.env.ODIVON_WEB_DIR || path.join(__dirname, '..', '..', 'OdivonSchool'));
const OUT = path.join(__dirname, '..', 'src', 'shared');
const DIRS = ['core', 'core/exams', 'models', 'games'];
// Angular / DOM / servis bağımlı dosyalar (mobilde karşılığı ayrıca yazılır).
const SKIP = new Set(require('./shared-skip.json'));
const check = process.argv.includes('--check');

const header = (rel) =>
  `// OTOMATIK KOPYA: OdivonSchool/src/app/${rel}\n// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.\n`;

if (!check) fs.rmSync(OUT, { recursive: true, force: true });
let diffs = 0;
let count = 0;
for (const dir of DIRS) {
  const src = path.join(WEB, 'src', 'app', dir);
  if (!fs.existsSync(src)) throw new Error(`Kaynak bulunamadı: ${src}`);
  for (const name of fs.readdirSync(src)) {
    const rel = `${dir}/${name}`;
    if (!name.endsWith('.ts') || SKIP.has(rel)) continue;
    const full = path.join(src, name);
    if (!fs.statSync(full).isFile()) continue;
    let body = header(rel) + fs.readFileSync(full, 'utf8');
    // Angular sinyalleri yerine src/lib/signals.ts (aynı API).
    const depth = rel.split('/').length; // core/x.ts -> 2, core/exams/x.ts -> 3
    body = body.replace(/from '@angular\/core'/g, `from '${'../'.repeat(depth)}lib/signals'`);
    const dest = path.join(OUT, dir, name);
    count++;
    if (check) {
      if (!fs.existsSync(dest) || fs.readFileSync(dest, 'utf8') !== body) {
        console.error(`Farklı: ${rel}`);
        diffs++;
      }
      continue;
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, body);
  }
}
if (check && diffs) process.exit(1);
console.log(`${check ? 'Kontrol edildi' : 'Kopyalandı'}: ${count} dosya (${WEB})`);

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
const DIRS = ['core', 'core/exams', 'core/nav', 'models', 'models/teneffus', 'games', 'tools'];
// Tek tek alınan, saf veri dosyaları (ör. araç kataloğu).
const FILES = [
  'features/tools/tool-catalog.ts',
  // 3B canlandırma sahneleri: saf three.js; tarayıcıya bağlı Stage yerine mobilde expo-gl Stage'i kullanılır.
  'features/animations3d/scenes.ts',
  'features/animations3d/scenes-extra.ts',
  'features/animations3d/scenes-more.ts',
  'features/animations3d/scenes-studio.ts',
  // 3B Macera ve Kahramanla Ders dünyaları: three.js; GameStage ve 2B tuval mobil karşılıklarına bağlanır (adaptWorld).
  'features/games/adventure3d/heroes3d.ts',
  'features/games/adventure3d/worlds3d.ts',
  'features/games/adventure3d/island-map3d.ts',
  'features/games/adventure3d/hero-home3d.ts',
  'features/hero-lesson/lesson-fx.ts',
  'features/hero-lesson/lesson-world3d.ts',
];
// Kopyalanan dosyalarda değiştirilen importlar (web yolu -> mobil karşılığı).
const REWRITES = [[/from '\.\/stage'/g, "from '@/features/anim3d/stage'"]];
// Angular bileşeni olan ama tipi kullanılan dosyaların yerine yazılan küçük karşılıklar.
const STUBS = {
  'core/nav/nav-icons.ts':
    "// Web'de Angular ikon bileşeni; mobilde yalnızca ad tipi gerekir (ikonlar src/ui/nav-icon.tsx).\nexport type NavIconName = string;\n",
};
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
/**
 * 3B dünya dosyaları: tarayıcıya bağlı GameStage sınıfı (worlds3d.ts) mobil
 * src/features/adv3d/game-stage.ts ile, DOM tuvali ve CanvasTexture da
 * src/features/adv3d/canvas2d ile değiştirilir. Kalıp bulunamazsa durur.
 */
function adaptWorld(rel, text) {
  if (!/^features\/(games\/adventure3d|hero-lesson)\//.test(rel)) return text;
  const imports = [];
  if (rel.endsWith('/worlds3d.ts')) {
    const start = text.indexOf('export class GameStage {');
    const end = text.indexOf('\n}\n', start);
    if (start < 0 || end < 0) throw new Error(`${rel}: GameStage sınıfı bulunamadı`);
    text = text.slice(0, start) + 'export { GameStage };' + text.slice(end + 2);
    imports.push("import { GameStage } from '@/features/adv3d/game-stage';");
  }
  if (text.includes("document.createElement('canvas')") || text.includes('THREE.CanvasTexture')) {
    text = text
      .replace(/document\.createElement\('canvas'\)/g, 'createCanvas()')
      .replace(/new THREE\.CanvasTexture\(/g, 'canvasTexture(')
      .replace(/THREE\.CanvasTexture\b/g, 'THREE.Texture');
    imports.push("import { canvasTexture, createCanvas } from '@/features/adv3d/canvas2d';");
  }
  if (/document\.|window\.|ResizeObserver/.test(text)) throw new Error(`${rel}: tarayıcı API'si kaldı`);
  if (!imports.length) return text;
  const at = text.indexOf("import * as THREE from 'three';\n");
  if (at < 0) throw new Error(`${rel}: three içe aktarımı bulunamadı`);
  const cut = at + "import * as THREE from 'three';\n".length;
  return text.slice(0, cut) + imports.join('\n') + '\n' + text.slice(cut);
}

function copyOne(rel, text) {
  let body = header(rel) + adaptWorld(rel, text);
  for (const [re, to] of REWRITES) body = body.replace(re, to);
  const dest = path.join(OUT, rel);
  count++;
  if (check) {
    if (!fs.existsSync(dest) || fs.readFileSync(dest, 'utf8') !== body) {
      console.error(`Farklı: ${rel}`);
      diffs++;
    }
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, body);
}
for (const rel of FILES) copyOne(rel, fs.readFileSync(path.join(WEB, 'src', 'app', rel), 'utf8'));
for (const [rel, text] of Object.entries(STUBS)) copyOne(rel, text);

if (check && diffs) process.exit(1);
console.log(`${check ? 'Kontrol edildi' : 'Kopyalandı'}: ${count} dosya (${WEB})`);

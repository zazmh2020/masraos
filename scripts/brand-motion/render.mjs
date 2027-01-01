// تصدير فيلم الهوية: node --no-warnings scripts/brand-motion/render.mjs <مجلد الإخراج> <مسار playwright> <مجلد اللقطات> [wide|story] [check]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { LOCKUP_GEOMETRY } from '../../src/lib/brand-lockup-geometry.ts';
import { BRAND_COLORS } from '../../src/lib/brand-colors.ts';
const [out, pw, shots, only = 'wide', mode] = process.argv.slice(2);
const { chromium } = createRequire(import.meta.url)(pw ?? 'playwright');
const FPS = 30, WORKERS = 4;
const b64 = (f, type) => `data:${type};base64,${readFileSync(f).toString('base64')}`;
const faces = [[400, 'Regular'], [500, 'Medium'], [700, 'Bold']].map(([w, n]) => `@font-face{font-family:Q;font-weight:${w};src:url(${b64(`public/fonts/itfQomraArabic-${n}.woff2`, 'font/woff2')})}`).join('');
const images = Object.fromEntries([['student', 'ph-student'], ['login', 'ph-login'], ['teacher', 'ph-teacher'], ['dashboard', 'dashboard-ar']].map(([k, f]) => [k, b64(`${shots}/${f}.png`, 'image/png')]));
const html = readFileSync(new URL('./film.html', import.meta.url), 'utf8').replace('FONTFACES', () => faces)
  .replace('GEOMETRY', () => JSON.stringify(LOCKUP_GEOMETRY)).replace('COLORS', () => JSON.stringify(BRAND_COLORS)).replace('IMAGES', () => JSON.stringify(images));
const [width, height] = only === 'wide' ? [1920, 1080] : [1080, 1920];
const b = await chromium.launch({ channel: 'msedge', headless: true });
const open = async () => { const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.setContent(html, { waitUntil: 'load' }); await p.evaluate(() => Promise.all([400, 500, 700].map((w) => document.fonts.load(`${w} 40px Q`, 'الطلاب Qomra')))); return p; };
const dir = `${out}/f-${only}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const probe = await open(); const dur = await probe.evaluate(() => window.DUR); await probe.close();
const times = mode === 'check' ? Array.from({ length: 48 }, (_, i) => 0.5 + i * (dur - 0.7) / 47) : Array.from({ length: Math.round(dur * FPS) }, (_, i) => i / FPS);
let n = 0;
await Promise.all(Array.from({ length: WORKERS }, async () => {
  const p = await open();
  while (n < times.length) { const i = n++; await p.evaluate((t) => window.draw(t), times[i]); await p.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 95 }); }
}));
await b.close();
if (readdirSync(dir).length !== times.length) throw new Error('إطارات ناقصة');
if (mode === 'check') execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', `${dir}/%04d.jpg`, '-vf', only === 'wide' ? 'scale=310:-1,tile=6x8:padding=4:color=gray' : 'scale=150:-1,tile=12x4:padding=4:color=gray', '-frames:v', '1', `${out}/check-${only}.png`]);
else execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%04d.jpg`, '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}/masra-brand-film-${only}.mp4`]);
rmSync(dir, { recursive: true });

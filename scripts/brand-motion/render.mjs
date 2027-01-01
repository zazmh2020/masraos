// تصدير فيلم الهوية: node scripts/brand-motion/render.mjs <مجلد الإخراج> <مسار playwright>
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { LOCKUP_GEOMETRY } from '../../src/lib/brand-lockup-geometry.ts';
const [out, pw] = process.argv.slice(2);
const { chromium } = createRequire(import.meta.url)(pw ?? 'playwright');
const FPS = 30, WORKERS = 3, FONT = readFileSync('public/fonts/' + process.env.QOMRA_BOLD);
const html = readFileSync(new URL('./film.html', import.meta.url), 'utf8')
  .replace('/fonts/FONTFILE', () => 'data:font/woff2;base64,' + FONT.toString('base64'))
  .replace('GEOMETRY', () => JSON.stringify(LOCKUP_GEOMETRY));
const b = await chromium.launch({ channel: 'msedge', headless: true });
for (const [name, width, height] of [['wide', 1920, 1080], ['story', 1080, 1920]]) {
  const dir = `${out}/f-${name}`; mkdirSync(dir, { recursive: true });
  let n = 0, total = 1;
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    const p = await b.newPage({ viewport: { width, height } });
    await p.setContent(html); await p.evaluate(() => document.fonts.ready.then(() => document.fonts.load('700 40px Q', 'الطلاب')));
    total = Math.round(FPS * await p.evaluate(() => window.DUR));
    while (n < total) { const i = n++; await p.evaluate((t) => window.draw(t), i / FPS); await p.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 96 }); }
    await p.close();
  }));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%04d.jpg`, '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}/masra-identity-${name}.mp4`]);
  const at = [0.9, 2.1, 2.75, 3.6, 5.5, 7.1, 8.2, 10.2].map((t) => `eq(n,${Math.round(t * FPS)})`).join('+');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${out}/masra-identity-${name}.mp4`, '-vf', `select='${at}',scale=${name === 'wide' ? 640 : 300}:-1,tile=4x2:padding=6:color=gray`, '-frames:v', '1', `${out}/check-${name}.png`]);
  rmSync(dir, { recursive: true });
}
await b.close();

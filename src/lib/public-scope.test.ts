import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/* حارس نطاق الموقع العام (قرار المالك 17 أكتوبر 2026):
   لا «قريبًا/Coming soon/قيد التطوير» ولا قطاعات غير منشورة على صفحات التسويق. */
const PUBLIC_PAGES = ['page.tsx', 'about', 'about-masra', 'audiences', 'features', 'pricing', 'contact', 'privacy', 'terms'];
const PUBLIC_COMPONENTS = ['src/components/v2', 'src/components/landing'];
const BANNED = [/قريب[ًا]ا?|قريباً/, /coming\s*soon/i, /قيد التطوير/, /under\s*development/i, /future solutions/i, /COMING_SOON|'FUTURE'/, /\bbadge\.soon\b|\bpg\.soon\b/];

function collect(p: string, out: string[] = []): string[] {
  if (statSync(p).isDirectory()) { for (const n of readdirSync(p)) collect(join(p, n), out); }
  else if (/\.(tsx|ts)$/.test(p) && !p.endsWith('.test.ts')) out.push(p);
  return out;
}

const files = [...PUBLIC_PAGES.flatMap((p) => collect(join('src/app', p))), ...PUBLIC_COMPONENTS.flatMap((p) => collect(p))];

describe('public marketing scope', () => {
  it('scans the public pages and shared marketing components', () => {
    expect(files.length).toBeGreaterThan(15);
  });

  it('shows no coming-soon labels for unlaunched products or sectors', () => {
    const hits = files.flatMap((f) => {
      const src = readFileSync(f, 'utf8');
      return BANNED.filter((re) => re.test(src)).map((re) => `${f} ~ ${re}`);
    });
    expect(hits).toEqual([]);
  });

  it('lists sectors publicly only through liveSectors()', () => {
    const offenders = files.filter((f) => /\bSECTORS\b/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});

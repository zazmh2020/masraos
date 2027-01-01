import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BRAND_COLORS } from './brand-colors';

/** الملفات الوحيدة المسموح لها بقيم لونية مباشرة. */
const ALLOWED = ['src/styles/colors.css', 'src/lib/brand-colors.ts'];
const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
  const path = `${dir}/${name}`;
  if (statSync(path).isDirectory()) return name === 'generated' ? [] : walk(path);
  return /\.(css|tsx?)$/.test(name) && !/\.test\./.test(name) ? [path] : [];
});
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
const HEX = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(\s*[\d.]/gi;
const NAMED = /:[^;{}]*?(?<![\w-])(?:white|black|red|green|blue|gray|grey|orange|yellow|purple|pink|gold)(?![\w-])/gi;
/** شفافية كاملة لخلفية QR: ليست لونًا. */
const NEUTRAL = new Set(['#00000000']);

describe('color guard: one source of truth', () => {
  const files = walk('src').filter((f) => !ALLOWED.includes(f));
  it('has no literal colors outside the central color files', () => {
    const found = files.flatMap((file) => {
      const text = strip(readFileSync(file, 'utf8')).replace(/url\([^)]*\)/g, '').replace(/&#\w+;/g, '');
      const hits = [...text.matchAll(HEX)].map((m) => m[0]).filter((h) => !NEUTRAL.has(h));
      if (file.endsWith('.css')) hits.push(...[...text.matchAll(NAMED)].map((m) => m[0].trim()));
      return hits.map((h) => `${file} → ${h}`);
    });
    expect(found).toEqual([]);
  });
  it('keeps the TypeScript constants identical to colors.css', () => {
    const css = readFileSync('src/styles/colors.css', 'utf8').toUpperCase();
    for (const hex of Object.values(BRAND_COLORS)) expect(css).toContain(`: ${hex.toUpperCase()};`);
  });
  it('uses only variables that are defined somewhere', () => {
    const all = walk('src').map((f) => readFileSync(f, 'utf8')).join('\n');
    const defined = new Set([...all.matchAll(/(--[\w-]+)['"]?(?: as string)?\]?\s*:/g)].map((m) => m[1]));
    const missing = new Set(walk('src').filter((f) => f.endsWith('.css')).flatMap((f) =>
      [...strip(readFileSync(f, 'utf8')).matchAll(/var\((--[\w-]+)\s*\)/g)].map((m) => m[1]).filter((v) => !defined.has(v))));
    expect([...missing]).toEqual([]);
  });
});

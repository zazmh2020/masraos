import { describe, expect, it } from 'vitest';
import { hasTrend, isTextMetric, MIN_TREND_POINTS, percentOrNone } from './metric-value';

describe('isTextMetric', () => {
  it('treats wording without digits as text', () => {
    expect(isTextMetric('Not recorded yet')).toBe(true);
    expect(isTextMetric('لم يُسجَّل بعد')).toBe(true);
  });
  it('treats Western and Arabic-Indic numerals as numbers', () => {
    for (const v of ['0', '85%', '٨٥٪', '١٢', '1,250']) expect(isTextMetric(v)).toBe(false);
  });
  it('ignores non-string values', () => {
    expect(isTextMetric(12)).toBe(false);
    expect(isTextMetric(null)).toBe(false);
  });
});

describe('hasTrend', () => {
  it('needs at least three known points before drawing a trend', () => {
    expect(MIN_TREND_POINTS).toBe(3);
    expect(hasTrend([])).toBe(false);
    expect(hasTrend([null, null, null, null, null, null, null])).toBe(false);
    expect(hasTrend([null, 80, null, null, null, null, 90])).toBe(false);
    expect(hasTrend([70, null, 80, null, null, null, 90])).toBe(true);
  });
  it('ignores non-finite values and keeps zero as a real value', () => {
    expect(hasTrend([NaN, Infinity, 5, 6, null])).toBe(false);
    expect(hasTrend([0, 0, 0])).toBe(true);
  });
});

describe('percentOrNone', () => {
  it('never reports a percentage without a sample', () => {
    expect(percentOrNone(0, 0)).toBeUndefined();
    expect(percentOrNone(0, 12)).toBe('0%');
    expect(percentOrNone(85, 40)).toBe('85%');
  });
});

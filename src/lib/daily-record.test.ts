import { describe, expect, it } from 'vitest';
import { dailyText, hasRecitation, mergeAttendance, type DailyRow } from './daily-record';

const row = (o: Partial<DailyRow> & { d?: string } = {}): DailyRow => ({
  date: new Date(`${o.d ?? '2026-09-25'}T00:00:00Z`), attendance: 'PRESENT', newFrom: null, newTo: null, newNote: null,
  reviewFrom: null, reviewTo: null, last5From: null, last5To: null, pages: null, ...o,
});
const t = (k: string, v?: Record<string, string | number>) => `${k}:${Object.values(v ?? {}).join()}`;

describe('daily records', () => {
  it('ignores an empty row', () => {
    expect(hasRecitation(row())).toBe(false);
    expect(mergeAttendance([], [row()])).toEqual([]);
  });
  it('describes a surah or an older page range', () => {
    expect(dailyText(row({ newFrom: 1 }), t)).toBe('dr.surah:الفاتحة');
    expect(dailyText(row({ newFrom: 582, newTo: 583, pages: 2 }), t)).toBe('dr.range:582–583 · dr.pages:2');
  });
  it('keeps one status a day, with direct attendance winning, newest first', () => {
    const daily = [row({ pages: 2 }), row({ d: '2026-09-26', attendance: 'ABSENT' })];
    expect(mergeAttendance([{ date: new Date('2026-09-25T00:00:00Z'), status: 'LATE' }], daily))
      .toEqual([{ day: '2026-09-26', status: 'ABSENT' }, { day: '2026-09-25', status: 'LATE' }]);
  });
});

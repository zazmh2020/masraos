import { surahName } from './quran';

/* سجلات الدليل الشهري وسجلات الحضور/التسميع المنفصلة مصدران لنفس الواقع.
   هذه الدوال توحّد قراءتهما كي لا تتناقض الشاشات؛ لا كتابة ولا تغيير في البيانات. */

export type DailyRow = {
  date: Date; attendance: string;
  newFrom: number | null; newTo: number | null; newNote?: string | null;
  reviewFrom: number | null; reviewTo: number | null;
  last5From: number | null; last5To: number | null;
  pages: number | null;
};
type T = (key: string, vars?: Record<string, string | number>) => string;

/** هل في السجل تسميع فعلي؟ (الصف الفارغ يُنشأ بمجرد فتح حقل ثم مسحه) */
export const hasRecitation = (r: DailyRow) => !!(r.newFrom || r.newNote || r.reviewFrom || r.last5From || r.pages);

/** وصف مختصر: الدرس، ثم المراجعة، ثم عدد الصفحات. */
export function dailyText(r: DailyRow, t: T): string {
  const range = (a: number, b: number | null) => (b && b !== a ? `${a}–${b}` : String(a));
  const parts: string[] = [];
  // الحقل يحمل رقم السورة في الواجهة الحالية، ورقم صفحة في السجلات الأقدم
  if (r.newFrom) parts.push(r.newTo == null && surahName(r.newFrom) ? t('dr.surah', { s: surahName(r.newFrom) }) : t('dr.range', { r: range(r.newFrom, r.newTo) }));
  else if (r.newNote) parts.push(r.newNote);
  if (r.reviewFrom) parts.push(t('dr.review', { r: range(r.reviewFrom, r.reviewTo) }));
  if (r.last5From) parts.push(t('dr.minor', { r: range(r.last5From, r.last5To) }));
  if (r.pages) parts.push(t('dr.pages', { n: r.pages }));
  return parts.join(' · ');
}

/** حالة واحدة لكل يوم: سجل الحضور المباشر أولًا، وإلا فالدليل الشهري إن كان فيه بيانات. الأحدث أولًا. */
export function mergeAttendance(direct: { date: Date; status: string }[], daily: DailyRow[]): { day: string; status: string }[] {
  const byDay = new Map<string, string>();
  for (const r of daily) if (r.attendance !== 'PRESENT' || hasRecitation(r)) byDay.set(r.date.toISOString().slice(0, 10), r.attendance);
  for (const a of direct) byDay.set(a.date.toISOString().slice(0, 10), a.status);
  return [...byDay].map(([day, status]) => ({ day, status })).sort((a, b) => b.day.localeCompare(a.day));
}

/** أقل عدد نقاط معلومة يصحّ معها رسم اتجاه؛ أقل من ذلك ليس اتجاهًا. */
export const MIN_TREND_POINTS = 3;

/** هل تكفي هذه السلسلة (null = يوم بلا بيانات) لرسم اتجاه صادق؟ */
export function hasTrend(values: ReadonlyArray<number | null>): boolean {
  return values.filter((v) => typeof v === 'number' && Number.isFinite(v)).length >= MIN_TREND_POINTS;
}

/** نسبة مئوية لا تُعرض إلا إن وُجد ما تُحسب منه؛ بلا عيّنة تكون «لا قيمة» لا «٠٪». */
export function percentOrNone(pct: number, sample: number): string | undefined {
  return sample > 0 ? `${pct}%` : undefined;
}

/** قيمة مؤشر نصية بلا أي رقم (بأي نظام أرقام) — تُعرض بحجم عنوان لا بحجم الرقم الكبير. */
export function isTextMetric(value: unknown): boolean {
  return typeof value === 'string' && !/\p{Nd}/u.test(value);
}

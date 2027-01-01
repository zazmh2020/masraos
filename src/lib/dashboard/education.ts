import { cache } from 'react';
import { prisma } from '@/lib/prisma';

/* ============================================================
   طبقة بيانات لوحة التعليم — مصدر واحد لكل أدوار الصفحة الرئيسية.
   الواجهات (سطح المكتب والجوال) تعرض هذه البيانات نفسها بتركيب مختلف؛
   لا استعلامات مكرّرة. الصلاحيات والعزل بين المؤسسات يبقيان عند المستدعي
   (requireOrgAccess) وفي كل استعلام عبر organizationId.
   ============================================================ */

/** «اليوم» بنفس تعريف شاشة الحضور (تاريخ UTC بصيغة YYYY-MM-DD). */
export function todayUtc(): Date {
  return new Date(new Date().toISOString().slice(0, 10));
}
const DAY = 86400000;

export type HalaqaRow = {
  id: string; name: string; schedule: string | null; teacherName: string | null;
  students: number; recorded: number;
};
export type AttentionRow = { id: string; name: string; absences: number; halaqaName: string | null };
export type ActivityRow = { name: string; text: string | null; pages: number | null; at: Date };

export type AttendanceToday = { recorded: number; present: number };
/** نسبة الحضور (0–100) لكل يوم من آخر 7 أيام؛ null = لا تسجيل في ذلك اليوم. */
export type WeekPoint = { date: Date; rate: number | null };
/** أسبوع في اتجاه الأداء: نافذة 7 أيام تنتهي في end. rate = null إن لم يُسجَّل حضور فيها. */
export type TrendPoint = { start: Date; end: Date; rate: number | null; recorded: number; sessions: number };
export const TREND_WEEKS = 8;

/** تجميع حضور اليوم حسب الحلقة (حاضر + متأخر = حاضر). */
function summarizeToday(groups: { halaqaId: string; status: string; _count: { _all: number } }[]) {
  const byHalaqa = new Map<string, number>();
  let recorded = 0, present = 0;
  for (const g of groups) {
    recorded += g._count._all;
    if (g.status === 'PRESENT' || g.status === 'LATE') present += g._count._all;
    byHalaqa.set(g.halaqaId, (byHalaqa.get(g.halaqaId) ?? 0) + g._count._all);
  }
  return { total: { recorded, present } as AttendanceToday, byHalaqa };
}

async function weekRates(orgId: string): Promise<WeekPoint[]> {
  const today = todayUtc();
  const from = new Date(today.getTime() - 6 * DAY);
  const groups = await prisma.attendanceRecord.groupBy({ by: ['date', 'status'], where: { organizationId: orgId, date: { gte: from } }, _count: { _all: true } });
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(from.getTime() + i * DAY);
    let total = 0, present = 0;
    for (const g of groups) if (g.date.getTime() === d.getTime()) { total += g._count._all; if (g.status === 'PRESENT' || g.status === 'LATE') present += g._count._all; }
    return { date: d, rate: total ? Math.round((present / total) * 100) : null };
  });
}

/** آخر 8 أسابيع (نوافذ 7 أيام متتالية تنتهي اليوم): نسبة الحضور وعدد جلسات التسميع — من السجلات الفعلية فقط. */
async function trendWeeks(orgId: string): Promise<TrendPoint[]> {
  const today = todayUtc();
  const from = new Date(today.getTime() - (TREND_WEEKS * 7 - 1) * DAY);
  const w = { organizationId: orgId, date: { gte: from } };
  const [att, memo, daily] = await Promise.all([
    prisma.attendanceRecord.groupBy({ by: ['date', 'status'], where: w, _count: { _all: true } }),
    prisma.memorizationEntry.groupBy({ by: ['date'], where: w, _count: { _all: true } }),
    prisma.quranDailyRecord.groupBy({ by: ['date'], where: w, _count: { _all: true } }),
  ]);
  const weekOf = (d: Date) => Math.floor((d.getTime() - from.getTime()) / (7 * DAY));
  const pts: TrendPoint[] = Array.from({ length: TREND_WEEKS }, (_, i) => ({
    start: new Date(from.getTime() + i * 7 * DAY), end: new Date(from.getTime() + (i * 7 + 6) * DAY), rate: null, recorded: 0, sessions: 0,
  }));
  const present = new Array(TREND_WEEKS).fill(0);
  for (const g of att) { const i = weekOf(g.date); if (i < 0 || i >= TREND_WEEKS) continue; pts[i].recorded += g._count._all; if (g.status === 'PRESENT' || g.status === 'LATE') present[i] += g._count._all; }
  for (const g of [...memo, ...daily]) { const i = weekOf(g.date); if (i >= 0 && i < TREND_WEEKS) pts[i].sessions += g._count._all; }
  return pts.map((p, i) => ({ ...p, rate: p.recorded ? Math.round((present[i] / p.recorded) * 100) : null }));
}

async function absentees(orgId: string, halaqaIds: string[] | null, take: number): Promise<AttentionRow[]> {
  const weekAgo = new Date(todayUtc().getTime() - 6 * DAY);
  const groups = await prisma.attendanceRecord.groupBy({
    by: ['studentId'],
    where: { organizationId: orgId, status: 'ABSENT', date: { gte: weekAgo }, ...(halaqaIds ? { halaqaId: { in: halaqaIds } } : {}) },
    _count: { _all: true },
    having: { studentId: { _count: { gte: 2 } } },
    orderBy: { _count: { studentId: 'desc' } },
    take,
  });
  if (!groups.length) return [];
  const students = await prisma.student.findMany({
    where: { organizationId: orgId, id: { in: groups.map((g) => g.studentId) } },
    select: { id: true, name: true, halaqa: { select: { name: true } } },
  });
  const byId = new Map(students.map((s) => [s.id, s]));
  return groups.flatMap((g) => {
    const s = byId.get(g.studentId);
    return s ? [{ id: s.id, name: s.name, absences: g._count._all, halaqaName: s.halaqa?.name ?? null }] : [];
  });
}

async function recentActivity(orgId: string, studentIds: string[] | null, take: number): Promise<ActivityRow[]> {
  const scope = studentIds ? { studentId: { in: studentIds } } : {};
  const [quran, memo] = await Promise.all([
    prisma.quranDailyRecord.findMany({
      where: { organizationId: orgId, ...scope }, orderBy: { date: 'desc' }, take,
      select: { date: true, newNote: true, pages: true, student: { select: { name: true } } },
    }),
    prisma.memorizationEntry.findMany({
      where: { organizationId: orgId, ...scope }, orderBy: { date: 'desc' }, take,
      select: { date: true, content: true, student: { select: { name: true } } },
    }),
  ]);
  return [
    ...quran.map((r) => ({ name: r.student.name, text: r.newNote || null, pages: r.pages ?? null, at: r.date })),
    ...memo.map((m) => ({ name: m.student.name, text: m.content, pages: null, at: m.date })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, take);
}

/* ---------------- المدير / المشرف / الموظف ---------------- */

export const getEducationOverview = cache(async (orgId: string) => {
  const today = todayUtc();
  const w = { organizationId: orgId };
  const [students, teachers, halaqaCount, halaqat, todayGroups, anyAttendance, absent, recent, week, trend] = await Promise.all([
    prisma.student.count({ where: { ...w, status: 'ACTIVE' } }),
    prisma.teacher.count({ where: { ...w, isActive: true } }),
    prisma.halaqa.count({ where: w }),
    prisma.halaqa.findMany({
      where: w, orderBy: { name: 'asc' }, take: 8,
      select: { id: true, name: true, schedule: true, teacher: { select: { name: true } }, _count: { select: { students: { where: { status: 'ACTIVE' } } } } },
    }),
    prisma.attendanceRecord.groupBy({ by: ['halaqaId', 'status'], where: { ...w, date: today }, _count: { _all: true } }),
    prisma.attendanceRecord.findFirst({ where: w, select: { id: true } }),
    absentees(orgId, null, 5),
    recentActivity(orgId, null, 5),
    weekRates(orgId),
    trendWeeks(orgId),
  ]);
  const { total, byHalaqa } = summarizeToday(todayGroups);
  const rows: HalaqaRow[] = halaqat.map((h) => ({
    id: h.id, name: h.name, schedule: h.schedule, teacherName: h.teacher?.name ?? null,
    students: h._count.students, recorded: byHalaqa.get(h.id) ?? 0,
  }));
  return { students, teachers, halaqaCount, halaqat: rows, today: total, hasAttendance: !!anyAttendance, attention: absent, recent, week, trend };
});

/* ---------------- لوحة المركز (التخطيط المعتمد من المالك) ---------------- */

export type DeltaStat = { value: number; prev: number };
export type MemoWeek = { start: Date; end: Date; newCount: number; reviewCount: number };
export type LatestStudent = { id: string; name: string; halaqaName: string | null; teacherName: string | null; section: string | null; status: string; lastActivity: Date | null };

/** كل أرقام اللوحة من السجلات الفعلية؛ المقارنات بين نافذتين متتاليتين بالطول نفسه (لا نسب مخترعة). */
export const getHomeDashboard = cache(async (orgId: string) => {
  const today = todayUtc();
  const now = new Date();
  const d30 = new Date(today.getTime() - 29 * DAY), d60 = new Date(today.getTime() - 59 * DAY);
  const wk = new Date(today.getTime() - 6 * DAY), prevWk = new Date(today.getTime() - 13 * DAY);
  const memoFrom = new Date(today.getTime() - (12 * 7 - 1) * DAY);
  const w = { organizationId: orgId };
  const [students, studentsPrev, teachers, teachersPrev, halaqat, halaqatPrev, attWeek, attPrevWeek, memoGroups, ratings, byHalaqa, memo30, memoPrev30, pages30, pagesPrev30, sessions30, sessionsPrev30, latest] = await Promise.all([
    prisma.student.count({ where: { ...w, status: 'ACTIVE' } }),
    prisma.student.count({ where: { ...w, status: 'ACTIVE', createdAt: { lt: d30 } } }),
    prisma.teacher.count({ where: { ...w, isActive: true } }),
    prisma.teacher.count({ where: { ...w, isActive: true, createdAt: { lt: d30 } } }),
    prisma.halaqa.count({ where: w }),
    prisma.halaqa.count({ where: { ...w, createdAt: { lt: d30 } } }),
    prisma.attendanceRecord.groupBy({ by: ['status'], where: { ...w, date: { gte: wk } }, _count: { _all: true } }),
    prisma.attendanceRecord.groupBy({ by: ['status'], where: { ...w, date: { gte: prevWk, lt: wk } }, _count: { _all: true } }),
    prisma.memorizationEntry.groupBy({ by: ['date', 'kind'], where: { ...w, date: { gte: memoFrom } }, _count: { _all: true } }),
    prisma.memorizationEntry.groupBy({ by: ['rating'], where: { ...w, date: { gte: d30 } }, _count: { _all: true } }),
    prisma.halaqa.findMany({ where: w, orderBy: { name: 'asc' }, take: 6, select: { name: true, _count: { select: { students: { where: { status: 'ACTIVE' } } } } } }),
    prisma.memorizationEntry.groupBy({ by: ['kind'], where: { ...w, date: { gte: d30 } }, _count: { _all: true } }),
    prisma.memorizationEntry.groupBy({ by: ['kind'], where: { ...w, date: { gte: d60, lt: d30 } }, _count: { _all: true } }),
    prisma.quranDailyRecord.aggregate({ where: { ...w, date: { gte: d30 } }, _sum: { pages: true } }),
    prisma.quranDailyRecord.aggregate({ where: { ...w, date: { gte: d60, lt: d30 } }, _sum: { pages: true } }),
    prisma.attendanceRecord.groupBy({ by: ['halaqaId', 'date'], where: { ...w, date: { gte: d30 } } }),
    prisma.attendanceRecord.groupBy({ by: ['halaqaId', 'date'], where: { ...w, date: { gte: d60, lt: d30 } } }),
    prisma.student.findMany({ where: w, orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, name: true, section: true, status: true, halaqa: { select: { name: true, teacher: { select: { name: true } } } } } }),
  ]);
  const att = (g: { status: string; _count: { _all: number } }[]) => {
    const n = (s: string) => g.filter((x) => x.status === s).reduce((a, x) => a + x._count._all, 0);
    const present = n('PRESENT') + n('LATE'), excused = n('EXCUSED'), absent = n('ABSENT'), total = present + excused + absent;
    return { present, excused, absent, total, rate: total ? Math.round((present / total) * 100) : null };
  };
  const weeks: MemoWeek[] = Array.from({ length: 12 }, (_, i) => ({ start: new Date(memoFrom.getTime() + i * 7 * DAY), end: new Date(memoFrom.getTime() + (i * 7 + 6) * DAY), newCount: 0, reviewCount: 0 }));
  for (const g of memoGroups) {
    const i = Math.floor((g.date.getTime() - memoFrom.getTime()) / (7 * DAY));
    if (i < 0 || i > 11) continue;
    if (g.kind === 'NEW') weeks[i].newCount += g._count._all; else weeks[i].reviewCount += g._count._all;
  }
  const kind = (g: { kind: string; _count: { _all: number } }[], k: string) => g.filter((x) => x.kind === k).reduce((a, x) => a + x._count._all, 0);
  const ids = latest.map((s) => s.id);
  const [lastMemo, lastAtt] = ids.length ? await Promise.all([
    prisma.memorizationEntry.groupBy({ by: ['studentId'], where: { ...w, studentId: { in: ids } }, _max: { date: true } }),
    prisma.attendanceRecord.groupBy({ by: ['studentId'], where: { ...w, studentId: { in: ids } }, _max: { date: true } }),
  ]) : [[], []];
  const last = (id: string) => {
    const a = lastMemo.find((x) => x.studentId === id)?._max.date ?? null, b = lastAtt.find((x) => x.studentId === id)?._max.date ?? null;
    return a && b ? (a > b ? a : b) : a ?? b;
  };
  // ---- إضافات التخطيط المعتمد (28 أكتوبر 2026) ----
  const monthStart = (k: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1));
  const m6 = monthStart(5);
  const [att30, attPrev30, attMonthly, memoMonthly, assessMonthly, reciters30, periods, events, tasks, recentMemo, recentStudents, recentSessions] = await Promise.all([
    prisma.attendanceRecord.groupBy({ by: ['status'], where: { ...w, date: { gte: d30 } }, _count: { _all: true } }),
    prisma.attendanceRecord.groupBy({ by: ['status'], where: { ...w, date: { gte: d60, lt: d30 } }, _count: { _all: true } }),
    prisma.attendanceRecord.groupBy({ by: ['date', 'status'], where: { ...w, date: { gte: m6 } }, _count: { _all: true } }),
    prisma.memorizationEntry.groupBy({ by: ['date', 'studentId'], where: { ...w, date: { gte: m6 } } }),
    prisma.assessment.findMany({ where: { ...w, date: { gte: m6 }, score: { not: null } }, select: { date: true, score: true, maxScore: true } }),
    prisma.memorizationEntry.groupBy({ by: ['studentId'], where: { ...w, date: { gte: d30 } } }),
    prisma.halaqa.groupBy({ by: ['period'], where: w, _count: { _all: true } }),
    prisma.event.findMany({ where: { ...w, startAt: { gte: now } }, orderBy: { startAt: 'asc' }, take: 4, select: { id: true, title: true, location: true, startAt: true } }),
    prisma.task.findMany({ where: { ...w, dueDate: { gte: today }, status: { not: 'DONE' } }, orderBy: { dueDate: 'asc' }, take: 4, select: { id: true, title: true, dueDate: true, priority: true } }),
    prisma.memorizationEntry.findMany({ where: w, orderBy: { date: 'desc' }, take: 4, select: { id: true, date: true, content: true, kind: true, student: { select: { name: true, halaqa: { select: { name: true } } } } } }),
    prisma.student.findMany({ where: w, orderBy: { createdAt: 'desc' }, take: 2, select: { id: true, name: true, createdAt: true, halaqa: { select: { name: true } } } }),
    prisma.attendanceRecord.groupBy({ by: ['halaqaId', 'date'], where: { ...w, date: { gte: wk } }, _max: { createdAt: true }, orderBy: { _max: { createdAt: 'desc' } }, take: 2 }),
  ]);
  const months = Array.from({ length: 6 }, (_, i) => monthStart(5 - i));
  const mi = (d: Date) => months.findIndex((m, i) => d >= m && (i === 5 || d < months[i + 1]));
  const mAtt = months.map(() => ({ p: 0, t: 0 })); for (const g of attMonthly) { const i = mi(g.date); if (i < 0) continue; mAtt[i].t += g._count._all; if (g.status === 'PRESENT' || g.status === 'LATE') mAtt[i].p += g._count._all; }
  const mRec = months.map(() => new Set<string>()); for (const g of memoMonthly) { const i = mi(g.date); if (i >= 0) mRec[i].add(g.studentId); }
  const mAs = months.map(() => ({ s: 0, n: 0 })); for (const a of assessMonthly) { const i = mi(a.date); if (i < 0 || !a.maxScore) continue; mAs[i].s += (a.score! / a.maxScore) * 100; mAs[i].n++; }
  const halaqaIds = [...new Set(recentSessions.map((s) => s.halaqaId))];
  const sessHalaqat = halaqaIds.length ? await prisma.halaqa.findMany({ where: { ...w, id: { in: halaqaIds } }, select: { id: true, name: true, teacher: { select: { name: true } } } }) : [];
  const per = (p: string | null) => periods.filter((x) => x.period === p).reduce((a, x) => a + x._count._all, 0);
  const activity = [
    ...recentMemo.map((m) => ({ id: `m-${m.id}`, kind: 'memo' as const, title: m.student.name, detail: m.content, sub: m.student.halaqa?.name ?? null, at: m.date, memoKind: m.kind })),
    ...recentStudents.map((s) => ({ id: `s-${s.id}`, kind: 'student' as const, title: s.name, detail: null, sub: s.halaqa?.name ?? null, at: s.createdAt, memoKind: null })),
    ...recentSessions.map((s) => { const h = sessHalaqat.find((x) => x.id === s.halaqaId); return { id: `a-${s.halaqaId}-${s.date.toISOString()}`, kind: 'attendance' as const, title: h?.name ?? '—', detail: null, sub: h?.teacher?.name ?? null, at: s._max.createdAt ?? s.date, memoKind: null }; }),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 4);
  const reminders = [
    ...events.map((e) => ({ id: `e-${e.id}`, kind: 'event' as const, title: e.title, sub: e.location, at: e.startAt })),
    ...tasks.map((t) => ({ id: `t-${t.id}`, kind: 'task' as const, title: t.title, sub: null as string | null, at: t.dueDate! })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 4);
  return {
    attendance30: { now: att(att30), prev: att(attPrev30) },
    monthly: months.map((m, i) => ({ month: m, attendance: mAtt[i].t ? Math.round((mAtt[i].p / mAtt[i].t) * 100) : null, recitation: students && mRec[i].size ? Math.round((mRec[i].size / students) * 100) : null, tests: mAs[i].n ? Math.round(mAs[i].s / mAs[i].n) : null })),
    recitation30: { reciters: reciters30.length, active: students },
    halaqatByPeriod: { morning: per('MORNING'), evening: per('EVENING1') + per('EVENING2'), none: per(null) },
    reminders, activity,
    students: { value: students, prev: studentsPrev } as DeltaStat,
    teachers: { value: teachers, prev: teachersPrev } as DeltaStat,
    halaqat: { value: halaqat, prev: halaqatPrev } as DeltaStat,
    attendance: { week: att(attWeek), prevWeek: att(attPrevWeek) },
    memoWeeks: weeks,
    ratings: { excellent: ratings.find((r) => r.rating === 'EXCELLENT')?._count._all ?? 0, good: ratings.find((r) => r.rating === 'GOOD')?._count._all ?? 0, repeat: ratings.find((r) => r.rating === 'NEEDS_REPEAT')?._count._all ?? 0 },
    byHalaqa: byHalaqa.map((h) => ({ name: h.name, students: h._count.students })),
    quick: {
      reviews: { value: kind(memo30, 'REVIEW'), prev: kind(memoPrev30, 'REVIEW') } as DeltaStat,
      news: { value: kind(memo30, 'NEW'), prev: kind(memoPrev30, 'NEW') } as DeltaStat,
      pages: { value: pages30._sum.pages ?? 0, prev: pagesPrev30._sum.pages ?? 0 } as DeltaStat,
      sessions: { value: sessions30.length, prev: sessionsPrev30.length } as DeltaStat,
    },
    latest: latest.map((s): LatestStudent => ({ id: s.id, name: s.name, halaqaName: s.halaqa?.name ?? null, teacherName: s.halaqa?.teacher?.name ?? null, section: s.section, status: s.status, lastActivity: last(s.id) })),
  };
});

/* ---------------- المعلّم ---------------- */

export const getTeacherOverview = cache(async (orgId: string, userId: string) => {
  const teacher = await prisma.teacher.findFirst({
    where: { organizationId: orgId, userId },
    select: {
      id: true, name: true,
      halaqat: { orderBy: { name: 'asc' }, select: { id: true, name: true, schedule: true, _count: { select: { students: { where: { status: 'ACTIVE' } } } } } },
    },
  });
  if (!teacher) return null;
  const ids = teacher.halaqat.map((h) => h.id);
  const today = todayUtc();
  const [todayGroups, studentRows] = await Promise.all([
    ids.length ? prisma.attendanceRecord.groupBy({ by: ['halaqaId', 'status'], where: { organizationId: orgId, halaqaId: { in: ids }, date: today }, _count: { _all: true } }) : Promise.resolve([]),
    ids.length ? prisma.student.findMany({ where: { organizationId: orgId, halaqaId: { in: ids } }, select: { id: true } }) : Promise.resolve([]),
  ]);
  const studentIds = studentRows.map((s) => s.id);
  const [attention, recent] = await Promise.all([
    ids.length ? absentees(orgId, ids, 5) : Promise.resolve([]),
    studentIds.length ? recentActivity(orgId, studentIds, 5) : Promise.resolve([]),
  ]);
  const { total, byHalaqa } = summarizeToday(todayGroups);
  const rows: HalaqaRow[] = teacher.halaqat.map((h) => ({
    id: h.id, name: h.name, schedule: h.schedule, teacherName: teacher.name,
    students: h._count.students, recorded: byHalaqa.get(h.id) ?? 0,
  }));
  return { name: teacher.name, halaqat: rows, students: rows.reduce((s, h) => s + h.students, 0), today: total, attention, recent };
});

/* ---------------- وليّ الأمر ---------------- */

export type ChildRow = {
  id: string; name: string; halaqaName: string | null;
  attendanceRate: number | null; todayStatus: string | null;
  lastMemo: { content: string; at: Date; rating: string } | null;
};

export const getGuardianOverview = cache(async (orgId: string, userId: string) => {
  const guardian = await prisma.guardian.findFirst({
    where: { userId, organizationId: orgId },
    select: { fullName: true, students: { where: { organizationId: orgId }, orderBy: { name: 'asc' }, select: { id: true, name: true, halaqa: { select: { name: true } }, memorization: { where: { organizationId: orgId }, orderBy: { date: 'desc' }, take: 1, select: { content: true, date: true, rating: true } } } } },
  });
  if (!guardian) return null;
  const ids = guardian.students.map((s) => s.id);
  const today = todayUtc();
  const since = new Date(today.getTime() - 29 * DAY);
  const [att] = await Promise.all([
    ids.length ? prisma.attendanceRecord.findMany({ where: { organizationId: orgId, studentId: { in: ids }, date: { gte: since } }, select: { studentId: true, status: true, date: true } }) : Promise.resolve([]),
  ]);
  const children: ChildRow[] = guardian.students.map((s) => {
    const mine = att.filter((a) => a.studentId === s.id);
    const present = mine.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
    const todays = mine.find((a) => a.date.getTime() === today.getTime());
    const last = s.memorization[0];
    return {
      id: s.id, name: s.name, halaqaName: s.halaqa?.name ?? null,
      attendanceRate: mine.length ? Math.round((present / mine.length) * 100) : null,
      todayStatus: todays?.status ?? null,
      lastMemo: last ? { content: last.content, at: last.date, rating: last.rating } : null,
    };
  });
  return { name: guardian.fullName, children };
});

/** هل لهذا الحساب سجل وليّ أمر في المؤسسة؟ (مخزَّن لكل طلب — التخطيط والصفحة يتشاركانه) */
export const isGuardianUser = cache(async (orgId: string, userId: string) =>
  (await prisma.guardian.count({ where: { userId, organizationId: orgId } })) > 0);

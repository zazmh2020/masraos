import Link from 'next/link';
import Icon from '@/components/Icon';
import { Ring } from '@/components/dash2/HomeCharts';
import Welcome, { Kpi } from '@/components/dash2/Welcome';
import { numFmt } from '@/components/dash2/blocks';
import { dailyText, hasRecitation, mergeAttendance } from '@/lib/daily-record';
import { prisma } from '@/lib/prisma';
import { getT } from '@/lib/i18n/server';

const DAYS = 30;

/** لوحة الطالب — حلقته وحضوره وتسميعه وتقييماته (بياناته وحده)، من الدليل الشهري والسجلات المباشرة معًا. */
export default async function StudentDashboard({
  orgId, slug, userId, userName,
}: {
  orgId: string;
  slug: string;
  userId: string;
  userName: string;
}) {
  const { t, locale } = await getT();
  const loc = locale === 'en' ? 'en' : 'ar-u-nu-latn';
  const dateFmt = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', timeZone: 'UTC' });

  const student = await prisma.student.findFirst({
    where: { organizationId: orgId, userId },
    select: {
      name: true, status: true,
      halaqa: { select: { name: true, schedule: true, teacher: { select: { name: true } } } },
      memorization: { where: { organizationId: orgId }, orderBy: { date: 'desc' }, take: 6, select: { id: true, date: true, content: true, kind: true } },
      assessments: { where: { organizationId: orgId }, orderBy: { date: 'desc' }, take: 5, select: { id: true, date: true, title: true, score: true, maxScore: true } },
      attendance: { where: { organizationId: orgId }, orderBy: { date: 'desc' }, take: DAYS, select: { date: true, status: true } },
      quranRecords: {
        where: { organizationId: orgId }, orderBy: { date: 'desc' }, take: DAYS,
        select: { id: true, date: true, attendance: true, newFrom: true, newTo: true, newNote: true, reviewFrom: true, reviewTo: true, last5From: true, last5To: true, pages: true },
      },
    },
  });

  if (!student) {
    return <div className="org-page is-wide"><div className="hx"><Welcome title={t('hx.hello', { name: userName })} sub={t('sd.notLinked')} locale={locale} /></div></div>;
  }

  const days = mergeAttendance(student.attendance, student.quranRecords).slice(0, DAYS);
  const count = (s: string) => days.filter((d) => d.status === s).length;
  const attended = count('PRESENT') + count('LATE');
  const rate = days.length ? Math.round((attended / days.length) * 100) : null;
  const recited = student.quranRecords.filter(hasRecitation);
  const pages = recited.reduce((n, r) => n + (r.pages ?? 0), 0);
  const log = [
    ...recited.map((r) => ({ id: r.id, at: r.date, text: dailyText(r, t), sub: t('dr.daily') })),
    ...student.memorization.map((m) => ({ id: m.id, at: m.date, text: m.content, sub: t(`status.memoKind.${m.kind}`) })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 6);
  const last = student.assessments[0];
  const score = (a: { score: number | null; maxScore: number | null }) => (a.score != null ? `${numFmt.format(a.score)}/${a.maxScore ?? 100}` : '—');

  return (
    <div className="org-page is-wide">
      <div className="hx d2-has-bottomnav">
        <Welcome title={t('hx.hello', { name: student.name })} sub={t('sd.sub')} locale={locale}>
          <Link href={`/org/${slug}/events`} className="hx-cta">{t('hx.events')} <Icon name="forward" size={18} /></Link>
        </Welcome>

        <div className="hx-kpis">
          <Kpi label={t('sd.rate')} value={rate === null ? '—' : `${rate}%`} hint={days.length ? t('sd.rateHint', { a: attended, b: days.length }) : t('hx.notRecorded')} icon={<Icon name="attendance" size={26} />} />
          <Kpi label={t('sd.pages')} value={numFmt.format(pages)} hint={t('sd.pagesHint', { n: recited.length })} icon={<Icon name="quran" size={26} />} />
          <Kpi label={t('sd.lastAssess')} value={last ? score(last) : '—'} hint={last ? last.title : t('sd.noAssessShort')} icon={<Icon name="target" size={26} />} />
        </div>

        <section className="hx-card hx-w8">
          <header className="hx-hd"><h2><Icon name="memorization" size={20} className="hx-hd-ic" />{t('sd.memorization')}</h2></header>
          {log.length ? (
            <ul className="hx-nl">{log.map((r) => (
              <li key={r.id}>
                <span className="hx-ic sm"><Icon name="memorization" size={18} /></span>
                <span className="hx-nt"><b>{r.text}</b><small>{r.sub}</small></span>
                <time>{dateFmt.format(r.at)}</time>
              </li>
            ))}</ul>
          ) : <p className="hx-empty">{t('sd.noMemo')}</p>}
        </section>

        <div className="hx-side hx-w4">
          <section className="hx-card">
            <header className="hx-hd"><h2><Icon name="users" size={20} className="hx-hd-ic" />{t('sd.myHalaqa')}</h2></header>
            <dl className="hx-dl">
              <div><dt>{t('sd.myHalaqa')}</dt><dd>{student.halaqa?.name ?? t('sd.noHalaqa')}</dd></div>
              <div><dt>{t('sd.myTeacher')}</dt><dd>{student.halaqa?.teacher?.name ?? '—'}</dd></div>
              {student.halaqa?.schedule && <div><dt>{t('sd.schedule')}</dt><dd>{student.halaqa.schedule}</dd></div>}
              <div><dt>{t('sd.status')}</dt><dd>{t(`status.student.${student.status}`)}</dd></div>
            </dl>
          </section>
          {rate !== null && (
            <section className="hx-card">
              <header className="hx-hd"><h2><Icon name="attendance" size={20} className="hx-hd-ic" />{t('sd.attendance')}</h2></header>
              <div className="hx-donut">
                <Ring parts={[{ v: attended, cls: 'is-brand' }, { v: count('EXCUSED'), cls: 'is-warn' }, { v: count('ABSENT'), cls: 'is-bad' }]} center={`${rate}%`} sub={t('sd.attended')} size={120} />
                <ul className="hx-lg is-rows">
                  <li><i className="is-brand" />{t('sd.attended')}<b className="num">{attended}</b></li>
                  <li><i className="is-warn" />{t('status.attendance.EXCUSED')}<b className="num">{count('EXCUSED')}</b></li>
                  <li><i className="is-bad" />{t('status.attendance.ABSENT')}<b className="num">{count('ABSENT')}</b></li>
                </ul>
              </div>
            </section>
          )}
          {student.assessments.length > 0 && (
            <section className="hx-card">
              <header className="hx-hd"><h2><Icon name="target" size={20} className="hx-hd-ic" />{t('sd.assessments')}</h2></header>
              <ul className="hx-nl">{student.assessments.map((a) => (
                <li key={a.id}><span className="hx-nt"><b>{a.title}</b><small>{dateFmt.format(a.date)}</small></span><b className="num">{score(a)}</b></li>
              ))}</ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

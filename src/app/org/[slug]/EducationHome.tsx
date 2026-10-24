import Link from 'next/link';
import Icon from '@/components/Icon';
import { MobileActionBar, ProgressSummary, numFmt } from '@/components/dash2/blocks';
import { AreaPair, Bars, Delta, Ring } from '@/components/dash2/HomeCharts';
import { getEducationOverview, getHomeDashboard } from '@/lib/dashboard/education';
import { getOrgInbox } from '@/lib/inbox';
import type { Actor } from '@/lib/permissions';
import { getT } from '@/lib/i18n/server';
import '@/styles/home-ref.css';

/* ============================================================
   الصفحة الرئيسية لجهة مفعَّل فيها التعليم — المدير والمشرف والموظف.
   التخطيط المعتمد من المالك (24 أكتوبر 2026):
   المؤشرات الأربعة ← أداء الحفظ والمراجعة (عريض) + تقييمات التسميع ← إحصائيات سريعة + توزيع الطلاب + الحضور هذا الأسبوع
   ← أحدث الطلاب (عريض) + أحدث الإشعارات. كل رقم من السجلات الفعلية؛ ما لا بيانات له يعرض حالة فارغة صادقة.
   ============================================================ */

export default async function EducationHome({
  org, user, actor,
}: {
  org: { id: string; slug: string; name: string; type: string };
  user: { name: string; role: string };
  canManage: boolean;
  actor: Actor & { id: string };
}) {
  const { t, locale } = await getT();
  const base = `/org/${org.slug}`;
  const [d, ov, inbox] = await Promise.all([getHomeDashboard(org.id), getEducationOverview(org.id), getOrgInbox(org.id, actor)]);
  const isStaff = user.role === 'STAFF';
  const df = new Intl.DateTimeFormat(locale === 'en' ? 'en' : 'ar-u-nu-latn', { day: 'numeric', month: 'short' });
  const rtf = new Intl.RelativeTimeFormat(locale === 'en' ? 'en' : 'ar', { numeric: 'auto' });
  // eslint-disable-next-line react-hooks/purity -- صفحة خادمية تُرسم عند كل طلب؛ «الآن» مرجع الأزمنة النسبية
  const nowMs = Date.now();
  const ago = (at: Date | string) => {
    const s = Math.round((new Date(at).getTime() - nowMs) / 1000);
    const a = Math.abs(s);
    if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
    if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
    return rtf.format(Math.round(s / 86400), 'day');
  };

  const wk = d.attendance.week, pw = d.attendance.prevWeek;
  const ratePts = wk.rate !== null && pw.rate !== null ? wk.rate - pw.rate : null;
  const memoHas = d.memoWeeks.some((w) => w.newCount + w.reviewCount > 0);
  const ratingsTotal = d.ratings.excellent + d.ratings.good + d.ratings.repeat;
  const excellentPct = ratingsTotal ? Math.round((d.ratings.excellent / ratingsTotal) * 100) : null;
  const sectionLabel = (s: string | null) => (s ? t(`section.${s}`) : '—');

  const steps = [
    { done: ov.teachers > 0, label: t('eh.step.teacher'), href: `${base}/education/teachers` },
    { done: ov.halaqaCount > 0, label: t('eh.step.halaqa'), href: `${base}/education/halaqat` },
    { done: ov.students > 0, label: t('eh.step.students'), href: `${base}/education/students` },
    { done: ov.hasAttendance, label: t('eh.step.attendance'), href: `${base}/education/attendance` },
  ];
  const stepsDone = steps.filter((s) => s.done).length;
  const primary = ov.halaqaCount === 0
    ? { href: `${base}/education/halaqat`, label: t('eh.cta.firstHalaqa'), icon: 'add' }
    : { href: `${base}/education/attendance`, label: t('eh.cta.attendance'), icon: 'attendance' };

  const kpis = [
    { key: 'students', icon: 'students', label: t('hx.kpi.students'), value: numFmt.format(d.students.value), delta: <Delta value={d.students.value} prev={d.students.prev} />, href: `${base}/education/students` },
    ...(!isStaff ? [{ key: 'teachers', icon: 'teachers', label: t('hx.kpi.teachers'), value: numFmt.format(d.teachers.value), delta: <Delta value={d.teachers.value} prev={d.teachers.prev} />, href: `${base}/education/teachers` }] : []),
    { key: 'halaqat', icon: 'quran', label: t('hx.kpi.halaqat'), value: numFmt.format(d.halaqat.value), delta: <Delta value={d.halaqat.value} prev={d.halaqat.prev} />, href: `${base}/education/halaqat` },
    { key: 'att', icon: 'attendance', label: t('hx.kpi.attendance'), value: wk.rate === null ? '—' : `${wk.rate}%`,
      delta: ratePts === null ? null : <span className={`hx-delta is-${ratePts > 0 ? 'up' : ratePts < 0 ? 'down' : 'flat'}`}><bdi dir="ltr" className="num">{ratePts > 0 ? '+' : ''}{ratePts}%</bdi>{ratePts !== 0 && <span aria-hidden="true">{ratePts > 0 ? '↗' : '↘'}</span>}</span>,
      href: `${base}/education/attendance` },
  ];

  return (
    <div className="org-page is-wide">
      <div className="hx">
        <h1 className="sr-only">{t('od.welcome', { name: user.name })}</h1>

        {stepsDone < steps.length && !isStaff && (
          <section className="hx-card hx-setup">
            <header className="hx-hd"><h2>{t('eh.setup.title')}</h2></header>
            <ProgressSummary value={stepsDone} max={steps.length} label={t('eh.setup.progress', { a: stepsDone, b: steps.length })} />
            <ol className="hx-steps">{steps.map((s) => <li key={s.label} className={s.done ? 'is-done' : ''}>{s.done ? <Icon name="check" size={16} /> : null}{s.done ? <span>{s.label}</span> : <Link href={s.href}>{s.label}</Link>}</li>)}</ol>
          </section>
        )}

        {/* المؤشرات */}
        <div className="hx-kpis">
          {kpis.map((k) => (
            <Link key={k.key} href={k.href} className="hx-card hx-kpi" title={t('hx.vsPrev')}>
              <span className="hx-kpi-t"><span className="hx-kpi-l">{k.label}</span><b className="num">{k.value}</b>{k.delta}</span>
              <span className="hx-ic"><Icon name={k.icon} size={26} /></span>
            </Link>
          ))}
        </div>

        {/* أداء الحفظ والمراجعة + تقييمات التسميع */}
        <section className="hx-card hx-memo">
          <header className="hx-hd"><h2>{t('hx.memo.title')}</h2><span className="hx-chip">{t('hx.memo.range')}</span></header>
          {memoHas ? (
            <AreaPair
              points={d.memoWeeks.map((w) => ({ label: `${df.format(w.start)} – ${df.format(w.end)}`, short: df.format(w.end), a: w.newCount, b: w.reviewCount }))}
              labels={{ a: t('hx.memo.new'), b: t('hx.memo.review'), title: t('hx.memo.title'), week: t('hx.week') }}
            />
          ) : <p className="hx-empty">{t('hx.empty.memo')}</p>}
        </section>

        <section className="hx-card hx-rating">
          <header className="hx-hd"><h2>{t('hx.rating.title')}</h2><Link className="hx-more" href={`${base}/education/memorization`}>{t('hx.viewAll')} <span className="hx-arrow" aria-hidden="true">←</span></Link></header>
          {ratingsTotal ? (
            <div className="hx-donut">
              <ul className="hx-lg">
                <li><i className="is-brand" /><b className="num">{numFmt.format(d.ratings.excellent)}</b>{t('hx.rating.excellent')}</li>
                <li><i className="is-soft" /><b className="num">{numFmt.format(d.ratings.good)}</b>{t('hx.rating.good')}</li>
                <li><i className="is-warn" /><b className="num">{numFmt.format(d.ratings.repeat)}</b>{t('hx.rating.repeat')}</li>
              </ul>
              <Ring parts={[{ v: d.ratings.excellent, cls: 'is-brand' }, { v: d.ratings.good, cls: 'is-soft' }, { v: d.ratings.repeat, cls: 'is-warn' }]} center={`${excellentPct}%`} sub={t('hx.rating.sub')} size={150} />
            </div>
          ) : <p className="hx-empty">{t('hx.empty.ratings')}</p>}
        </section>

        {/* إحصائيات سريعة */}
        <section className="hx-card hx-quick">
          <header className="hx-hd"><h2>{t('hx.quick.title')}</h2><span className="hx-chip">{t('hx.quick.window')}</span></header>
          <div className="hx-qgrid">
            {[
              { icon: 'review', label: t('hx.quick.reviews'), s: d.quick.reviews },
              { icon: 'memorization', label: t('hx.quick.news'), s: d.quick.news },
              { icon: 'halaqat', label: t('hx.quick.sessions'), s: d.quick.sessions },
              { icon: 'quran', label: t('hx.quick.pages'), s: d.quick.pages },
            ].map((q) => (
              <div key={q.label} className="hx-q"><span className="hx-ic sm"><Icon name={q.icon} size={20} /></span><span><small>{q.label}</small><b className="num">{numFmt.format(q.s.value)}</b><Delta value={q.s.value} prev={q.s.prev} /></span></div>
            ))}
          </div>
        </section>

        {/* توزيع الطلاب على الحلقات */}
        <section className="hx-card hx-dist">
          <header className="hx-hd"><h2>{t('hx.dist.title')}</h2></header>
          {d.byHalaqa.length ? <Bars items={d.byHalaqa.map((h) => ({ label: h.name, v: h.students }))} highlight={d.byHalaqa.reduce((m, h, i, a) => (h.students > a[m].students ? i : m), 0)} /> : <p className="hx-empty">{t('eh.halaqat.empty')}</p>}
        </section>

        {/* الحضور هذا الأسبوع */}
        <section className="hx-card hx-att">
          <header className="hx-hd"><h2>{t('hx.att.title')}</h2><span className="hx-chip">{t('hx.att.all')}</span></header>
          {wk.total ? (
            <div className="hx-donut">
              <ul className="hx-lg">
                <li><i className="is-ok" /><b className="num">{numFmt.format(wk.present)}</b>{t('hx.att.present')}</li>
                <li><i className="is-warn" /><b className="num">{numFmt.format(wk.excused)}</b>{t('hx.att.excused')}</li>
                <li><i className="is-bad" /><b className="num">{numFmt.format(wk.absent)}</b>{t('hx.att.absent')}</li>
              </ul>
              <Ring parts={[{ v: wk.present, cls: 'is-ok' }, { v: wk.excused, cls: 'is-warn' }, { v: wk.absent, cls: 'is-bad' }]} center={`${wk.rate}%`} sub={t('hx.att.sub')} tone="is-green" />
            </div>
          ) : <p className="hx-empty">{t('hx.empty.att')}</p>}
        </section>

        {/* أحدث الطلاب */}
        <section className="hx-card hx-latest">
          <header className="hx-hd"><h2>{t('hx.latest.title')}</h2>
            <Link className="hx-search" href={`${base}/education/students`}><Icon name="search" size={18} /><span>{t('hx.latest.search')}</span></Link>
            <Link className="hx-more" href={`${base}/education/students`}>{t('hx.viewAll')} <span className="hx-arrow" aria-hidden="true">←</span></Link>
          </header>
          {d.latest.length ? (
            <div className="hx-tw"><table className="hx-tbl">
              <thead><tr><th>{t('hx.col.student')}</th><th>{t('hx.col.halaqa')}</th><th>{t('hx.col.teacher')}</th><th>{t('hx.col.section')}</th><th>{t('hx.col.last')}</th><th>{t('hx.col.status')}</th><th><span className="sr-only">{t('edu.st.actions')}</span></th></tr></thead>
              <tbody>{d.latest.map((s) => (
                <tr key={s.id}>
                  <td data-l={t('hx.col.student')} className="hx-who"><span className="hx-av" aria-hidden="true">{s.name.trim().charAt(0)}</span><Link href={`${base}/education/students/${s.id}`}>{s.name}</Link></td>
                  <td data-l={t('hx.col.halaqa')}>{s.halaqaName ?? '—'}</td>
                  <td data-l={t('hx.col.teacher')}>{s.teacherName ?? '—'}</td>
                  <td data-l={t('hx.col.section')}>{sectionLabel(s.section)}</td>
                  <td data-l={t('hx.col.last')}>{s.lastActivity ? ago(s.lastActivity) : t('hx.noActivity')}</td>
                  <td data-l={t('hx.col.status')}><span className={`hx-pill ${s.status === 'ACTIVE' ? 'is-ok' : 'is-wait'}`}>{t(`status.student.${s.status}`)}</span></td>
                  <td className="hx-act"><Link href={`${base}/education/students/${s.id}`} className="hx-dots" aria-label={t('hx.open', { name: s.name })}><Icon name="more" size={18} /></Link></td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <p className="hx-empty">{t('edu.st.none')}</p>}
        </section>

        {/* أحدث الإشعارات */}
        <section className="hx-card hx-notif">
          <header className="hx-hd"><h2>{t('hx.notif.title')}</h2><Link className="hx-more" href={`${base}/notifications`}>{t('hx.viewAll')} <span className="hx-arrow" aria-hidden="true">←</span></Link></header>
          {inbox.notifications.length ? (
            <ul className="hx-nl">{inbox.notifications.slice(0, 4).map((n) => (
              <li key={n.id}><span className={`hx-ic sm is-${n.type}`}><Icon name={n.type === 'student' ? 'students' : n.type === 'task' ? 'completed' : n.type === 'request' ? 'notes' : n.type === 'member' ? 'users' : 'announcement'} size={18} /></span><span className="hx-nt">{n.title}</span><time>{ago(n.time)}</time></li>
            ))}</ul>
          ) : <p className="hx-empty">{t('hx.notif.none')}</p>}
        </section>

        <MobileActionBar>
          <Link href={primary.href} className="d2-action is-primary"><Icon name={primary.icon} size={20} />{primary.label}</Link>
        </MobileActionBar>
      </div>
    </div>
  );
}

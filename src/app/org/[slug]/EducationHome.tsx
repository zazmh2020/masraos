import Link from 'next/link';
import Icon from '@/components/Icon';
import { MobileActionBar, ProgressSummary, numFmt } from '@/components/dash2/blocks';
import { PercentLines, Ring } from '@/components/dash2/HomeCharts';
import AssistantCard from '@/components/dash2/AssistantCard';
import { getEducationOverview, getHomeDashboard } from '@/lib/dashboard/education';
import type { Actor } from '@/lib/permissions';
import { getT } from '@/lib/i18n/server';
import '@/styles/home-ref.css';

/* ============================================================
   الصفحة الرئيسية لجهة مفعَّل فيها التعليم — المدير والمشرف والموظف.
   التخطيط المعتمد من المالك (28 أكتوبر 2026):
   الترحيب (بانر) + بطاقة التاريخ ← أربعة مؤشرات ← الحلقات النشطة + أداء الطلاب عبر الوقت + تقدم الحفظ
   ← مساعد مسرى + أحدث الأنشطة + التذكيرات. كل رقم من السجلات الفعلية؛ ما لا بيانات له يعرض حالة فارغة صادقة.
   ============================================================ */

export default async function EducationHome({
  org, user, assistantOn,
}: {
  org: { id: string; slug: string; name: string; type: string };
  user: { name: string; role: string };
  canManage: boolean;
  actor: Actor & { id: string };
  assistantOn: boolean;
}) {
  const { t, locale } = await getT();
  const base = `/org/${org.slug}`;
  const [d, ov] = await Promise.all([getHomeDashboard(org.id), getEducationOverview(org.id)]);
  const isStaff = user.role === 'STAFF';
  const loc = locale === 'en' ? 'en' : 'ar-u-nu-latn';
  // eslint-disable-next-line react-hooks/purity -- صفحة خادمية تُرسم عند كل طلب؛ «الآن» مرجع التاريخ والأزمنة النسبية
  const now = new Date(Date.now());
  const weekday = new Intl.DateTimeFormat(loc, { weekday: 'long' }).format(now);
  const greg = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric' }).format(now) + (locale === 'en' ? '' : ' م');
  const hijri = new Intl.DateTimeFormat(locale === 'en' ? 'en-u-ca-islamic-umalqura' : 'ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
  const monthFmt = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const monthShort = new Intl.DateTimeFormat(loc, { month: 'long', timeZone: 'UTC' });
  const rtf = new Intl.RelativeTimeFormat(locale === 'en' ? 'en' : 'ar', { numeric: 'auto' });
  const ago = (at: Date) => {
    const s = Math.round((at.getTime() - now.getTime()) / 1000), a = Math.abs(s);
    if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
    if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
    return rtf.format(Math.round(s / 86400), 'day');
  };
  const when = (at: Date) => {
    const days = Math.floor((Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate()) - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) / 86400000);
    const time = new Intl.DateTimeFormat(loc, { hour: 'numeric', minute: '2-digit' }).format(at);
    if (days === 0) return time;
    if (days === 1) return t('hx.tomorrow');
    if (days < 7) return new Intl.DateTimeFormat(loc, { weekday: 'long' }).format(at);
    return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' }).format(at);
  };
  const firstName = user.name.trim().split(/\s+/)[0];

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

  // مقارنة بالشهر الماضي: نسبة تغيّر العدد، ولنسبة الحضور فرق النقاط — ولا شيء إن لم توجد فترة سابقة
  const pct = (v: number, p: number) => (p ? Math.round(((v - p) / p) * 100) : null);
  const a30 = d.attendance30.now, ap30 = d.attendance30.prev;
  const attPts = a30.rate !== null && ap30.rate !== null ? a30.rate - ap30.rate : null;
  const kpis = [
    { key: 'students', icon: 'students', label: t('hx.kpi.studentsTotal'), value: numFmt.format(d.students.value), delta: pct(d.students.value, d.students.prev), href: `${base}/education/students` },
    { key: 'halaqat', icon: 'quran', label: t('hx.kpi.halaqatActive'), value: numFmt.format(d.halaqat.value), delta: pct(d.halaqat.value, d.halaqat.prev), href: `${base}/education/halaqat` },
    ...(!isStaff ? [{ key: 'teachers', icon: 'users', label: t('hx.kpi.teachers'), value: numFmt.format(d.teachers.value), delta: pct(d.teachers.value, d.teachers.prev), href: `${base}/education/teachers` }] : []),
    { key: 'att', icon: 'target', label: t('hx.kpi.attendanceAvg'), value: a30.rate === null ? '—' : `${a30.rate}%`, delta: attPts, href: `${base}/education/attendance` },
  ];

  const perf = d.monthly.map((m) => ({ label: monthFmt.format(m.month), short: monthShort.format(m.month), values: [m.tests, m.recitation, m.attendance] }));
  const perfHas = perf.filter((p) => p.values.some((v) => v !== null)).length >= 2;
  const cover = d.recitation30.active ? Math.round((d.recitation30.reciters / d.recitation30.active) * 100) : null;
  const withoutRecitation = Math.max(0, d.recitation30.active - d.recitation30.reciters);
  const hp = d.halaqatByPeriod;

  return (
    <div className="org-page is-wide">
      <div className="hx">
        {/* الترحيب */}
        <section className="hx-card hx-banner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/banner-mosque.png" alt="" className="hx-banner-art" width={500} height={268} />
          <div className="hx-banner-tx">
            <h1>{t('hx.hello', { name: firstName })} <span aria-hidden="true">👋</span></h1>
            <p>{org.type === 'MOSQUE' ? t('hx.dua') : t('hx.helloSub', { org: org.name })}</p>
          </div>
        </section>
        <section className="hx-card hx-date">
          <div className="hx-date-tx"><b>{weekday}</b><span>{hijri}</span><span>{greg}</span></div>
          <Link href={`${base}/tasks`} className="hx-cta">{t('hx.myTasks')} <Icon name="forward" size={18} /></Link>
          <Link href={`${base}/events`} className="hx-sq" aria-label={t('hx.events')}><Icon name="events" size={22} /></Link>
        </section>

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
            <Link key={k.key} href={k.href} className="hx-card hx-kpi">
              <span className="hx-kpi-t">
                <span className="hx-kpi-l">{k.label}</span>
                <b className="num">{k.value}</b>
                {k.delta !== null && (
                  <span className="hx-kpi-d"><span className={`hx-delta is-${k.delta > 0 ? 'up' : k.delta < 0 ? 'down' : 'flat'}`}><span aria-hidden="true">{k.delta > 0 ? '↑' : k.delta < 0 ? '↓' : '•'}</span> <bdi dir="ltr" className="num">{Math.abs(k.delta)}%</bdi></span> {t('hx.vsLastMonth')}</span>
                )}
              </span>
              <span className="hx-ic"><Icon name={k.icon} size={26} /></span>
            </Link>
          ))}
        </div>

        {/* الحلقات النشطة */}
        <section className="hx-card hx-halaqat">
          <header className="hx-hd"><h2>{t('hx.halaqat.title')}</h2><Link className="hx-more" href={`${base}/education/halaqat`}>{t('hx.viewAll')}</Link></header>
          {d.halaqat.value ? (
            <div className="hx-stack">
              <Ring parts={[{ v: hp.morning, cls: 'is-brand' }, { v: hp.evening, cls: 'is-mid' }, { v: hp.none, cls: 'is-soft' }]} center={numFmt.format(d.halaqat.value)} sub={t('hx.halaqat.sub')} size={150} />
              <ul className="hx-lg is-rows">
                <li><i className="is-brand" />{t('hx.halaqat.morning')}<b className="num">{numFmt.format(hp.morning)}</b></li>
                <li><i className="is-mid" />{t('hx.halaqat.evening')}<b className="num">{numFmt.format(hp.evening)}</b></li>
                {hp.none > 0 && <li><i className="is-soft" />{t('hx.halaqat.none')}<b className="num">{numFmt.format(hp.none)}</b></li>}
              </ul>
            </div>
          ) : <p className="hx-empty">{t('eh.halaqat.empty')}</p>}
        </section>

        {/* أداء الطلاب عبر الوقت */}
        <section className="hx-card hx-perf">
          <header className="hx-hd hx-hd-sub">
            <span><h2><Icon name="analytics" size={20} className="hx-hd-ic" />{t('hx.perf.title')}</h2><small>{t('hx.perf.sub')}</small></span>
            <span className="hx-chip">{t('hx.perf.range')}</span>
          </header>
          {perfHas ? (
            <PercentLines points={perf} title={t('hx.perf.title')} series={[{ name: t('hx.perf.tests'), cls: 'is-c3' }, { name: t('hx.perf.recitation'), cls: 'is-c2' }, { name: t('hx.perf.attendance'), cls: 'is-c1' }]} />
          ) : <p className="hx-empty">{t('hx.empty.perf')}</p>}
        </section>

        {/* تقدم الحفظ */}
        <section className="hx-card hx-progress">
          <header className="hx-hd"><h2>{t('hx.progress.title')}</h2><Link className="hx-more" href={`${base}/education/memorization`}>{t('hx.viewAll')}</Link></header>
          {cover !== null ? (
            <div className="hx-prog">
              <div className="hx-ptiles">
                <div className="hx-pt"><span className="hx-ic sm"><Icon name="memorization" size={20} /></span><span><b className="num">{numFmt.format(d.quick.news.value)}</b><small>{t('hx.progress.new')}</small></span></div>
                <div className="hx-pt"><span className="hx-ic sm"><Icon name="review" size={20} /></span><span><b className="num">{numFmt.format(d.quick.reviews.value)}</b><small>{t('hx.progress.review')}</small></span></div>
                <div className="hx-pt"><span className="hx-ic sm is-muted"><Icon name="students" size={20} /></span><span><b className="num">{numFmt.format(withoutRecitation)}</b><small>{t('hx.progress.without')}</small></span></div>
              </div>
              <Ring parts={[{ v: d.recitation30.reciters, cls: 'is-brand' }, { v: withoutRecitation, cls: 'is-track' }]} center={`${cover}%`} sub={t('hx.progress.sub')} size={140} />
            </div>
          ) : <p className="hx-empty">{t('edu.st.none')}</p>}
        </section>

        {/* مساعد مسرى */}
        {assistantOn && (
          <AssistantCard
            title={t('hx.assist.title')} greeting={t('hx.assist.greeting')} placeholder={t('hx.assist.placeholder')}
            suggestions={[{ icon: 'analytics', label: t('hx.assist.s1') }, { icon: 'add', label: t('hx.assist.s2') }, { icon: 'users', label: t('hx.assist.s3') }]}
          />
        )}

        {/* أحدث الأنشطة */}
        <section className={`hx-card hx-activity${assistantOn ? '' : ' is-wide'}`}>
          <header className="hx-hd"><h2><Icon name="activities" size={20} className="hx-hd-ic" />{t('hx.activity.title')}</h2><Link className="hx-more" href={`${base}/education/memorization`}>{t('hx.viewAll')}</Link></header>
          {d.activity.length ? (
            <ul className="hx-nl">{d.activity.map((a) => (
              <li key={a.id}>
                <span className={`hx-ic sm ${a.kind === 'attendance' ? 'is-ok' : ''}`}>{a.kind === 'memo' ? <span className="hx-av-t">{a.title.trim().charAt(0)}</span> : <Icon name={a.kind === 'attendance' ? 'check' : 'students'} size={18} />}</span>
                <span className="hx-nt"><b>{a.kind === 'memo' ? t('hx.activity.memo', { name: a.title, v: a.detail ?? '' }) : a.kind === 'student' ? t('hx.activity.student', { name: a.title }) : t('hx.activity.attendance', { halaqa: a.title })}</b>{a.sub && <small>{a.kind === 'attendance' ? t('hx.activity.teacher', { name: a.sub }) : a.sub}</small>}</span>
                <time>{ago(a.at)}</time>
              </li>
            ))}</ul>
          ) : <p className="hx-empty">{t('eh.recent.none')}</p>}
        </section>

        {/* التذكيرات */}
        <section className="hx-card hx-remind">
          <header className="hx-hd"><h2><Icon name="notifications" size={20} className="hx-hd-ic" />{t('hx.remind.title')}</h2><Link className="hx-more" href={`${base}/events`}>{t('hx.viewAll')}</Link></header>
          {d.reminders.length ? (
            <ul className="hx-nl">{d.reminders.map((r) => (
              <li key={r.id}>
                <span className={`hx-dotc ${r.kind === 'event' ? 'is-event' : 'is-task'}`} aria-hidden="true" />
                <span className="hx-ic sm"><Icon name={r.kind === 'event' ? 'events' : 'completed'} size={18} /></span>
                <span className="hx-nt"><b>{r.title}</b><small>{r.sub ?? (r.kind === 'event' ? t('hx.remind.event') : t('hx.remind.task'))}</small></span>
                <time>{when(r.at)}</time>
              </li>
            ))}</ul>
          ) : <p className="hx-empty">{t('hx.remind.none')}</p>}
        </section>

        <MobileActionBar>
          <Link href={primary.href} className="d2-action is-primary"><Icon name={primary.icon} size={20} />{primary.label}</Link>
        </MobileActionBar>
      </div>
    </div>
  );
}

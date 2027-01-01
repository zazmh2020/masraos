import Link from 'next/link';
import Icon from '@/components/Icon';
import { MobileActionBar, ProgressSummary, StatusBadge, numFmt } from '@/components/dash2/blocks';
import Welcome, { Kpi } from '@/components/dash2/Welcome';
import { getTeacherOverview } from '@/lib/dashboard/education';
import { getT } from '@/lib/i18n/server';

/**
 * لوحة المعلّم — مبنية حول مهمته اليومية: أي حلقة تنتظر الحضور؟ من يحتاج متابعة؟
 * ما آخر تسميع؟ (بيانات حلقاته وحدها). الإجراء الأساسي واحد: في بطاقة التاريخ، وثابت أسفل الشاشة على الجوال.
 */
export default async function TeacherDashboard({
  orgId, slug, userId, userName,
}: {
  orgId: string; slug: string; userId: string; userName: string;
}) {
  const { t, locale } = await getT();
  const base = `/org/${slug}`;
  const data = await getTeacherOverview(orgId, userId);
  const dateFmt = new Intl.DateTimeFormat(locale === 'en' ? 'en' : 'ar-u-nu-latn', { day: 'numeric', month: 'short', timeZone: 'UTC' });

  if (!data) {
    return <div className="org-page is-wide"><div className="hx"><Welcome title={t('hx.hello', { name: userName })} sub={t('td.notLinked')} locale={locale} /></div></div>;
  }

  const pending = data.halaqat.filter((h) => h.students > 0 && h.recorded < h.students).length;
  const sub = data.halaqat.length === 0 ? t('d2.t.noHalaqa') : pending === 0 ? t('d2.t.allDone') : t('d2.t.pendingAtt', { n: pending });
  const attLink = `${base}/education/attendance`;
  const recorded = data.today.recorded;

  return (
    <div className="org-page is-wide">
      <div className="hx d2-has-actionbar d2-has-bottomnav">
        <Welcome title={t('hx.hello', { name: data.name })} sub={sub} locale={locale}>
          <Link href={attLink} className="hx-cta hx-desk"><Icon name="attendance" size={18} className="hx-noflip" /> {t('eh.cta.attendance')}</Link>
        </Welcome>

        <div className="hx-kpis">
          <Kpi label={t('eh.stat.attendanceToday')} value={recorded ? `${Math.round((data.today.present / recorded) * 100)}%` : '—'} hint={recorded ? t('eh.att.of', { a: data.today.present, b: recorded }) : t('eh.att.none')} icon={<Icon name="attendance" size={26} />} />
          <Kpi label={t('td.myHalaqat')} value={numFmt.format(data.halaqat.length)} icon={<Icon name="quran" size={26} />} />
          <Kpi label={t('td.totalStudents')} value={numFmt.format(data.students)} icon={<Icon name="students" size={26} />} />
        </div>

        <section className="hx-card hx-w8">
          <header className="hx-hd"><h2><Icon name="quran" size={20} className="hx-hd-ic" />{t('td.myHalaqat')}</h2><Link className="hx-more" href={`${base}/education/my-halaqat`}>{t('hx.viewAll')}</Link></header>
          {data.halaqat.length === 0 ? <p className="hx-empty">{t('td.noHalaqat')}</p> : (
            <ul className="hx-hl">
              {data.halaqat.map((h) => {
                const done = h.students > 0 && h.recorded >= h.students;
                return (
                  <li key={h.id}>
                    <span className="hx-ic"><Icon name="quran" size={24} /></span>
                    <div className="hx-hl-tx">
                      <Link href={`${base}/education/halaqat/${h.id}`}>{h.name}</Link>
                      <small>{numFmt.format(h.students)} {t('d2.students.unit')}{h.schedule ? ` · ${h.schedule}` : ''}</small>
                      {h.students > 0 && <ProgressSummary value={h.recorded} max={h.students} label={t('td.recordedOf', { a: h.recorded, b: h.students })} />}
                    </div>
                    {done ? <StatusBadge tone="green">{t('eh.att.done')}</StatusBadge>
                      : h.students > 0 && <Link className="hx-more hx-hl-go" href={`${attLink}?halaqa=${h.id}`} aria-label={`${t('td.record')} — ${h.name}`}>{t('td.record')}</Link>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="hx-side hx-w4">
          <section className="hx-card">
            <header className="hx-hd"><h2><Icon name="notifications" size={20} className="hx-hd-ic" />{t('eh.followup.title')}</h2></header>
            {data.attention.length === 0 ? <p className="hx-empty">{t('eh.followup.none')}</p> : (
              <ul className="hx-nl">{data.attention.map((a) => (
                <li key={a.id}>
                  <span className="hx-av" aria-hidden="true">{a.name.trim().charAt(0)}</span>
                  <span className="hx-nt"><Link href={`${base}/education/students/${a.id}`}><b>{a.name}</b></Link><small>{t('eh.followup.absent', { n: a.absences })}{a.halaqaName ? ` · ${a.halaqaName}` : ''}</small></span>
                </li>
              ))}</ul>
            )}
          </section>
          <section className="hx-card">
            <header className="hx-hd"><h2><Icon name="memorization" size={20} className="hx-hd-ic" />{t('eh.recent.title')}</h2><Link className="hx-more" href={`${base}/education/memorization`}>{t('hx.viewAll')}</Link></header>
            {data.recent.length === 0 ? <p className="hx-empty">{t('eh.recent.none')}</p> : (
              <ul className="hx-nl">{data.recent.map((r, i) => (
                <li key={i}>
                  <span className="hx-av" aria-hidden="true">{r.name.trim().charAt(0)}</span>
                  <span className="hx-nt"><b>{r.name}</b><small>{r.text ?? (r.pages ? t('dr.pages', { n: r.pages }) : t('eh.recorded'))}</small></span>
                  <time>{dateFmt.format(r.at)}</time>
                </li>
              ))}</ul>
            )}
          </section>
        </div>

        <MobileActionBar>
          <Link href={attLink} className="d2-action is-primary"><Icon name="attendance" size={20} />{t('eh.cta.attendance')}</Link>
        </MobileActionBar>
      </div>
    </div>
  );
}

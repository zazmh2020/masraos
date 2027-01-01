import type { ReactNode } from 'react';
import '@/styles/home-ref.css';

/** رأس الصفحات الرئيسية المعتمد: لوحة الترحيب المرسومة + بطاقة التاريخ (هجري وميلادي) وإجراء واحد. */
export default function Welcome({ title, sub, locale, children }: { title: string; sub: string; locale: string; children?: ReactNode }) {
  const loc = locale === 'en' ? 'en' : 'ar-u-nu-latn';
  const now = new Date();
  const f = (l: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(l, { ...o, timeZone: 'Asia/Riyadh' }).format(now);
  const full = { day: 'numeric', month: 'long', year: 'numeric' } as const;
  return (
    <>
      <section className="hx-card hx-banner">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/banner-mosque.png" alt="" className="hx-banner-art" width={500} height={268} />
        <div className="hx-banner-tx"><h1>{title}</h1><p>{sub}</p></div>
      </section>
      <section className="hx-card hx-date">
        <div className="hx-date-tx">
          <b>{f(loc, { weekday: 'long' })}</b>
          <span>{f(locale === 'en' ? 'en-u-ca-islamic-umalqura' : 'ar-SA-u-ca-islamic-umalqura-nu-latn', full)}</span>
          <span>{f(loc, full)}{locale === 'en' ? '' : ' م'}</span>
        </div>
        {children}
      </section>
    </>
  );
}

/** مؤشر بأيقونة — نفس بطاقة مؤشرات الرئيسية. */
export function Kpi({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: string; icon: ReactNode }) {
  return (
    <div className="hx-card hx-kpi">
      <span className="hx-kpi-t"><span className="hx-kpi-l">{label}</span><b className="num">{value}</b>{hint && <span className="hx-kpi-d">{hint}</span>}</span>
      <span className="hx-ic">{icon}</span>
    </div>
  );
}

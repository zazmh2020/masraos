import LogoMotion from '@/components/LogoMotion';
import SplashDismiss from '@/components/SplashDismiss';
import { BRAND } from '@/lib/brand';
import { getLocale } from '@/lib/i18n/server';
import { SPLASH_KEY } from '@/lib/splash';
import '@/styles/site-splash.css';

/**
 * شاشة تحميل أول فتح للموقع العام: حركة الشعار الرسمي على خلفية داكنة، مرة واحدة في
 * جلسة المتصفح. الشعار الأفقي على الشاشات العريضة (اتجاهه حسب اللغة) والعمودي على الجوال.
 * طبقة فوق المحتوى فلا تحجبه عن محركات البحث. سكربت إخفائها في الجلسة نفسها داخل <head>
 * التخطيط الجذري (src/lib/splash.ts).
 */
export default async function SiteSplash() {
  const locale = await getLocale();
  const label = `${BRAND.ar.corporate} — ${BRAND.en.corporate}`;
  return (
    <>
      <div className="site-splash" id="site-splash" aria-hidden="true">
        <LogoMotion layout={locale === 'ar' ? 'rtl' : 'ltr'} width="min(520px, 80vw)" label={label} motion="slide" className="site-splash-wide" />
        <LogoMotion layout="stacked" width="min(300px, 78vw)" label={label} className="site-splash-narrow" />
      </div>
      <SplashDismiss storageKey={SPLASH_KEY} />
    </>
  );
}

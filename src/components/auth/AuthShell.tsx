'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import BrandLockup from '@/components/BrandLockup';
import LangToggle from '@/components/LangToggle';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import '@/styles/login.css';
import '@/styles/auth.css';

/**
 * غلاف صفحات الدخول وإنشاء الحساب (مرجع المالك، يناير 2027): خلفية داكنة سادة
 * وبطاقة بيضاء واحدة بنصفين — النموذج في بداية السطر ورسمة المسجد والمصحف في نهايته.
 * على الجوال تصير الرسمة شريطًا أعلى النموذج. الاتجاه يتبع لغة الصفحة.
 * wide: بطاقة أعرض قليلًا (نموذج إنشاء الحساب).
 */
export default function AuthShell({ wide = false, children }: { wide?: boolean; children: ReactNode }) {
  const { t, dir } = useLocale();
  return (
    <div className="au-page">
      <div className="au-top">
        <Link href="/" className="au-home">{t('login.home')}</Link>
        <LangToggle />
      </div>

      <main id="main" className="au-main">
        <div className={`lg-card au-card ${wide ? 'su-card' : ''}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="au-art" src="/art/auth-scene.svg" alt="" width={453} height={578} />
          <div className="au-body">
          <Link href="/" className="au-brand">
            <BrandLockup dir={dir} height={42} label={t('brand.corporate')} />
          </Link>
          {children}
          </div>
        </div>
      </main>

      <p className="au-foot">{t('footer.rights')} <Link href="/terms">{t('footer.terms')}</Link></p>
    </div>
  );
}

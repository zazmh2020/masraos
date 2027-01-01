'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import BrandLockup from '@/components/BrandLockup';
import LangToggle from '@/components/LangToggle';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import '@/styles/login.css';
import '@/styles/auth.css';

/**
 * غلاف صفحات الدخول وإنشاء الحساب: خلفية داكنة سادة وبطاقة بيضاء واحدة تحمل النموذج
 * في المنتصف، بلا رسومات (قرار المالك، يناير 2027). الاتجاه يتبع لغة الصفحة.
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
          <Link href="/" className="au-brand">
            <BrandLockup dir={dir} height={42} label={t('brand.corporate')} />
          </Link>
          {children}
        </div>
      </main>

      <p className="au-foot">{t('footer.rights')} <Link href="/terms">{t('footer.terms')}</Link></p>
    </div>
  );
}

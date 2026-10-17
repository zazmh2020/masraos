'use client';

import { useState, useMemo, type FormEvent } from 'react';
import Link from 'next/link';
import Icon from '@/components/Icon';
import { useT } from '@/lib/i18n/LocaleProvider';
import { tenantHost, tenantUrl } from '@/lib/app-domain';
import { SECTORS } from '@/lib/org-types';
import { ORG_MODULES, MODULE_REGISTRY } from '@/lib/modules';

/** يولّد كلمة مرور مؤقتة قوية (أحرف كبيرة/صغيرة + أرقام + رمز) بلا محارف ملتبسة. */
function generatePassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#%&*!?';
  const all = upper + lower + digits + symbols;
  const rnd = (set: string) => set[Math.floor(Math.random() * set.length)];
  const chars = [rnd(upper), rnd(lower), rnd(digits), rnd(symbols)];
  for (let i = chars.length; i < 12; i++) chars.push(rnd(all));
  // خلط بسيط
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/** زر نسخ صغير بجانب قيمة (يعرض حالة "تم النسخ" لثوانٍ). */
function CopyBtn({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="oid-copy"
      aria-label={label}
      onClick={async () => {
        try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1600); } catch { /* تجاهل */ }
      }}
    >
      <Icon name={done ? 'check' : 'copy'} size={16} />
    </button>
  );
}

/** creatableIds: القطاعات المسموح إنشاؤها الآن (يحدّدها الخادم من سجلّ القطاعات). */
export default function NewOrgForm({ creatableIds }: { creatableIds: string[] }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ slug: string; adminEmail: string; adminPassword: string } | null>(null);

  const [orgName, setOrgName] = useState('');
  const [slug, setSlug] = useState('');
  // اختيار القطاع (يُشتقّ منه نوع المؤسسة والأنظمة المُهيَّأة)
  const [sectorId, setSectorId] = useState('QURAN_CENTER');
  const sector = useMemo(() => SECTORS.find((s) => s.id === sectorId) ?? SECTORS[0], [sectorId]);
  const type = sector.type ?? 'ASSOCIATION';
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  // اقتراح slug تلقائي من اسم المؤسسة
  function handleOrgNameChange(value: string) {
    setOrgName(value);
    if (!slug || slug === autoSlug(orgName)) {
      setSlug(autoSlug(value));
    }
  }

  function autoSlug(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      // الأنظمة المعطّلة = كل نظام قابل للتفعيل ليس ضمن الأنظمة المُهيَّأة للقطاع
      const disabledModules = ORG_MODULES.filter((m) => !sector.suggestedModules.includes(m));
      const res = await fetch('/api/admin/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: orgName,
          slug,
          type,
          disabledModules,
          adminName,
          adminEmail,
          adminPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? t('aorg.form.createErr'));
        setBusy(false);
        return;
      }

      setResult({ slug: data.slug, adminEmail, adminPassword });
      setBusy(false);
    } catch {
      setError(t('aorg.form.netErr'));
      setBusy(false);
    }
  }

  if (result) {
    return (
      <div className="success-panel">
        <div className="success-icon">
          <Icon name="completed" size={24} />
        </div>
        <h2>{t('aorg.success.title')}</h2>
        <p>{t('aorg.success.sub')}</p>

        <div className="success-details">
          <div className="detail-row">
            <span className="detail-label">{t('aorg.success.orgLink')}</span>
            <code dir="ltr">{tenantUrl(result.slug)}</code>
            <CopyBtn value={tenantUrl(result.slug)} label={t('aorg.copy')} />
          </div>
          <div className="detail-row">
            <span className="detail-label">{t('aorg.success.loginPage')}</span>
            <code dir="ltr">{tenantUrl(result.slug, '/login')}</code>
            <CopyBtn value={tenantUrl(result.slug, '/login')} label={t('aorg.copy')} />
          </div>
          <div className="detail-row">
            <span className="detail-label">{t('aorg.success.adminEmail')}</span>
            <code dir="ltr">{result.adminEmail}</code>
            <CopyBtn value={result.adminEmail} label={t('aorg.copy')} />
          </div>
          <div className="detail-row">
            <span className="detail-label">{t('aorg.success.tempPassword')}</span>
            <code dir="ltr">{result.adminPassword}</code>
            <CopyBtn value={result.adminPassword} label={t('aorg.copy')} />
          </div>
        </div>
        <p className="success-note">{t('aorg.success.handoffNote')}</p>

        <div className="success-actions">
          <Link href="/admin/organizations" className="btn-admin-primary">
            {t('aorg.success.backToList')}
          </Link>
          <button
            className="btn-admin-outline"
            onClick={() => {
              setResult(null);
              setOrgName(''); setSlug(''); setAdminName(''); setAdminEmail(''); setAdminPassword('');
            }}
          >
            {t('aorg.success.createAnother')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="admin-form">
      {error && <div className="form-error"><span>⚠</span><span>{error}</span></div>}

      <fieldset>
        <legend>{t('aorg.form.orgInfo')}</legend>

        <div className="admin-field">
          <label htmlFor="orgName">{t('aorg.form.orgName')}</label>
          <input
            id="orgName"
            type="text"
            value={orgName}
            onChange={(e) => handleOrgNameChange(e.target.value)}
            placeholder={t('aorg.form.orgNamePh')}
            required
          />
        </div>

        <div className="admin-field">
          <label htmlFor="slug">
            {t('aorg.form.slug')}
            <span className="field-hint">{t('aorg.form.slugHint')}</span>
          </label>
          <input
            id="slug"
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            dir="ltr"
            placeholder="alqoran"
            pattern="[a-z0-9-]+"
            required
          />
          {slug && (
            <div className="field-preview">
              {t('aorg.form.slugPreview')} <code dir="ltr">{tenantHost(slug)}</code>
            </div>
          )}
        </div>

        <div className="admin-field">
          <label>{t('aorg.form.sector')}<span className="field-hint">{t('aorg.form.sectorHint')}</span></label>
          <div className="sector-grid">
            {SECTORS.filter((s) => creatableIds.includes(s.id)).map((s) => {
              const selectable = s.type !== null;
              const selected = s.id === sectorId;
              return (
                <button
                  type="button"
                  key={s.id}
                  className={`sector-card ${selected ? 'is-selected' : ''} ${selectable ? '' : 'is-disabled'}`}
                  onClick={() => selectable && setSectorId(s.id)}
                  disabled={!selectable}
                  aria-pressed={selected}
                >
                  <span className="sector-ic"><Icon name={s.icon} size={20} /></span>
                  <span className="sector-tx">
                    <span className="sector-name">{t(s.labelKey)}</span>
                    <span className="sector-desc">{t(s.descKey)}</span>
                  </span>
                  <span className={`sector-badge st-${s.status}`}>{t(`sector.status.${s.status}`)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="admin-field">
          <span className="field-hint">{t('aorg.form.suggestedModules')}</span>
          <div className="sector-mods">
            {sector.suggestedModules.map((m) => (
              <span key={m} className="sector-mod-chip">
                <Icon name={MODULE_REGISTRY[m].icon} size={14} /> {t(MODULE_REGISTRY[m].labelKey)}
              </span>
            ))}
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend>{t('aorg.form.adminAccount')}</legend>

        <div className="admin-field">
          <label htmlFor="adminName">{t('aorg.form.fullName')}</label>
          <input
            id="adminName"
            type="text"
            value={adminName}
            onChange={(e) => setAdminName(e.target.value)}
            required
          />
        </div>

        <div className="admin-field">
          <label htmlFor="adminEmail">{t('aorg.form.email')}</label>
          <input
            id="adminEmail"
            type="email"
            value={adminEmail}
            onChange={(e) => setAdminEmail(e.target.value)}
            dir="ltr"
            required
          />
        </div>

        <div className="admin-field">
          <label htmlFor="adminPassword">
            {t('aorg.form.tempPassword')}
            <span className="field-hint">{t('aorg.form.tempPasswordHint')}</span>
          </label>
          <div className="admin-field-inline">
            <input
              id="adminPassword"
              type="text"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              dir="ltr"
              minLength={8}
              required
            />
            <button type="button" className="btn-admin-outline btn-gen" onClick={() => setAdminPassword(generatePassword())}>
              {t('aorg.form.genPassword')}
            </button>
          </div>
        </div>
      </fieldset>

      <div className="admin-form-actions">
        <Link href="/admin/organizations" className="btn-admin-outline">{t('shell.cancel')}</Link>
        <button type="submit" className="btn-admin-primary" disabled={busy}>
          {busy ? t('aorg.form.creating') : t('aorg.form.submit')}
        </button>
      </div>
    </form>
  );
}

'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import AuthShell from '@/components/auth/AuthShell';
import Icon from '@/components/Icon';
import { useT } from '@/lib/i18n/LocaleProvider';

export default function LoginPage() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError(t('login.err.empty'));
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, remember }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? t('login.err.failed'));
        setBusy(false);
        return;
      }
      window.location.href = data.redirectTo ?? window.location.origin;
    } catch {
      setError(t('login.err.network'));
      setBusy(false);
    }
  }

  return (
    <AuthShell>

      <div className="lg-head">
        <h1>{t('login.welcome')}</h1>
        <p>{t('login.sub')}</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {error && (
          <div className="lg-error" role="alert">
            <Icon name="alert" size={16} />
            <span>{error}</span>
          </div>
        )}

        <label className="lg-field">
          <span className="lg-label">{t('login.email')}</span>
          <span className="lg-input-wrap has-icon">
          <Icon name="user" size={20} className="lg-field-ic" />
          <input
            type="email" autoComplete="email" placeholder="name@example.com"
            value={email} onChange={(e) => setEmail(e.target.value)}
          />
          </span>
        </label>

        <label className="lg-field">
          <span className="lg-label">{t('login.password')}</span>
          <span className="lg-input-wrap has-icon">
            <Icon name="lock" size={20} className="lg-field-ic" />
            <input
              type={showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••"
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
            <button type="button" className="lg-eye" onClick={() => setShowPw(!showPw)} aria-label={t(showPw ? 'login.hidePw' : 'login.showPw')} aria-pressed={showPw}>
              <Icon name={showPw ? 'hide' : 'view'} size={20} />
            </button>
          </span>
        </label>

        <div className="lg-row">
          <label className="lg-remember">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            {t('login.remember')}
          </label>
          <Link href="/forgot-password" className="lg-forgot">{t('login.forgot')}</Link>
        </div>

        <button className="lg-submit" type="submit" disabled={busy}>
          {!busy && <Icon name="login" size={20} />}
          {busy ? t('login.submitting') : t('login.submit')}
        </button>
      </form>

      <p className="lg-switch">{t('login.noAccount')} <Link href="/signup">{t('login.createAccount')}</Link></p>

    </AuthShell>
  );
}

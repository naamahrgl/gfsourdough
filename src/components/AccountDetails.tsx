import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useTranslations } from '../i18n/utils';
import type { Lang } from '../i18n/config';

interface Props {
  lang: Lang;
  initialName: string;
  email: string;
  contactEmail: string;
}

export default function AccountDetails({ lang, initialName, email, contactEmail }: Props) {
  const t = useTranslations(lang);
  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [pwMsg, setPwMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    const clean = name.trim();
    if (!clean) return setMsg({ text: t('account.nameRequired'), ok: false });
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: clean }),
      });
      if (!res.ok) throw new Error('failed');
      setMsg({ text: t('account.saved'), ok: true });
      // Reload so the greeting and the header show the new name.
      setTimeout(() => window.location.reload(), 600);
    } catch {
      setMsg({ text: t('account.saveError'), ok: false });
    } finally {
      setSaving(false);
    }
  }

  async function changePassword() {
    setPwMsg(null);
    setPwBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/${lang}/reset-password`,
      });
      if (error) throw error;
      setPwMsg({ text: t('account.passwordSent'), ok: true });
    } catch {
      setPwMsg({ text: t('account.saveError'), ok: false });
    } finally {
      setPwBusy(false);
    }
  }

  return (
    <form className="card ac-form" onSubmit={save} noValidate>
      <div className="ac-grid">
        <div className="ac-field">
          <label className="label" htmlFor="acc-name">{t('account.name')}</label>
          <input id="acc-name" className="input" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="ac-field">
          <label className="label" htmlFor="acc-email">{t('account.email')}</label>
          <input id="acc-email" className="input" type="email" value={email} readOnly dir="ltr" style={{ textAlign: 'start' }} />
          <span className="hint">
            {t('account.emailHint')}{' '}
            <a href={`mailto:${contactEmail}`} style={{ textDecoration: 'underline' }}>{contactEmail}</a>
          </span>
        </div>
        <div className="ac-field">
          <span className="label">{t('account.password')}</span>
          <button type="button" className="btn btn-secondary" onClick={changePassword} disabled={pwBusy}>
            {t('account.changePassword')}
          </button>
          {pwMsg && <span className={`ac-msg ${pwMsg.ok ? 'is-ok' : 'is-err'}`} role="status">{pwMsg.text}</span>}
        </div>
      </div>

      <div className="ac-actions">
        <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>{t('account.save')}</button>
        {msg && <span className={`ac-msg ${msg.ok ? 'is-ok' : 'is-err'}`} role="status">{msg.text}</span>}
      </div>
    </form>
  );
}

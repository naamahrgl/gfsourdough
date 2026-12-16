import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { isRtl, type Lang } from '../../i18n/config';
import { getCopy } from './authCopy';
import {
  TextField, PasswordField, FieldError, Icon, isEmail, safeNext, passwordScore, useCountdown, fmtTime,
} from './authUi';

type View = 'login' | 'signup' | 'forgot';
type SentKind = 'reset' | 'magic' | 'confirm';

interface Props {
  lang: Lang;
  view: View;
  google?: boolean; // show "Continue with Google"
  magic?: boolean;  // show "Email me a magic link" (off by default)
}

export default function AuthScreen({ lang, view, google = false, magic = false }: Props) {
  const c = getCopy(lang);
  const dir = isRtl(lang) ? 'rtl' : 'ltr';
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const nextRaw = params.get('next');
  const fallback = `/${lang}/account`;
  const next = safeNext(nextRaw, fallback);
  const nextQuery = nextRaw ? `?next=${encodeURIComponent(next)}` : '';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const callback = `${origin}/${lang}/auth/callback?next=${encodeURIComponent(next)}`;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [terms, setTerms] = useState(false); // required to sign up
  const [newsletter, setNewsletter] = useState(false); // optional, never ticked by default
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | 'main' | 'magic' | 'google'>(null);
  const [sent, setSent] = useState<null | { kind: SentKind; email: string; resend: () => Promise<void> }>(null);

  const score = passwordScore(password);
  const strengthText = c.strength[password.length < 8 ? (password.length === 0 ? 0 : 1) : Math.max(2, score)];

  function emailCheck(): string | null {
    const v = email.trim();
    if (!v) return c.emailRequired;
    if (!isEmail(v)) return c.emailInvalid;
    return null;
  }

  // ---- screens after an email was sent ----
  function showSent(kind: SentKind, to: string, resend: () => Promise<void>) {
    setSent({ kind, email: to, resend });
  }

  // ---- log in ----
  async function onLogin(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const errs: Record<string, string> = {};
    const ec = emailCheck(); if (ec) errs.email = ec;
    if (!password) errs.password = c.passwordRequired;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy('main');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setBusy(null);
      const m = error.message || '';
      setFormError(
        m.includes('Invalid login credentials') ? c.login.invalidCredentials
        : m.includes('Email not confirmed') ? c.login.notConfirmed
        : c.generic
      );
      return;
    }
    window.location.href = next;
  }

  async function sendMagic(to: string) {
    const { error } = await supabase.auth.signInWithOtp({
      email: to,
      options: { emailRedirectTo: callback, shouldCreateUser: false },
    });
    // Don't reveal whether an account exists: only real failures are shown.
    if (error && !/signups? not allowed|not found/i.test(error.message)) throw error;
  }

  async function onMagic() {
    setFormError(null);
    const ec = emailCheck();
    setErrors(ec ? { email: ec } : {});
    if (ec) return;
    setBusy('magic');
    try {
      const to = email.trim();
      await sendMagic(to);
      showSent('magic', to, () => sendMagic(to));
    } catch {
      setFormError(c.generic);
    } finally {
      setBusy(null);
    }
  }

  async function onGoogle() {
    setFormError(null);
    if (view === 'signup' && !terms) { setErrors({ terms: c.signup.agreeRequired }); return; }
    setBusy('google');
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callback } });
    if (error) { setBusy(null); setFormError(c.generic); }
  }

  // ---- sign up ----
  async function onSignup(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const errs: Record<string, string> = {};
    if (!firstName.trim()) errs.name = c.signup.nameRequired;
    const ec = emailCheck(); if (ec) errs.email = ec;
    if (password.length < 8) errs.password = c.signup.tooShort;
    if (!terms) errs.terms = c.signup.agreeRequired;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy('main');
    const to = email.trim();
    const { data, error } = await supabase.auth.signUp({
      email: to,
      password,
      options: { data: { full_name: firstName.trim(), terms_accepted_at: new Date().toISOString() }, emailRedirectTo: callback },
    });
    if (error) {
      setBusy(null);
      const m = error.message || '';
      setFormError(
        m.includes('already registered') ? c.signup.alreadyRegistered
        : m.includes('Password should') ? c.signup.weak
        : c.generic
      );
      return;
    }
    // Existing confirmed address: Supabase returns a user without identities.
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setBusy(null);
      setFormError(c.signup.alreadyRegistered);
      return;
    }
    if (newsletter) {
      fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: to, lang, source: 'signup' }),
      }).catch(() => {});
    }
    if (data.session) { window.location.href = next; return; }
    setBusy(null);
    showSent('confirm', to, async () => {
      const { error: e2 } = await supabase.auth.resend({ type: 'signup', email: to, options: { emailRedirectTo: callback } });
      if (e2) throw e2;
    });
  }

  // ---- forgot password ----
  async function sendReset(to: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(to, { redirectTo: `${origin}/${lang}/reset-password` });
    if (error) throw error;
  }
  async function onForgot(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const ec = emailCheck();
    setErrors(ec ? { email: ec } : {});
    if (ec) return;
    setBusy('main');
    try {
      const to = email.trim();
      await sendReset(to);
      showSent('reset', to, () => sendReset(to));
    } catch {
      setFormError(c.generic);
    } finally {
      setBusy(null);
    }
  }

  if (sent) {
    return <SentScreen lang={lang} sent={sent} onDifferent={() => setSent(null)} />;
  }

  const chevron = <Icon d={dir === 'rtl' ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} size={18} />;

  return (
    <div dir={dir} className="ap-formwrap">
      {view === 'forgot' && (
        <a href={`/${lang}/login${nextQuery}`} className="ap-backlink">{chevron}{c.forgot.backToLogin}</a>
      )}

      {/* ---------------- LOG IN ---------------- */}
      {view === 'login' && (
        <form onSubmit={onLogin} noValidate className="ap-form">
          <div className="ap-intro">
            <h1 className="f-head">{c.login.title}</h1>
            <p>{c.login.sub}</p>
          </div>
          <TextField id="le" label={c.login.email} type="email" value={email} onChange={setEmail} autoComplete="email" error={errors.email} />
          <PasswordField
            id="lp" label={c.login.password} value={password} onChange={setPassword} autoComplete="current-password"
            error={errors.password} show={c.showPassword} hide={c.hidePassword}
            right={<a href={`/${lang}/forgot-password${nextQuery}`} className="ap-forgot">{c.login.forgot}</a>}
          />
          {formError && <FieldError>{formError}</FieldError>}
          <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy !== null}>
            {busy === 'main' ? c.login.submitting : c.login.submit}
          </button>

          {(magic || google) && (
            <>
              <div className="ap-or"><span />{c.or}<span /></div>
              <div className="ap-alt">
                {google && (
                  <button type="button" className="btn btn-secondary btn-block" onClick={onGoogle} disabled={busy !== null}>
                    <span className="f-head" aria-hidden="true" style={{ fontSize: 18 }}>G</span> {c.login.google}
                  </button>
                )}
                {google && (
                  <p className="ap-fine">
                    {c.login.googleAgree} <a href={`/${lang}/terms/`} target="_blank" rel="noopener">{c.signup.terms}</a> {c.signup.agree2} <a href={`/${lang}/privacy/`} target="_blank" rel="noopener">{c.signup.privacy}</a>.
                  </p>
                )}
                {magic && (
                  <button type="button" className="btn btn-secondary btn-block" onClick={onMagic} disabled={busy !== null}>
                    <Icon d="M3 6h18v12H3zM3 7l9 7 9-7" /> {c.login.magic}
                  </button>
                )}
              </div>
            </>
          )}

          <p className="ap-switch">
            {c.login.newHere} <a href={`/${lang}/signup${nextQuery}`}>{c.login.create}</a>
          </p>
        </form>
      )}

      {/* ---------------- SIGN UP ---------------- */}
      {view === 'signup' && (
        <form onSubmit={onSignup} noValidate className="ap-form">
          <div className="ap-intro">
            <h1 className="f-head">{c.signup.title}</h1>
            <p>{c.signup.sub}</p>
          </div>
          <TextField id="sn" label={c.signup.firstName} value={firstName} onChange={setFirstName} autoComplete="given-name" error={errors.name} />
          <TextField id="se" label={c.login.email} type="email" value={email} onChange={setEmail} autoComplete="email" error={errors.email} />
          <PasswordField
            id="sp" label={c.signup.password} value={password} onChange={setPassword} autoComplete="new-password"
            error={errors.password} show={c.showPassword} hide={c.hidePassword}
            strength={{ score: password.length < 8 ? Math.min(score, 1) : score, text: strengthText }}
          />
          <div className="ap-field">
            <label className="ap-check ap-check-plain">
              <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} aria-invalid={!!errors.terms} />
              <span className={`check${terms ? " on" : ""}`} aria-hidden="true">
                {terms && <Icon d="M5 12.5l4.5 4.5L19 7.5" size={16} />}
              </span>
              <span>
                {c.signup.agree1} <a href={`/${lang}/terms/`} target="_blank" rel="noopener">{c.signup.terms}</a> {c.signup.agree2} <a href={`/${lang}/privacy/`} target="_blank" rel="noopener">{c.signup.privacy}</a>
              </span>
            </label>
            {errors.terms && <FieldError>{errors.terms}</FieldError>}
          </div>
          <label className="ap-check">
            <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} />
            <span className={`check${newsletter ? " on" : ""}`} aria-hidden="true">
              {newsletter && <Icon d="M5 12.5l4.5 4.5L19 7.5" size={16} />}
            </span>
            {c.signup.newsletter}
          </label>
          {formError && <FieldError>{formError}</FieldError>}
          <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy !== null}>
            {busy === 'main' ? c.signup.submitting : c.signup.submit}
          </button>
          {google && (
            <>
              <div className="ap-or"><span />{c.or}<span /></div>
              <button type="button" className="btn btn-secondary btn-block" onClick={onGoogle} disabled={busy !== null}>
                <span className="f-head" aria-hidden="true" style={{ fontSize: 18 }}>G</span> {c.login.google}
              </button>
            </>
          )}
          <p className="ap-switch">
            {c.signup.have} <a href={`/${lang}/login${nextQuery}`}>{c.signup.login}</a>
          </p>
        </form>
      )}

      {/* ---------------- FORGOT ---------------- */}
      {view === 'forgot' && (
        <form onSubmit={onForgot} noValidate className="ap-form">
          <div className="ap-intro">
            <h1 className="f-head">{c.forgot.title}</h1>
            <p>{c.forgot.sub}</p>
          </div>
          <TextField id="fe" label={c.login.email} type="email" value={email} onChange={setEmail} autoComplete="email" error={errors.email} />
          {formError && <FieldError>{formError}</FieldError>}
          <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy !== null}>
            {busy === 'main' ? c.forgot.submitting : c.forgot.submit}
          </button>
        </form>
      )}
    </div>
  );
}

// "Check your inbox" screen with a 60 second resend timer.
function SentScreen({
  lang, sent, onDifferent,
}: {
  lang: Lang;
  sent: { kind: SentKind; email: string; resend: () => Promise<void> };
  onDifferent: () => void;
}) {
  const c = getCopy(lang);
  const dir = isRtl(lang) ? 'rtl' : 'ltr';
  const [left, restart] = useCountdown(60);
  const [note, setNote] = useState<string | null>(null);
  const [err, setErr] = useState(false);

  async function resend() {
    setNote(null); setErr(false);
    try {
      await sent.resend();
      restart();
      setNote(c.sent.resent);
    } catch {
      setErr(true);
    }
  }

  const [before, after] = c.sent[sent.kind].split('{email}');

  return (
    <div dir={dir} className="ap-formwrap ap-sent">
      <div className="ap-sent-art">
        <img src="/brand/starter-sticker.png" alt="" />
        <span className="ap-mail"><Icon d="M3 6h18v12H3zM3 7l9 7 9-7" size={20} /></span>
      </div>
      <h1 className="f-head">{c.sent.title}</h1>
      <p className="ap-sent-text">{before}<strong dir="ltr">{sent.email}</strong>{after}</p>
      <button type="button" className="btn btn-block btn-lg ap-resend" disabled={left > 0} onClick={resend}>
        {left > 0 ? c.sent.resendIn.replace('{time}', fmtTime(left)) : c.sent.resend}
      </button>
      {note && <p className="ap-ok" role="status">{note}</p>}
      {err && <FieldError>{c.generic}</FieldError>}
      <p className="ap-fine">
        {c.sent.nothing}{' '}
        <button type="button" className="ap-linkbtn" onClick={onDifferent}>{c.sent.different}</button>.
      </p>
    </div>
  );
}

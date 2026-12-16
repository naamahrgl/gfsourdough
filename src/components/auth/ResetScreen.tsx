import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { isRtl, type Lang } from '../../i18n/config';
import { getCopy } from './authCopy';
import { PasswordField, FieldError, passwordScore } from './authUi';

// Opens from the link in the "reset password" email.
// The Supabase browser client turns the link into a temporary session (PASSWORD_RECOVERY).
export default function ResetScreen({ lang }: { lang: Lang }) {
  const c = getCopy(lang);
  const dir = isRtl(lang) ? 'rtl' : 'ltr';
  const [state, setState] = useState<'checking' | 'ready' | 'expired'>('checking');
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let done = false;
    const ready = () => { if (!done) { done = true; setState('ready'); } };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) ready();
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) ready();
      else setTimeout(() => { if (!done) { done = true; setState('expired'); } }, 1500);
    });
    return () => subscription.unsubscribe();
  }, []);

  const score = passwordScore(pw);
  const strengthText = c.strength[pw.length < 8 ? (pw.length === 0 ? 0 : 1) : Math.max(2, score)];

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const errs: Record<string, string> = {};
    if (pw.length < 8) errs.pw = c.signup.tooShort;
    if (again !== pw) errs.again = c.reset.mismatch;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) {
      setBusy(false);
      setFormError(error.message?.toLowerCase().includes('session') ? c.reset.expired : c.generic);
      return;
    }
    window.location.href = `/${lang}/account`;
  }

  if (state === 'checking') {
    return <div dir={dir} className="ap-formwrap"><p className="ap-sent-text" role="status">{c.reset.checking}</p></div>;
  }

  if (state === 'expired') {
    return (
      <div dir={dir} className="ap-formwrap ap-form">
        <div className="ap-intro">
          <h1 className="f-head">{c.reset.expiredTitle}</h1>
          <p>{c.reset.expired}</p>
        </div>
        <a href={`/${lang}/forgot-password`} className="btn btn-primary btn-lg btn-block">{c.reset.askNew}</a>
      </div>
    );
  }

  return (
    <div dir={dir} className="ap-formwrap">
      <form onSubmit={onSubmit} noValidate className="ap-form">
        <div className="ap-intro">
          <h1 className="f-head">{c.reset.title}</h1>
          <p>{c.reset.sub}</p>
        </div>
        <PasswordField
          id="rp" label={c.reset.newPassword} value={pw} onChange={setPw} autoComplete="new-password"
          error={errors.pw} show={c.showPassword} hide={c.hidePassword}
          strength={{ score: pw.length < 8 ? Math.min(score, 1) : score, text: strengthText }}
        />
        <PasswordField
          id="rr" label={c.reset.repeat} value={again} onChange={setAgain} autoComplete="new-password"
          error={errors.again} show={c.showPassword} hide={c.hidePassword}
        />
        {formError && <FieldError>{formError}</FieldError>}
        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={busy}>
          {busy ? c.reset.submitting : c.reset.submit}
        </button>
      </form>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { isRtl, type Lang } from '../../i18n/config';
import { getCopy } from './authCopy';
import { safeNext } from './authUi';

// Landing page for magic links, Google log in and email confirmation.
// The Supabase browser client exchanges the code in the address for a session; then we continue.
export default function AuthCallback({ lang }: { lang: Lang }) {
  const c = getCopy(lang);
  const dir = isRtl(lang) ? 'rtl' : 'ltr';
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const next = safeNext(q.get('next'), `/${lang}/account`);
    let finished = false;
    const go = () => { if (!finished) { finished = true; window.location.replace(next); } };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) go();
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) go();
      else setTimeout(() => { if (!finished) setFailed(true); }, 2500);
    });
    return () => subscription.unsubscribe();
  }, [lang]);

  return (
    <div dir={dir} className="ap-formwrap ap-form">
      {failed ? (
        <>
          <div className="ap-intro"><p>{c.callback.failed}</p></div>
          <a href={`/${lang}/login`} className="btn btn-primary btn-lg btn-block">{c.callback.toLogin}</a>
        </>
      ) : (
        <p className="ap-sent-text" role="status">{c.callback.working}</p>
      )}
    </div>
  );
}

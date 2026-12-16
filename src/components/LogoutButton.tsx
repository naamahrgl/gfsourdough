import { supabase } from '../lib/supabaseClient';

export default function LogoutButton({ lang, label, className }: { lang: string; label: string; className?: string }) {
  async function logout() {
    await supabase.auth.signOut();
    window.location.href = `/${lang}/`;
  }
  return (
    <button type="button" className={className} onClick={logout}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9" />
      </svg>
      {label}
    </button>
  );
}

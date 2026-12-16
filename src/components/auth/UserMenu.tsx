import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import './auth.css';
import { languages, defaultLang } from '../../i18n/config';

interface UserMenuProps {
  loginHref?: string;
  accountHref?: string;
  accountLabel?: string;
  signOutLabel?: string;
  buttonClassName?: string;
  iconClassName?: string;
}

// Account icon (same style as the cart icon).
const PersonIcon = ({ className }: { className?: string }) => (
  <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1.2-4 4.4-6 8-6s6.8 2 8 6" />
  </svg>
);

/**
 * Header widget: a person-icon button. Signed out -> links straight to
 * /login. Signed in -> opens a small dropdown with the user's name and
 * a sign-out action.
 *
 * buttonClassName/iconClassName let you pass your existing style tokens
 * (e.g. your `cartButton`/`iconButton` classes) so this matches the rest
 * of the header visually.
 */
export function UserMenu({
  loginHref = '/login',
  accountHref = '/account',
  accountLabel = 'Account',
  signOutLabel = 'Sign out',
  buttonClassName,
  iconClassName,
}: UserMenuProps) {
  const { isAuthenticated, profile, user, signOut, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keep the space while loading so the header doesn't jump.
  if (loading) return <span className={buttonClassName} aria-hidden="true" />;

  if (!isAuthenticated) {
    return (
      <a href={loginHref} className={buttonClassName} aria-label={accountLabel}>
        <PersonIcon className={iconClassName} />
      </a>
    );
  }

async function handleSignOut() {
  await signOut();
  const seg = window.location.pathname.split('/')[1];
  const lang = Object.hasOwn(languages, seg) ? seg : defaultLang;
  window.location.href = `/${lang}/`;
}

  const displayName = profile?.full_name || user?.email || '';

  return (
    <div className="user-menu-wrapper" ref={menuRef}>
      <button
        className={buttonClassName}
        aria-label={accountLabel}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <PersonIcon className={iconClassName} />
      </button>

      {open && (
        <div className="user-menu-dropdown" dir={document.documentElement.dir || 'ltr'}>
          <p className="user-menu-name">{displayName}</p>
<a href={accountHref} className="user-menu-signout">{accountLabel}</a>
<button className="user-menu-signout" onClick={handleSignOut}>
  {signOutLabel}
</button>
        </div>
      )}
    </div>
  );
}
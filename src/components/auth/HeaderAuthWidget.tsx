import { AuthProvider } from '../../context/AuthContext';
import { UserMenu } from './UserMenu';

interface HeaderAuthWidgetProps {
  loginHref?: string;
  accountHref?: string;
  accountLabel?: string;
  signOutLabel?: string;
  buttonClassName?: string;
  iconClassName?: string;
}

export default function HeaderAuthWidget({
  loginHref = '/login',
  accountHref = '/account',
  accountLabel = 'Account',
  signOutLabel = 'Sign out',
  buttonClassName,
  iconClassName,
}: HeaderAuthWidgetProps) {
  return (
    <AuthProvider>
      <UserMenu
        loginHref={loginHref}
        accountHref={accountHref}
        accountLabel={accountLabel}
        signOutLabel={signOutLabel}
        buttonClassName={buttonClassName}
        iconClassName={iconClassName}
      />
    </AuthProvider>
  );
}
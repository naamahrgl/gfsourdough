import { useEffect, useState, type ReactNode } from 'react';

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

// Only allow paths on this site, never other websites.
export function safeNext(next: string | null | undefined, fallback: string) {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : fallback;
}

// 0-4. Used for the dots under the password field.
export function passwordScore(pw: string) {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/i.test(pw) && /\d/.test(pw)) s++;
  if (/[^a-z0-9]/i.test(pw) || (/[a-z]/.test(pw) && /[A-Z]/.test(pw))) s++;
  return pw.length < 8 ? Math.min(s, 1) : s;
}

const Icon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
export { Icon };

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <span className="err-msg" id={id} role="alert">
      <Icon d="M12 8v5M12 16.5v.01M12 3a9 9 0 100 18 9 9 0 000-18z" size={16} />
      {children}
    </span>
  );
}

interface FieldProps {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  error?: string | null;
  right?: ReactNode; // e.g. "Forgot password?" link next to the label
  inputMode?: 'email' | 'text';
}

export function TextField({ id, label, type = 'text', value, onChange, autoComplete, error, right, inputMode }: FieldProps) {
  return (
    <div className="ap-field">
      <div className="ap-label-row">
        <label className="label" htmlFor={id}>{label}</label>
        {right}
      </div>
      <input
        id={id}
        className={`input${error ? ' err' : ''}`}
        type={type}
        value={value}
        autoComplete={autoComplete}
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        dir={type === 'email' ? 'ltr' : undefined}
        style={type === 'email' ? { textAlign: 'start' } : undefined}
      />
      {error && <FieldError id={`${id}-err`}>{error}</FieldError>}
    </div>
  );
}

interface PwProps extends Omit<FieldProps, 'type'> {
  show: string;
  hide: string;
  strength?: { score: number; text: string };
}

export function PasswordField({ id, label, value, onChange, autoComplete, error, right, show, hide, strength }: PwProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="ap-field">
      <div className="ap-label-row">
        <label className="label" htmlFor={id}>{label}</label>
        {right}
      </div>
      <span className="ap-pw">
        <input
          id={id}
          className={`input${error ? ' err' : ''}`}
          type={visible ? 'text' : 'password'}
          value={value}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          dir="ltr"
          style={{ textAlign: 'start' }}
        />
        <button type="button" className="ap-eye" onClick={() => setVisible((v) => !v)} aria-label={visible ? hide : show} aria-pressed={visible}>
          {visible
            ? <Icon d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0112 6c5 0 8.5 4.2 9.6 6-0.5.9-1.4 2.2-2.8 3.4M6.5 7.6C4.5 9 3.3 10.8 2.4 12c1.1 1.8 4.6 6 9.6 6 1.5 0 2.9-.4 4.1-1M9.9 10a3 3 0 004.1 4.1" />
            : <Icon d="M2.4 12C3.5 10.2 7 6 12 6s8.5 4.2 9.6 6c-1.1 1.8-4.6 6-9.6 6S3.5 13.8 2.4 12zM12 9a3 3 0 100 6 3 3 0 000-6z" />}
        </button>
      </span>
      {strength && value && (
        <span className="ap-strength" aria-live="polite">
          <span className="ap-dots" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => <i key={n} className={n <= strength.score ? 'on' : ''} />)}
          </span>
          {strength.text}
        </span>
      )}
      {error && <FieldError id={`${id}-err`}>{error}</FieldError>}
    </div>
  );
}

// Counts down from `seconds`. restart() starts again.
export function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return [left, () => setLeft(seconds)] as const;
}

export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

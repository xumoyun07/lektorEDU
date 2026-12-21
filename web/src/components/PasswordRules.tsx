import { IconCheck } from '../icons.tsx';

export function PasswordRules({ value, minLength, label }: { value: string; minLength: number; label: string }) {
  const ok = value.length >= minLength;
  return (
    <ul className="password-rules" aria-label={label}>
      <li className={ok ? 'ok' : ''}>
        {ok ? <IconCheck className="rule-icon" /> : <span className="rule-dot" aria-hidden="true" />}
        <span>{label}</span>
      </li>
    </ul>
  );
}


import { restartAuthAction, resendCodeAction, startAuthAction, completeAuthAction } from './actions';
import { authRequest } from './auth-request';
import { getI18n } from '@/lib/i18n/current';
import { LoginRole } from '@/views/guardian/LoginRole';

export interface AuthPanelProps {
  title?: React.ReactNode;
  subtitle?: string;
  codeTitle?: string;
  submitLabel?: string;
  hint?: string;
  askName?: boolean;
  align?: string;
}

export async function AuthPanel(props: AuthPanelProps) {
  const { m } = await getI18n();
  const {
    title = m.auth.title,
    subtitle = m.auth.subtitle,
    codeTitle = m.auth.codeTitle,
    submitLabel = m.auth.submit,
    hint = m.auth.hint,
    askName = true,
    align = 'center',
  } = props;
  const { step, email, error, resent } = authRequest();

  if (step === 'code') {
    return (
      <div className="sc-auth" data-align={align}>
        <header className="sc-auth__head">
          <h1>{codeTitle}</h1>
          <p>
            {m.auth.sentTo} <b dir="ltr">{email}</b>
          </p>
        </header>

        {resent ? <p className="sc-auth__note">{m.auth.resent}</p> : null}
        {error ? (
          <p className="sc-auth__error" role="alert">
            {error}
          </p>
        ) : null}

        <form action={completeAuthAction}>
          <label className="sc-field">
            <span>{m.auth.code}</span>
            <input
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9٠-٩]*"
              maxLength={8}
              required
              autoFocus
              dir="ltr"
              className="sc-field__code"
            />
          </label>

          {askName ? (
            <label className="sc-field">
              <span>
                {m.auth.name} <em>{m.auth.nameHint}</em>
              </span>
              <input name="fullname" type="text" autoComplete="name" maxLength={60} />
            </label>
          ) : null}

          <button type="submit" className="sc-auth__submit">
            {m.auth.enter}
          </button>
        </form>

        {hint ? <p className="sc-auth__hint">{hint}</p> : null}

        <div className="sc-auth__alt">
          <form action={resendCodeAction}>
            <button type="submit">{m.auth.resend}</button>
          </form>
          <form action={restartAuthAction}>
            <button type="submit">{m.auth.changeEmail}</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="sc-auth" data-align={align}>
      <LoginRole active="student" />
      <header className="sc-auth__head">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </header>

      {error ? (
        <p className="sc-auth__error" role="alert">
          {error}
        </p>
      ) : null}

      <form action={startAuthAction}>
        <label className="sc-field">
          <span>{m.auth.email}</span>
          <input
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            autoFocus
            placeholder="you@example.com"
            dir="ltr"
          />
        </label>

        <button type="submit" className="sc-auth__submit">
          {submitLabel}
        </button>
      </form>
    </div>
  );
}

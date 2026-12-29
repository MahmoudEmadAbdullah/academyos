import { redeemCodeAction } from './actions';
import { getI18n } from '@/lib/i18n/current';

export async function JoinCodeForm({ back, error, joined }: { back: string; error?: string; joined?: string }) {
  const { m } = await getI18n();
  return (
    <form action={redeemCodeAction} className="sc-join">
      <input type="hidden" name="back" value={back} />
      <label className="sc-field">
        <span>{m.auth.joinCode}</span>
        <input
          name="code"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          required
          dir="ltr"
          className="sc-join__input"
          placeholder="ABCD2345"
        />
      </label>
      <button type="submit" className="sc-button">
        {m.auth.joinSubmit}
      </button>
      {joined ? (
        <p className="sc-join__ok" role="status">
          {m.auth.joined(joined)}
        </p>
      ) : null}
      {error ? (
        <p className="sc-auth__error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}

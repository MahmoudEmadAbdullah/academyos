import { saveGuardianAction } from '@/app/account/guardian-actions';
import type { Messages } from '@/lib/i18n';
import type { MyGuardian } from '@/lib/guardian-types';

export function GuardianCard({ m, guardian, error, saved }: { m: Messages; guardian: MyGuardian | null; error: string | null; saved: boolean }) {
  return (
    <section id="guardian" className="sc-share sc-guardian" aria-labelledby="guardian-title">
      <div className="sc-share__copy">
        <h2 id="guardian-title">{m.account.guardianTitle}</h2>
        <p>{m.account.guardianText}</p>
        {guardian?.optOutAt ? <p className="sc-guardian__note">{m.account.guardianOptedOut}</p> : null}
      </div>
      <form action={saveGuardianAction} className="sc-guardian__form">
        <label className="sc-field">
          <span>{m.account.guardianName}</span>
          <input name="name" defaultValue={guardian?.name ?? ''} maxLength={80} autoComplete="off" />
        </label>
        <label className="sc-field">
          <span>{m.account.guardianPhone}</span>
          <input name="phone" defaultValue={guardian?.phone ?? ''} dir="ltr" inputMode="tel" autoComplete="off" />
        </label>
        <label className="sc-field">
          <span>{m.account.guardianEmail}</span>
          <input name="email" type="email" defaultValue={guardian?.email ?? ''} dir="ltr" autoComplete="off" />
        </label>
        <label className="sc-guardian__consent">
          <input type="checkbox" name="consent" />
          <span>{m.account.guardianConsent}</span>
        </label>
        {error ? (
          <p className="sc-exam__alert" role="alert">
            {error}
          </p>
        ) : null}
        {saved && !error ? <p className="sc-guardian__note">{m.account.guardianSaved}</p> : null}
        <button type="submit" className="sc-button">
          {m.account.guardianSave}
        </button>
      </form>
    </section>
  );
}

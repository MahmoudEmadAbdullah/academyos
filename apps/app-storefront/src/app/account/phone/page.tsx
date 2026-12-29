import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { ACCOUNT_LOGIN_SLUG } from '@/lib/routes';
import { readStudent } from '@/lib/student-session';
import { AccountShell } from '../shell';
import { logoutAction, savePhoneAction } from '../actions';
import { pageTitle } from '@/lib/i18n/metadata';
import { getI18n } from '@/lib/i18n/current';

export const generateMetadata = (): Promise<Metadata> => pageTitle('phone');

export const dynamic = 'force-dynamic';

export default async function PhonePage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string }>;
}) {
  const student = await readStudent();
  if (!student) redirect(ACCOUNT_LOGIN_SLUG);
  if (student.phone) redirect('/account');

  const [{ e }, { m }] = await Promise.all([searchParams, getI18n()]);

  return (
    <AccountShell student={student}>
      <section className="sc-account__card">
        <div className="sc-auth" data-align="center">
          <header className="sc-auth__head">
            <h1>{m.auth.phoneTitle}</h1>
            <p>{m.auth.phoneWhy}</p>
          </header>

          {e ? (
            <p className="sc-auth__error" role="alert">
              {e}
            </p>
          ) : null}

          <form action={savePhoneAction}>
            <label className="sc-field">
              <span>{m.auth.phone}</span>
              <input
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={20}
                required
                autoFocus
                placeholder="01xxxxxxxxx"
                dir="ltr"
              />
            </label>

            <button type="submit" className="sc-auth__submit">
              {m.auth.save}
            </button>
          </form>

          <div className="sc-auth__alt">
            <form action={logoutAction}>
              <button type="submit">{m.auth.signOut}</button>
            </form>
          </div>
        </div>
      </section>
    </AccountShell>
  );
}

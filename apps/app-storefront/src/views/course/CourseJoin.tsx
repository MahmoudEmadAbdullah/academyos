import Link from 'next/link';
import { JoinCodeForm } from '@/app/courses/join-code-form';
import { loginHref } from '@/lib/routes';
import type { CourseViewProps } from './model';

export function CourseJoin({ m, signedIn, here, joinError }: Pick<CourseViewProps, 'm' | 'signedIn' | 'here' | 'joinError'>) {
  return (
    <div className="sc-locked">
      <h2 id="plans-title" className="sc-locked__title">
        {m.course.lockedTitle}
      </h2>
      {signedIn ? (
        <>
          <p className="sc-locked__text">
            {m.course.codeHint}
          </p>
          <JoinCodeForm back={here} error={joinError} />
        </>
      ) : (
        <>
          <p className="sc-locked__text">{m.course.signInFirst}</p>
          <Link href={loginHref(here)} className="sc-button">
            {m.course.signIn}
          </Link>
        </>
      )}
    </div>
  );
}

export function CourseJoinNote({
  m,
  signedIn,
  here,
  joinError,
}: Pick<CourseViewProps, 'm' | 'signedIn' | 'here' | 'joinError'>) {
  return signedIn ? (
    <details className="sc-pricing__code" open={Boolean(joinError) || undefined}>
      <summary>{m.course.haveCode}</summary>
      <JoinCodeForm back={here} error={joinError} />
    </details>
  ) : (
    <p className="sc-pricing__note">
      {m.course.haveCode} <Link href={loginHref(here)}>{m.course.signInToAccount}</Link> {m.course.thenType}
    </p>
  );
}

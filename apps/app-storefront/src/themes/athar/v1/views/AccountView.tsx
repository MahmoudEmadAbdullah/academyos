import Link from 'next/link';
import { logoutAction } from '@/app/account/actions';
import { JoinCodeForm } from '@/app/courses/join-code-form';
import { COURSES_SLUG, EXAMS_SLUG, ORDERS_SLUG, PRACTICE_SLUG, courseHref, orderHref } from '@/lib/routes';
import type { AccountViewProps } from '@/views';
import { RECENT_ORDERS } from '@/views/account/model';
import { SafeImage } from '@/components/SafeImage';
import { Media } from '../widgets/_art';
import { ProfileShareCard } from '@/views/account/ProfileShareParts';
import { GuardianCard } from '@/views/account/GuardianParts';
import { AccountFocus } from '@/views/account/FocusParts';

export function AccountView(props: AccountViewProps) {
  const { m, f, student, name, practice, courses, orders, openExams, certificates } = props;
  const first = courses[0];

  return (
    <div className="atr-container ath-me">
      <header className="ath-mehead">
        <span className="ath-mehead__face" aria-hidden="true">
          <SafeImage src={student.avatarUrl} alt="" width={124} height={124} fallback={<b>{name.trim().charAt(0)}</b>} />
        </span>
        <div>
          <h1>{m.account.welcome} {name}</h1>
          <p>
            {student.email ? <span dir="ltr">{student.email}</span> : null}
            <span dir="ltr">{student.phone}</span>
            <span>{m.account.memberSince(f.date(student.joinedAt))}</span>
            {student.studentCode ? (
              <span>
                {m.account.studentCode} <bdi dir="ltr">{student.studentCode}</bdi>
              </span>
            ) : null}
          </p>
        </div>
        <form action={logoutAction}>
          <button type="submit" className="atr-btn atr-btn--ghost atr-btn--sm">
            {m.account.signOut}
          </button>
        </form>
      </header>

      <nav className="ath-metabs" aria-label={m.common.account}>
        <a href="#my-courses" aria-current="page">{m.account.myCourses}</a>
        <Link href={ORDERS_SLUG}>{m.account.recentOrders}</Link>
        <Link href={EXAMS_SLUG}>{m.account.statExams(openExams)}</Link>
        {practice ? <Link href={PRACTICE_SLUG}>{m.practice.title}</Link> : null}
        <Link href={props.scheduleHref}>{m.schedule.title}</Link>
      </nav>

      <AccountFocus m={m} focus={props.focus} buttonClass="atr-btn atr-btn--primary atr-btn--sm" />

      <div className="ath-dash" data-solo>
        <section id="my-courses" className="ath-card ath-dash__main" aria-labelledby="my-courses-title">
          <header className="ath-row">
            <h2 id="my-courses-title">{m.account.myCourses}</h2>
            <Link href={COURSES_SLUG}>{m.account.allCourses}</Link>
          </header>
          {first ? (
            <>
              <Link href={courseHref(first.course.slug)} className="atr-btn atr-btn--primary">
                {m.account.continue}
              </Link>
              {courses.map(({ course, endsAt }) => (
                <Link key={course.scid} href={courseHref(course.slug)} className="ath-dash__course">
                  <span className="ath-cover">
                    <Media src={course.cover} alt="" seed={`course-${course.title}`} width={240} height={200} />
                  </span>
                  <span>
                    <b>{course.title}</b>
                    <small>{m.course.availableUntil(endsAt ? f.date(endsAt) : null)}</small>
                  </span>
                </Link>
              ))}
            </>
          ) : (
            <>
              <p className="ath-muted">{m.account.noCourses}</p>
              <Link href={COURSES_SLUG} className="atr-btn atr-btn--primary">
                {m.account.browse}
              </Link>
            </>
          )}
        </section>
      </div>

      <div className="ath-me__cols">
        <section id="my-certificates" className="ath-card" aria-labelledby="my-certificates-title">
          <h2 id="my-certificates-title">{m.account.myCertificates}</h2>
          {certificates.length ? (
            <ul className="ath-lines">
              {certificates.map((certificate) => (
                <li key={certificate.rawCode}>
                  <Link href={`/certificates/${certificate.rawCode}`}>
                    <b>{certificate.courseTitle}</b>
                    <small>{m.account.issued(f.date(certificate.issuedAt))}</small>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ath-muted">{m.account.noCertificates}</p>
          )}
        </section>

        <section className="ath-card" aria-labelledby="my-orders-title">
          <h2 id="my-orders-title">{m.account.recentOrders}</h2>
          {orders.length ? (
            <ul className="ath-lines">
              {orders.slice(0, RECENT_ORDERS).map((order) => (
                <li key={order.code}>
                  <Link href={orderHref(order.code)}>
                    <b>{order.snapshot.title}</b>
                    <span className="sc-orders__status" data-status={order.status}>
                      {m.orders.status[order.status]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ath-muted">{m.account.noOrders}</p>
          )}
        </section>

        <section className="ath-card" aria-labelledby="join-title">
          <h2 id="join-title">{m.account.haveCode}</h2>
          <JoinCodeForm back="/account" error={props.joinError} joined={props.joinedGroup} />
        </section>
      </div>

      {props.profileShare ? <ProfileShareCard m={m} share={props.profileShare} origin={props.origin} /> : null}
      <GuardianCard m={m} guardian={props.guardian} error={props.guardianError} saved={props.guardianSaved} />
    </div>
  );
}

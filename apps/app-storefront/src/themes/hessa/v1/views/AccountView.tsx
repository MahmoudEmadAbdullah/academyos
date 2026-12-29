import Link from 'next/link';
import { logoutAction } from '@/app/account/actions';
import { JoinCodeForm } from '@/app/courses/join-code-form';
import { COURSES_SLUG, courseHref, orderHref } from '@/lib/routes';
import type { AccountViewProps } from '@/views';
import { RECENT_ORDERS } from '@/views/account/model';
import { SafeImage } from '@/components/SafeImage';
import { Cover, subject } from '../widgets/_art';
import { AcctNav } from './_shell';
import { ProfileShareCard } from '@/views/account/ProfileShareParts';
import { GuardianCard } from '@/views/account/GuardianParts';
import { AccountFocus } from '@/views/account/FocusParts';

export function AccountView(props: AccountViewProps) {
  const { m, f, student, name, practice, courses, orders, certificates } = props;
  const first = courses[0];

  return (
    <div className="hsa-container hsd-acct">
      <AcctNav m={m} active="account" practice={Boolean(practice)}>
        <div className="hsd-acct__me">
          <span className="hsd-acct__face" aria-hidden="true">
            <SafeImage src={student.avatarUrl} alt="" width={92} height={92} fallback={<b>{name.trim().charAt(0)}</b>} />
          </span>
          <div>
            <b>{name}</b>
            <small>{m.account.memberSince(f.date(student.joinedAt))}</small>
          </div>
        </div>
      </AcctNav>

      <div className="hsd-acct__main">
        <header className="hsd-acct__head">
          <h1>
            {m.account.welcome} {name}
          </h1>
          <form action={logoutAction}>
            <button type="submit" className="hsa-btn hsa-btn--ghost hsa-btn--sm">
              {m.account.signOut}
            </button>
          </form>
        </header>
        <p className="hsd-muted">
          {student.email ? <span dir="ltr">{student.email}</span> : null}
          {student.email ? m.common.sep : ''}
          <span dir="ltr">{student.phone}</span>
          {student.studentCode ? (
            <>
              {m.common.sep}
              {m.account.studentCode} <bdi dir="ltr">{student.studentCode}</bdi>
            </>
          ) : null}
        </p>

        <AccountFocus m={m} focus={props.focus} buttonClass="hsa-btn hsa-btn--primary hsa-btn--sm" />

        {first ? (
          <Link href={courseHref(first.course.slug)} className="hsd-resume">
            <span className="hsd-cover">
              <Cover src={first.course.cover} title={first.course.title} sizes="240px" />
            </span>
            <span className="hsd-resume__b">
              <span className="hsd-tag hsd-tag--on">{m.account.continue}</span>
              <b>{first.course.title}</b>
              <small>{m.course.availableUntil(first.endsAt ? f.date(first.endsAt) : null)}</small>
            </span>
          </Link>
        ) : null}

        <section id="my-courses" aria-labelledby="my-courses-title">
          <header className="hsd-row">
            <h2 id="my-courses-title">{m.account.myCourses}</h2>
            <Link href={COURSES_SLUG}>{m.account.allCourses}</Link>
          </header>
          {first ? (
            <div className="hsd-grid hsd-grid--3">
              {courses.map(({ course, endsAt }) => (
                <Link key={course.scid} href={courseHref(course.slug)} className="hsd-course hsd-period" style={subject(course.title)}>
                  <span className="hsd-cover">
                  <Cover src={course.cover} title={course.title} sizes="(max-width: 760px) 90vw, 280px" />
                  </span>
                  <span className="hsd-course__body">
                    <span className="hsd-course__title">{course.title}</span>
                    <span className="hsd-course__meta">{m.course.availableUntil(endsAt ? f.date(endsAt) : null)}</span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="hsd-card">
              <p className="hsd-muted">{m.account.noCourses}</p>
              <Link href={COURSES_SLUG} className="hsa-btn hsa-btn--primary">
                {m.account.browse}
              </Link>
            </div>
          )}
        </section>

      <div className="hsd-me__cols">
        <section id="my-certificates" className="hsd-card" aria-labelledby="my-certificates-title">
          <h2 id="my-certificates-title">{m.account.myCertificates}</h2>
          {certificates.length ? (
            <ul className="hsd-lines">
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
            <p className="hsd-muted">{m.account.noCertificates}</p>
          )}
        </section>

        <section className="hsd-card" aria-labelledby="my-orders-title">
          <h2 id="my-orders-title">{m.account.recentOrders}</h2>
          {orders.length ? (
            <ul className="hsd-lines">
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
            <p className="hsd-muted">{m.account.noOrders}</p>
          )}
        </section>

        <section className="hsd-card" aria-labelledby="join-title">
          <h2 id="join-title">{m.account.haveCode}</h2>
          <JoinCodeForm back="/account" error={props.joinError} joined={props.joinedGroup} />
        </section>
      </div>

      {props.profileShare ? <ProfileShareCard m={m} share={props.profileShare} origin={props.origin} /> : null}
      <GuardianCard m={m} guardian={props.guardian} error={props.guardianError} saved={props.guardianSaved} />
      </div>
    </div>
  );
}

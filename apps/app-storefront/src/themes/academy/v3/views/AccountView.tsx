import Link from 'next/link';
import { JoinCodeForm } from '@/app/courses/join-code-form';
import { COURSES_SLUG, ORDERS_SLUG, courseHref, orderHref } from '@/lib/routes';
import type { AccountViewProps } from '@/views';
import { RECENT_ORDERS } from '@/views/account/model';
import { Media } from '../widgets/_art';
import { Icon } from '../widgets/_icons';
import { Arrow } from '../widgets/_shared';
import { AccountHead, AccountShell } from './_account';
import { ProfileShareCard } from '@/views/account/ProfileShareParts';
import { GuardianCard } from '@/views/account/GuardianParts';
import { AccountFocus } from '@/views/account/FocusParts';

export function AccountView(props: AccountViewProps) {
  const { m, f, student, name, courses, orders, certificates } = props;

  return (
    <AccountShell m={m} active="account">
      <AccountHead
        title={
          <>
            <span className="acd-acct__hello">{m.account.welcome}</span>
            {name}
          </>
        }
        lead={
          <>
            {student.email ? <span dir="ltr">{student.email}</span> : null}
            <span dir="ltr">{student.phone}</span>
            <span>{m.account.memberSince(f.date(student.joinedAt))}</span>
            {student.studentCode ? (
              <span>
                {m.account.studentCode} <bdi dir="ltr">{student.studentCode}</bdi>
              </span>
            ) : null}
          </>
        }
      />

      <AccountFocus m={m} focus={props.focus} buttonClass="acd-btn acd-btn--primary acd-btn--sm" />

      <section id="my-courses" className="acd-acct__section" aria-labelledby="my-courses-title">
        <header className="acd-acct__section-head">
          <h2 id="my-courses-title">{m.account.myCourses}</h2>
          <Link href={COURSES_SLUG} className="acd-link">
            {m.account.allCourses}
            <Arrow size={14} />
          </Link>
        </header>

        {courses.length ? (
          <div className="acd-mycourses">
            {courses.map(({ course, endsAt }) => (
              <Link key={course.scid} href={courseHref(course.slug)} className="acd-mycourse">
                <span className="acd-mycourse__cover">
                  <Media src={course.cover} alt="" seed={`course-${course.title}`} width={480} height={300} />
                </span>
                <span className="acd-mycourse__body">
                  <b>{course.title}</b>
                  <small>{m.course.availableUntil(endsAt ? f.date(endsAt) : null)}</small>
                  <span className="acd-mycourse__go">
                    <Icon name="play" size={14} />
                    {m.account.continue}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="acd-empty">
            <Icon name="book" size={30} />
            <p>{m.account.noCourses}</p>
            <Link href={COURSES_SLUG} className="acd-btn acd-btn--primary">
              {m.account.browse}
            </Link>
          </div>
        )}
      </section>

      {props.profileShare ? <ProfileShareCard m={m} share={props.profileShare} origin={props.origin} /> : null}
      <GuardianCard m={m} guardian={props.guardian} error={props.guardianError} saved={props.guardianSaved} />

      <div className="acd-panels">
        <section id="my-certificates" className="acd-panel" aria-labelledby="my-certificates-title">
          <header className="acd-panel__head">
            <Icon name="award" size={20} />
            <h2 id="my-certificates-title">{m.account.myCertificates}</h2>
          </header>
          {certificates.length ? (
            <ul className="acd-rows">
              {certificates.map((certificate) => (
                <li key={certificate.rawCode}>
                  <Link href={`/certificates/${certificate.rawCode}`} className="acd-row">
                    <span>
                      <b>{certificate.courseTitle}</b>
                      <small>{m.account.issued(f.date(certificate.issuedAt))}</small>
                    </span>
                    <Arrow size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="acd-note">{m.account.noCertificates}</p>
          )}
        </section>

        <section className="acd-panel" aria-labelledby="my-orders-title">
          <header className="acd-panel__head">
            <Icon name="check" size={20} />
            <h2 id="my-orders-title">{m.account.recentOrders}</h2>
            {orders.length ? (
              <Link href={ORDERS_SLUG} className="acd-link">
                {m.account.all}
              </Link>
            ) : null}
          </header>
          {orders.length ? (
            <ul className="acd-rows">
              {orders.slice(0, RECENT_ORDERS).map((order) => (
                <li key={order.code}>
                  <Link href={orderHref(order.code)} className="acd-row">
                    <span>
                      <b>{order.snapshot.title}</b>
                      <small>{f.money(order.snapshot.amountMinor, order.snapshot.currency)}</small>
                    </span>
                    <span className="sc-orders__status" data-status={order.status}>
                      {m.orders.status[order.status]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="acd-note">{m.account.noOrders}</p>
          )}
        </section>

        <section className="acd-panel" aria-labelledby="join-title">
          <header className="acd-panel__head">
            <Icon name="lock" size={20} />
            <h2 id="join-title">{m.account.haveCode}</h2>
          </header>
          <JoinCodeForm back="/account" error={props.joinError} joined={props.joinedGroup} />
        </section>
      </div>
    </AccountShell>
  );
}

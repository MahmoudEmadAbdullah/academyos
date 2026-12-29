import Link from 'next/link';
import { logoutAction } from '@/app/account/actions';
import { JoinCodeForm } from '@/app/courses/join-code-form';
import { SafeImage } from '@/components/SafeImage';
import { COURSES_SLUG, ORDERS_SLUG, courseHref, orderHref } from '@/lib/routes';
import type { AccountViewProps } from '@/views';
import { RECENT_ORDERS } from '@/views/account/model';
import { Seal } from '../widgets/Hero';
import { Play } from '../widgets/_shared';
import { ProfileShareCard } from '@/views/account/ProfileShareParts';
import { GuardianCard } from '@/views/account/GuardianParts';
import { AccountFocus } from '@/views/account/FocusParts';

export function AccountView(props: AccountViewProps) {
  const { m, f, student, name, courses, orders, certificates } = props;

  return (
    <div className="adw-me">
      <header className="adw-me__hero">
        <div className="adw-container">
          <div className="adw-me__top">
            <div>
              <p className="adw-me__hello">{m.account.welcome}</p>
              <h1 className="adw-me__name">{name}</h1>
              <p className="adw-me__meta">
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
              <button type="submit" className="adw-btn adw-btn--ghost adw-btn--sm">
                {m.account.signOut}
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="adw-container adw-me__body">
        <AccountFocus m={m} focus={props.focus} buttonClass="adw-btn adw-btn--primary adw-btn--sm" />

        <section id="my-courses" aria-labelledby="my-courses-title">
          <header className="adw-me__head">
            <h2 id="my-courses-title">{m.account.myCourses}</h2>
            <Link href={COURSES_SLUG}>{m.account.allCourses}</Link>
          </header>

          {courses.length ? (
            <div className="adw-rail adw-rail--posters">
              <div className="adw-rail__track">
                {courses.map(({ course, endsAt }) => (
                  <Link key={course.scid} href={courseHref(course.slug)} className="adw-poster">
                    <SafeImage src={course.cover} alt="" width={520} height={736} className="adw-poster__image" fallback={null} />
                    <div className="adw-poster__tags">
                      <span />
                      <span className="adw-tag adw-tag--gold">
                        <Play size={10} />
                        {m.account.continue}
                      </span>
                    </div>
                    <h3 className="adw-poster__title">{course.title}</h3>
                    <p className="adw-poster__by">{m.course.availableUntil(endsAt ? f.date(endsAt) : null)}</p>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="adw-me__empty">
              <p>{m.account.noCourses}</p>
              <Link href={COURSES_SLUG} className="adw-btn adw-btn--primary">
                {m.account.browse}
              </Link>
            </div>
          )}
        </section>

        <div className="adw-me__cols">
          <section id="my-certificates" className="adw-me__panel" aria-labelledby="my-certificates-title">
            <header className="adw-me__head">
              <h2 id="my-certificates-title">{m.account.myCertificates}</h2>
            </header>
            {certificates.length ? (
              <ul className="adw-me__list">
                {certificates.map((certificate) => (
                  <li key={certificate.rawCode}>
                    <Link href={`/certificates/${certificate.rawCode}`} className="adw-me__row">
                      <Seal size={26} />
                      <span>
                        <b>{certificate.courseTitle}</b>
                        <small>{m.account.issued(f.date(certificate.issuedAt))}</small>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="adw-me__muted">{m.account.noCertificates}</p>
            )}
          </section>

          <section className="adw-me__panel" aria-labelledby="my-orders-title">
            <header className="adw-me__head">
              <h2 id="my-orders-title">{m.account.recentOrders}</h2>
              {orders.length ? <Link href={ORDERS_SLUG}>{m.account.all}</Link> : null}
            </header>
            {orders.length ? (
              <ul className="adw-me__list">
                {orders.slice(0, RECENT_ORDERS).map((order) => (
                  <li key={order.code}>
                    <Link href={orderHref(order.code)} className="adw-me__row">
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
              <p className="adw-me__muted">{m.account.noOrders}</p>
            )}
          </section>

          <section className="adw-me__panel" aria-labelledby="join-title">
            <header className="adw-me__head">
              <h2 id="join-title">{m.account.haveCode}</h2>
            </header>
            <JoinCodeForm back="/account" error={props.joinError} joined={props.joinedGroup} />
          </section>
        </div>

        {props.profileShare ? <ProfileShareCard m={m} share={props.profileShare} origin={props.origin} /> : null}
      <GuardianCard m={m} guardian={props.guardian} error={props.guardianError} saved={props.guardianSaved} />
      </div>
    </div>
  );
}

import { CrumbTrail } from '@/views/catalog/CategoryParts';
import { CourseInstructors, CourseSchedule } from '@/views/course/InstructorParts';
import Link from 'next/link';
import { BuyBar } from '@/app/courses/buy-bar';
import { ClaimCertificate } from '@/app/courses/claim-certificate';
import { OfferList } from '@/app/courses/offer-list';
import { OutlineList } from '@/app/courses/outline-list';
import { FormattedText, excerpt } from '@/components/FormattedText';
import { COURSES_SLUG, lessonHref } from '@/lib/routes';
import type { CourseViewProps } from '@/views';
import { CourseExams } from '@/views/course/CourseExams';
import { CourseJoin, CourseJoinNote } from '@/views/course/CourseJoin';
import { Media } from '../widgets/_art';
import { SaleCountdown } from '@/components/SaleCountdown';
import { AdwaaReviews } from './_reviews';

export function CourseView(props: CourseViewProps) {
  const { m, f, course, locked, access, store, fromPrice, progress, percent, started, resume, preview, duration, lessonsCount } = props;
  const finished = Boolean(progress?.completion.finished);

  return (
    <div className="ath-page">
      <header className="ath-chero">
        <div className="atr-container">
          <nav className="ath-crumb" aria-label={m.common.breadcrumb}>
            <Link href={COURSES_SLUG}>{m.common.courses}</Link> / <CrumbTrail crumbs={props.crumbs} separator=" / " /><span>{course.title}</span>
          </nav>
          <h1>{course.title}</h1>
          {course.description ? <p>{excerpt(course.description)}</p> : null}
          <ul className="ath-facts">
            {course.rating.average !== null ? (
              <li>
                <a href="#reviews">
                  ★ {f.number(course.rating.average)} ({m.reviews.count(course.rating.count)})
                </a>
              </li>
            ) : null}
            <li>{m.common.lessons(lessonsCount)}</li>
            {duration ? <li>{duration}</li> : null}
            {course.certificate ? <li>{m.course.certificate}</li> : null}
          </ul>
        </div>
      </header>

      <div className="atr-container ath-cbody">
        <div className="ath-cmain">
          {course.description ? (
            <section className="ath-card" aria-labelledby="about-title">
              <h2 id="about-title">{m.course.about}</h2>
              <FormattedText text={course.description} className="atr-prose" />
            </section>
          ) : null}

          <CourseInstructors instructors={props.instructors} m={m} />

          <CourseSchedule slots={props.schedule} m={m} locale={props.locale} />

          <CourseExams exams={props.exams} m={m} />

          {props.certificate ? (
            <ClaimCertificate courseSlug={course.slug} issuedCode={props.certificate.issuedCode} defaultNameAr={props.certificate.defaultNameAr} />
          ) : null}

          {locked ? (
            <section id="plans" className="sc-pricing ath-card" aria-labelledby="plans-title">
              {store ? (
                <>
                  <header className="sc-pricing__head">
                    <h2 id="plans-title">{store.offers.length > 1 ? m.course.pickPlan : m.course.subscribe}</h2>
                    <p>{m.course.payOnce}</p>
                  </header>
                  <OfferList offers={store.offers} currency={store.currency} courseSlug={course.slug} lessons={lessonsCount} certificate={course.certificate} />
                  <CourseJoinNote m={m} signedIn={props.signedIn} here={props.here} joinError={props.joinError} />
                </>
              ) : (
                <CourseJoin m={m} signedIn={props.signedIn} here={props.here} joinError={props.joinError} />
              )}
            </section>
          ) : null}

          <section className="sc-course__outline ath-card" aria-labelledby="outline-title">
            <header className="sc-course__outline-head">
              <h2 id="outline-title">{m.course.outline}</h2>
              <p>
                {m.common.lessons(lessonsCount)}
                {duration ? `${m.common.sep}${duration}` : ''}
                {locked && preview ? `${m.common.sep}${m.course.previewHint}` : ''}
              </p>
            </header>
            <OutlineList nodes={props.outline} courseSlug={course.slug} completed={props.doneIds} locked={locked} />
          </section>

          <AdwaaReviews {...props} />
        </div>

        <aside className="ath-buy" aria-label={m.course.enrollLabel}>
          <div className="ath-cover">
            <Media src={course.cover} alt="" seed={`course-${course.title}`} width={720} height={495} priority sizes="(max-width: 1080px) 100vw, 380px" />
            {props.fromSale ? <span className="ath-pill">{m.sale.badge}</span> : null}
          </div>
          <div className="ath-buy__in">
            {!locked ? (
              <>
                {progress && progress.completion.total > 0 && started ? (
                  <div>
                    <p className="ath-row">
                      <span>
                        {finished ? m.course.finishedPlain : m.course.completedOfLabel(progress.completion.completed, m.common.lessons(progress.completion.total))}
                      </span>
                      <b>{m.common.percent(percent)}</b>
                    </p>
                    <span className="ath-bar" aria-hidden="true">
                      <i style={{ inlineSize: `${percent}%` }} />
                    </span>
                  </div>
                ) : (
                  <p className="ath-buy__lead">{props.paid ? m.course.availableToYou : m.course.freeForAll}</p>
                )}
                {resume ? (
                  <Link href={lessonHref(course.slug, resume._id)} className="atr-btn atr-btn--primary ath-block">
                    {started ? (finished ? m.course.review : m.course.resume) : m.course.start}
                  </Link>
                ) : null}
                {access?.allowed ? (
                  <p className="ath-buy__note" role="status">
                    {props.joinedGroup ? m.course.joined(props.joinedGroup) : ''}
                    {m.course.available(access.endsAt ? f.date(access.endsAt) : null)}
                  </p>
                ) : null}
              </>
            ) : (
              <>
                {fromPrice ? (
                  <div data-sale={props.fromSale ? '' : undefined}>
                    <p className="ath-buy__price">
                      {fromPrice}
                      {props.fromSale ? <s>{props.fromSale.was}</s> : null}
                    </p>
                    {props.fromSale ? <SaleCountdown endsAt={props.fromSale.endsAt} /> : null}
                  </div>
                ) : (
                  <p className="ath-buy__lead">{m.course.joinByCode}</p>
                )}
                <a href="#plans" className="atr-btn atr-btn--primary ath-block">
                  {fromPrice ? m.course.showPlans : m.course.howToJoin}
                </a>
                {preview ? (
                  <Link href={lessonHref(course.slug, preview._id)} className="atr-btn atr-btn--ghost ath-block">
                    {m.course.tryFree}
                  </Link>
                ) : null}
              </>
            )}
            <ul className="ath-checks">
              <li>{m.common.lessons(lessonsCount)}</li>
              {duration ? <li>{duration}</li> : null}
              {course.certificate ? <li>{m.course.certificate}</li> : null}
            </ul>
          </div>
        </aside>
      </div>

      {locked && fromPrice ? <BuyBar from={fromPrice} target="plans" /> : null}
    </div>
  );
}

import { CrumbTrail } from '@/views/catalog/CategoryParts';
import { CourseInstructors, CourseSchedule } from '@/views/course/InstructorParts';
import Link from 'next/link';
import { BuyBar } from '@/app/courses/buy-bar';
import { ClaimCertificate } from '@/app/courses/claim-certificate';
import { OfferList } from '@/app/courses/offer-list';
import { OutlineList } from '@/app/courses/outline-list';
import { FormattedText, excerpt } from '@/components/FormattedText';
import { SafeImage } from '@/components/SafeImage';
import { COURSES_SLUG, lessonHref } from '@/lib/routes';
import type { CourseViewProps } from '@/views';
import { CourseExams } from '@/views/course/CourseExams';
import { CourseJoin, CourseJoinNote } from '@/views/course/CourseJoin';
import { Seal } from '../widgets/Hero';
import { Eyebrow, Play } from '../widgets/_shared';
import { SaleCountdown } from '@/components/SaleCountdown';
import { Stars } from '@/views/course/ReviewParts';
import { AdwaaReviews } from './_reviews';

export function CourseView(props: CourseViewProps) {
  const { m, f, course, locked, access, store, fromPrice, progress, percent, started, resume, preview, duration, lessonsCount } = props;
  const finished = Boolean(progress?.completion.finished);

  return (
    <div className="adw-course">
      <header className="adw-chero">
        <div className="adw-container adw-chero__inner" data-cover={course.cover ? '' : undefined}>
          <div className="adw-chero__copy">
            <nav className="adw-chero__crumbs" aria-label={m.common.breadcrumb}>
              <Link href={COURSES_SLUG}>{m.common.courses}</Link>
              <span aria-hidden="true">/</span>
              <CrumbTrail crumbs={props.crumbs} separator={<span aria-hidden="true">/</span>} />
              <span>{course.title}</span>
            </nav>

            <Eyebrow>{props.paid ? m.course.eyebrowPaid : m.course.eyebrowFree}</Eyebrow>
            <h1 className="adw-chero__title">{course.title}</h1>
            {course.description ? <p className="adw-chero__desc">{excerpt(course.description)}</p> : null}

            <ul className="adw-chero__facts">
              <li>
                <b>{m.common.lessons(lessonsCount)}</b>
              </li>
              {duration ? <li>{duration}</li> : null}
              {course.certificate ? <li>{m.course.certificate}</li> : null}
              {course.rating.average !== null ? (
                <li className="adw-chero__rating">
                  <a href="#reviews">
                    <Stars value={course.rating.average} m={m} size="sm" />
                    <b>{f.number(course.rating.average)}</b>
                    <span>{m.reviews.count(course.rating.count)}</span>
                  </a>
                </li>
              ) : null}
            </ul>
          </div>

          {course.cover ? (
            <div className="adw-chero__cover">
              <SafeImage src={course.cover} alt="" width={1200} height={750} fallback={null} priority />
            </div>
          ) : null}
        </div>
      </header>

      <div className="adw-container adw-course__grid">
        <aside className="adw-ticket" aria-label={m.course.enrollLabel}>
          {!locked ? (
            <>
              {progress && progress.completion.total > 0 && started ? (
                <div className="adw-ticket__progress">
                  <p className="adw-ticket__percent">
                    <b>{m.common.percent(percent)}</b>
                    <span>
                      {finished
                        ? m.course.finishedPlain
                        : m.course.completedOfLabel(progress.completion.completed, m.common.lessons(progress.completion.total))}
                    </span>
                  </p>
                  <div
                    className="sc-progress__bar"
                    role="progressbar"
                    aria-valuenow={progress.completion.completed}
                    aria-valuemin={0}
                    aria-valuemax={progress.completion.total}
                    aria-label={m.course.progressLabel}
                  >
                    <span style={{ inlineSize: `${percent}%` }} />
                  </div>
                </div>
              ) : (
                <p className="adw-ticket__lead">{props.paid ? m.course.availableToYou : m.course.freeForAll}</p>
              )}

              {resume ? (
                <Link href={lessonHref(course.slug, resume._id)} className="adw-btn adw-btn--primary adw-ticket__cta">
                  <Play />
                  {started ? (finished ? m.course.review : m.course.resume) : m.course.start}
                </Link>
              ) : null}

              {access?.allowed ? (
                <p className="adw-ticket__note" role="status">
                  {props.joinedGroup ? m.course.joined(props.joinedGroup) : ''}
                  {m.course.available(access.endsAt ? f.date(access.endsAt) : null)}
                </p>
              ) : null}
            </>
          ) : (
            <>
              {fromPrice ? (
                <div className="adw-ticket__pricing" data-sale={props.fromSale ? '' : undefined}>
                  {props.fromSale ? <p className="sc-sale-badge">{m.sale.badge}</p> : null}
                  <p className="adw-ticket__price">
                    <span>{m.course.from}</span>
                    <b>{fromPrice}</b>
                  </p>
                  {props.fromSale ? (
                    <>
                      <p className="sc-sale-was">
                        <span>{m.sale.was}</span> <s>{props.fromSale.was}</s>
                      </p>
                      <SaleCountdown endsAt={props.fromSale.endsAt} />
                    </>
                  ) : null}
                </div>
              ) : (
                <p className="adw-ticket__lead">{m.course.joinByCode}</p>
              )}
              <a href="#plans" className="adw-btn adw-btn--primary adw-ticket__cta">
                {fromPrice ? m.course.showPlans : m.course.howToJoin}
              </a>
              {preview ? (
                <Link href={lessonHref(course.slug, preview._id)} className="adw-btn adw-btn--ghost adw-ticket__cta">
                  <span className="adw-btn__play">
                    <Play size={12} />
                  </span>
                  {m.course.tryFree}
                </Link>
              ) : null}
            </>
          )}

          <ul className="adw-ticket__list">
            <li>
              <span>{m.course.lessonsLabel}</span>
              <b>{f.number(lessonsCount)}</b>
            </li>
            {duration ? (
              <li>
                <span>{m.course.durationLabel}</span>
                <b>{duration}</b>
              </li>
            ) : null}
            {course.certificate ? (
              <li>
                <span>{m.course.certificateLabel}</span>
                <b className="adw-ticket__seal">
                  <Seal size={18} />
                  {m.course.onCompletion}
                </b>
              </li>
            ) : null}
          </ul>
        </aside>

        <div className="adw-course__main">
          {course.description ? (
            <section className="adw-course__about" aria-labelledby="about-title">
              <h2 id="about-title">{m.course.about}</h2>
              <FormattedText text={course.description} className="adw-prose" />
            </section>
          ) : null}

          <CourseInstructors instructors={props.instructors} m={m} />

          <CourseSchedule slots={props.schedule} m={m} locale={props.locale} />

          <CourseExams exams={props.exams} m={m} />

          {props.certificate ? (
            <ClaimCertificate courseSlug={course.slug} issuedCode={props.certificate.issuedCode} defaultNameAr={props.certificate.defaultNameAr} />
          ) : null}

          {locked ? (
            <section id="plans" className="sc-pricing adw-course__plans" aria-labelledby="plans-title">
              {store ? (
                <>
                  <header className="sc-pricing__head">
                    <h2 id="plans-title">{store.offers.length > 1 ? m.course.pickPlan : m.course.subscribe}</h2>
                    <p>{m.course.payOnce}</p>
                  </header>
                  <OfferList
                    offers={store.offers}
                    currency={store.currency}
                    courseSlug={course.slug}
                    lessons={lessonsCount}
                    certificate={course.certificate}
                  />
                  <CourseJoinNote m={m} signedIn={props.signedIn} here={props.here} joinError={props.joinError} />
                </>
              ) : (
                <CourseJoin m={m} signedIn={props.signedIn} here={props.here} joinError={props.joinError} />
              )}
            </section>
          ) : null}

          <section className="sc-course__outline" aria-labelledby="outline-title">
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
      </div>

      {locked && fromPrice ? <BuyBar from={fromPrice} target="plans" /> : null}
    </div>
  );
}

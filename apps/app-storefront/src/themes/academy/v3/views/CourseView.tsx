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
import { Icon } from '../widgets/_icons';
import { Eyebrow } from '../widgets/_shared';
import { SaleCountdown } from '@/components/SaleCountdown';
import { Stars } from '@/views/course/ReviewParts';
import { AcademyReviews } from './_reviews';

export function CourseView(props: CourseViewProps) {
  const { m, f, course, locked, access, store, fromPrice, progress, percent, started, resume, preview, duration, lessonsCount } = props;
  const finished = Boolean(progress?.completion.finished);

  return (
    <div className="acd-cpage">
      <header className="acd-ctop">
        <div className="acd-ctop__paper" aria-hidden="true" />
        <div className="acd-glow acd-ctop__glow" aria-hidden="true" />
        <div className="acd-container acd-ctop__inner">
          <div className="acd-ctop__copy">
            <nav className="acd-crumbs" aria-label={m.common.breadcrumb}>
              <Link href="/">{m.theme.navHome}</Link>
              <Icon name="chevron" size={13} />
              <Link href={COURSES_SLUG}>{m.common.courses}</Link>
              <Icon name="chevron" size={13} />
              <CrumbTrail crumbs={props.crumbs} separator={<Icon name="chevron" size={13} />} />
              <span>{course.title}</span>
            </nav>
            <Eyebrow>{props.paid ? m.course.eyebrowPaid : m.course.eyebrowFree}</Eyebrow>
            <h1 className="acd-ctop__title">{course.title}</h1>
            {course.description ? <p className="acd-ctop__desc">{excerpt(course.description)}</p> : null}
            <ul className="acd-ctop__facts">
              <li>
                <Icon name="book" size={16} />
                {m.common.lessons(lessonsCount)}
              </li>
              {duration ? (
                <li>
                  <Icon name="clock" size={16} />
                  {duration}
                </li>
              ) : null}
              {course.certificate ? (
                <li>
                  <Icon name="award" size={16} />
                  {m.course.certificate}
                </li>
              ) : null}
              {course.rating.average !== null ? (
                <li className="acd-ctop__rating">
                  <a href="#reviews">
                    <Stars value={course.rating.average} m={m} size="sm" />
                    <b>{f.number(course.rating.average)}</b>
                    <span>({m.reviews.count(course.rating.count)})</span>
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      </header>

      <div className="acd-container acd-cbody">
        <aside className="acd-buy" aria-label={m.course.enrollLabel}>
          <div className="acd-buy__cover">
            <Media src={course.cover} alt="" seed={`course-${course.title}`} width={800} height={500} priority />
          </div>

          <div className="acd-buy__in">
            {!locked ? (
              <>
                {progress && progress.completion.total > 0 && started ? (
                  <div className="acd-buy__progress">
                    <p>
                      <b>{m.common.percent(percent)}</b>
                      <span>
                        {finished
                          ? m.course.finishedPlain
                          : m.course.completedOfLabel(progress.completion.completed, m.common.lessons(progress.completion.total))}
                      </span>
                    </p>
                    <div
                      className="acd-bar"
                      role="progressbar"
                      aria-valuenow={progress.completion.completed}
                      aria-valuemin={0}
                      aria-valuemax={progress.completion.total}
                      aria-label={m.course.progressLabel}
                    >
                      <i style={{ inlineSize: `${percent}%` }} />
                    </div>
                  </div>
                ) : (
                  <p className="acd-buy__lead">{props.paid ? m.course.availableToYou : m.course.freeForAll}</p>
                )}

                {resume ? (
                  <Link href={lessonHref(course.slug, resume._id)} className="acd-btn acd-btn--primary acd-btn--block">
                    <Icon name="play" size={16} />
                    {started ? (finished ? m.course.review : m.course.resume) : m.course.start}
                  </Link>
                ) : null}

                {access?.allowed ? (
                  <p className="acd-buy__note" role="status">
                    {props.joinedGroup ? m.course.joined(props.joinedGroup) : ''}
                    {m.course.available(access.endsAt ? f.date(access.endsAt) : null)}
                  </p>
                ) : null}
              </>
            ) : (
              <>
                {fromPrice ? (
                  <div className="acd-buy__pricing" data-sale={props.fromSale ? '' : undefined}>
                    {props.fromSale ? <p className="sc-sale-badge">{m.sale.badge}</p> : null}
                    <p className="acd-buy__price">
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
                  <p className="acd-buy__lead">{m.course.joinByCode}</p>
                )}
                <a href="#plans" className="acd-btn acd-btn--primary acd-btn--block">
                  {fromPrice ? m.course.showPlans : m.course.howToJoin}
                </a>
                {preview ? (
                  <Link href={lessonHref(course.slug, preview._id)} className="acd-btn acd-btn--ghost acd-btn--block">
                    <Icon name="play" size={15} />
                    {m.course.tryFree}
                  </Link>
                ) : null}
              </>
            )}

            <ul className="acd-buy__list">
              <li>
                <Icon name="book" size={17} />
                <span>{m.course.lessonsLabel}</span>
                <b>{f.number(lessonsCount)}</b>
              </li>
              {duration ? (
                <li>
                  <Icon name="clock" size={17} />
                  <span>{m.course.durationLabel}</span>
                  <b>{duration}</b>
                </li>
              ) : null}
              {course.certificate ? (
                <li>
                  <Icon name="award" size={17} />
                  <span>{m.course.certificateLabel}</span>
                  <b>{m.course.onCompletion}</b>
                </li>
              ) : null}
            </ul>
          </div>
        </aside>

        <div className="acd-cmain">
          {course.description ? (
            <section className="acd-cblock" aria-labelledby="about-title">
              <h2 id="about-title" className="acd-cblock__title">
                {m.course.about}
              </h2>
              <FormattedText text={course.description} className="acd-prose" />
            </section>
          ) : null}

          <CourseInstructors instructors={props.instructors} m={m} />

          <CourseSchedule slots={props.schedule} m={m} locale={props.locale} />

          <CourseExams exams={props.exams} m={m} />

          {props.certificate ? (
            <ClaimCertificate courseSlug={course.slug} issuedCode={props.certificate.issuedCode} defaultNameAr={props.certificate.defaultNameAr} />
          ) : null}

          {locked ? (
            <section id="plans" className="sc-pricing acd-cblock" aria-labelledby="plans-title">
              {store ? (
                <>
                  <header className="sc-pricing__head">
                    <h2 id="plans-title" className="acd-cblock__title">
                      {store.offers.length > 1 ? m.course.pickPlan : m.course.subscribe}
                    </h2>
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

          <section className="sc-course__outline acd-cblock" aria-labelledby="outline-title">
            <header className="sc-course__outline-head">
              <h2 id="outline-title" className="acd-cblock__title">
                {m.course.outline}
              </h2>
              <p>
                {m.common.lessons(lessonsCount)}
                {duration ? `${m.common.sep}${duration}` : ''}
                {locked && preview ? `${m.common.sep}${m.course.previewHint}` : ''}
              </p>
            </header>
            <OutlineList nodes={props.outline} courseSlug={course.slug} completed={props.doneIds} locked={locked} />
          </section>

          <AcademyReviews {...props} />
        </div>
      </div>

      {locked && fromPrice ? <BuyBar from={fromPrice} target="plans" /> : null}
    </div>
  );
}

import type { CourseViewProps } from '@/views';
import { ReviewBlocked, ReviewForm, Stars } from '@/views/course/ReviewParts';
import { Icon } from '../widgets/_icons';
import { Eyebrow } from '../widgets/_shared';

export function RiwaqReviews(props: CourseViewProps) {
  const { m, f, reviews, myReview, course } = props;
  if (!reviews) return null;

  const { rating } = reviews;
  const max = Math.max(1, ...rating.breakdown);

  return (
    <section id="reviews" className="rwq-cblock rwq-reviews" aria-labelledby="reviews-title">
      <header className="rwq-reviews__head">
        <Eyebrow>{m.reviews.eyebrow}</Eyebrow>
        <h2 id="reviews-title" className="rwq-cblock__title">
          {m.reviews.title}
        </h2>
      </header>

      {props.reviewNotice ? (
        <p className="rwq-reviews__notice" role="status">
          <Icon name="check" size={16} />
          {props.reviewNotice === 'sent' ? m.reviews.sent : m.reviews.deleted}
        </p>
      ) : null}
      {props.reviewError ? (
        <p className="sc-auth__error" role="alert">
          {props.reviewError}
        </p>
      ) : null}

      <div className="rwq-reviews__top" data-solo={!myReview || undefined}>
        <div className="rwq-reviews__summary">
          {rating.average !== null ? (
            <>
              <p className="rwq-reviews__score">
                <b>{f.number(rating.average)}</b>
                <span>/ {f.number(5)}</span>
              </p>
              <Stars value={rating.average} m={m} size="lg" />
              <p className="rwq-reviews__count">{m.reviews.count(rating.count)}</p>
              <ul className="rwq-reviews__bars" aria-label={m.reviews.title}>
                {[5, 4, 3, 2, 1].map((star) => (
                  <li key={star}>
                    <span>{f.number(star)}</span>
                    <i aria-hidden="true">
                      <em
                        style={{
                          inlineSize: `${(rating.breakdown[star - 1] / max) * 100}%`,
                        }}
                      />
                    </i>
                    <small>{f.number(rating.breakdown[star - 1])}</small>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="rwq-reviews__none">
              <Icon name="quote" size={28} />
              {m.reviews.count(0)}
            </p>
          )}
        </div>

        {myReview ? (
          <div className="rwq-reviews__mine">
            {myReview.allowed || myReview.review ? (
              <ReviewForm m={m} slug={course.slug} mine={myReview} />
            ) : (
              <ReviewBlocked m={m} reason={myReview.reason} />
            )}
          </div>
        ) : null}
      </div>

      {reviews.reviews.length ? (
        <ul className="rwq-reviews__list">
          {reviews.reviews.map((review) => (
            <li key={review._id} className="rwq-review">
              <div className="rwq-review__top">
                <Stars value={review.rating} m={m} size="sm" />
                <time dateTime={review.createdAt}>{f.date(review.createdAt)}</time>
              </div>
              {review.comment ? <p className="rwq-review__text">{review.comment}</p> : null}
              <footer className="rwq-review__by">
                <span className="rwq-review__avatar" aria-hidden="true">
                  {(review.name ?? m.reviews.anonymous).trim().charAt(0)}
                </span>
                <b>{review.name ?? m.reviews.anonymous}</b>
                {review.completed ? (
                  <span className="rwq-review__done">
                    <Icon name="award" size={13} />
                    {m.reviews.completedBadge}
                  </span>
                ) : null}
              </footer>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rwq-note">{myReview?.allowed ? m.reviews.emptyFirst : m.reviews.empty}</p>
      )}
    </section>
  );
}

import type { CourseViewProps } from '@/views';
import { ReviewBlocked, ReviewForm, Stars } from '@/views/course/ReviewParts';
import { Eyebrow } from '../widgets/_shared';

export function AdwaaReviews(props: CourseViewProps) {
  const { m, f, reviews, myReview, course } = props;
  if (!reviews) return null;

  const { rating } = reviews;
  const max = Math.max(1, ...rating.breakdown);

  return (
    <section id="reviews" className="atr-reviews" aria-labelledby="reviews-title">
      <header className="atr-reviews__head">
        <Eyebrow>{m.reviews.eyebrow}</Eyebrow>
        <h2 id="reviews-title">{m.reviews.title}</h2>
      </header>

      {props.reviewNotice ? (
        <p className="atr-reviews__notice" role="status">
          {props.reviewNotice === 'sent' ? m.reviews.sent : m.reviews.deleted}
        </p>
      ) : null}
      {props.reviewError ? (
        <p className="sc-auth__error" role="alert">
          {props.reviewError}
        </p>
      ) : null}

      <div className="atr-reviews__board">
        <div className="atr-reviews__score">
          {rating.average !== null ? (
            <>
              <b>{f.number(rating.average)}</b>
              <Stars value={rating.average} m={m} size="lg" />
              <span>{m.reviews.count(rating.count)}</span>
            </>
          ) : (
            <span className="atr-reviews__none">{m.reviews.count(0)}</span>
          )}
        </div>
        {rating.average !== null ? (
          <ul className="atr-reviews__bars">
            {[5, 4, 3, 2, 1].map((star) => (
              <li key={star}>
                <span>{m.reviews.starsRow(star)}</span>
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
        ) : null}
      </div>

      {reviews.reviews.length ? (
        <ul className="atr-reviews__list">
          {reviews.reviews.map((review) => (
            <li key={review._id} className="atr-quote">
              <span className="atr-quote__mark" aria-hidden="true">
                ”
              </span>
              <Stars value={review.rating} m={m} size="sm" />
              {review.comment ? <blockquote className="atr-quote__text">{review.comment}</blockquote> : null}
              <footer className="atr-quote__by">
                <b>{review.name ?? m.reviews.anonymous}</b>
                <span>
                  {review.completed ? <em>{m.reviews.completedBadge}</em> : null}
                  <time dateTime={review.createdAt}>{f.date(review.createdAt)}</time>
                </span>
              </footer>
            </li>
          ))}
        </ul>
      ) : (
        <p className="atr-reviews__empty">{myReview?.allowed ? m.reviews.emptyFirst : m.reviews.empty}</p>
      )}

      {myReview ? (
        <div className="atr-reviews__mine">
          {myReview.allowed || myReview.review ? (
            <ReviewForm m={m} slug={course.slug} mine={myReview} />
          ) : (
            <ReviewBlocked m={m} reason={myReview.reason} />
          )}
        </div>
      ) : null}
    </section>
  );
}

import type { Messages } from '@/lib/i18n';
import type { MyCourseReview } from '@/lib/review-types';
import { REVIEW_COMMENT_MAX } from '@/lib/review-types';
import { deleteReviewAction, saveReviewAction } from '@/app/courses/review-actions';

export function Stars({ value, m, size = 'md' }: { value: number; m: Messages; size?: 'sm' | 'md' | 'lg' }) {
  const label = m.reviews.outOf(value);
  return (
    <span className="sc-stars" data-size={size} role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className="sc-stars__star"
          style={{
            ['--fill' as string]: `${Math.max(0, Math.min(1, value - star + 1)) * 100}%`,
          }}
          aria-hidden="true"
        >
          ★
        </span>
      ))}
    </span>
  );
}

export function ReviewForm({ m, slug, mine }: { m: Messages; slug: string; mine: MyCourseReview }) {
  const current = mine.review;
  return (
    <form action={saveReviewAction} className="sc-review-form">
      <input type="hidden" name="course" value={slug} />
      <div className="sc-review-form__head">
        <b>{current ? m.reviews.yourReview : m.reviews.writeTitle}</b>
        {current ? (
          <span className="sc-review-form__status" data-status={current.status}>
            {m.reviews.status[current.status]}
          </span>
        ) : null}
      </div>

      <fieldset className="sc-review-form__stars">
        <legend>{m.reviews.ratingLabel}</legend>
        {[5, 4, 3, 2, 1].map((star) => (
          <label key={star} title={m.reviews.outOf(star)}>
            <input type="radio" name="rating" value={star} defaultChecked={current?.rating === star} required />
            <span aria-hidden="true">★</span>
            <span className="sc-visually-hidden">{m.reviews.outOf(star)}</span>
          </label>
        ))}
      </fieldset>

      <label className="sc-field sc-review-form__comment">
        <span>{m.reviews.commentLabel}</span>
        <textarea
          name="comment"
          maxLength={REVIEW_COMMENT_MAX}
          rows={4}
          defaultValue={current?.comment ?? ''}
          placeholder={m.reviews.commentPlaceholder}
        />
      </label>

      <p className="sc-review-form__note">{current ? m.reviews.editNote : m.reviews.moderationNote}</p>

      <div className="sc-review-form__actions">
        <button type="submit" className="sc-button">
          {current ? m.reviews.update : m.reviews.submit}
        </button>
        {current ? (
          <button type="submit" formAction={deleteReviewAction} className="sc-review-form__delete" formNoValidate>
            {m.reviews.remove}
          </button>
        ) : null}
      </div>
    </form>
  );
}

export function ReviewBlocked({ m, reason }: { m: Messages; reason: string | null }) {
  return <p className="sc-review-blocked">{reason === 'NOT_STARTED' ? m.reviews.blockedNotStarted : m.reviews.blockedNoAccess}</p>;
}

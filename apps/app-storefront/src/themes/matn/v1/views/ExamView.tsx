import Link from 'next/link';
import { ExamRunner } from '@/app/account/exams/[exam]/exam-runner';
import { LocalTime } from '@/app/account/exams/local-time';
import { EXAMS_SLUG } from '@/lib/routes';
import type { ExamViewProps } from '@/views';
import { ExamReview, ExamStart } from '@/views/exam/ExamParts';

export function ExamView(props: ExamViewProps) {
  const { m, f, exam, phase, error } = props;

  if (phase === 'TAKING') {
    return (
      <div className="mtn-container mtn-exam mtn-exam--taking">
        <ExamRunner exam={exam} />
      </div>
    );
  }

  return (
    <div className="mtn-exam">
      <header className="mtn-order__hero">
        <div className="mtn-container">
          <Link href={EXAMS_SLUG} className="mtn-orders__back">
            <span aria-hidden="true">→</span> {m.exams.title}
          </Link>
          <div className="mtn-order__top">
            <div>
              <span className="sc-exams__phase" data-phase={phase}>
                {m.exams.phase[phase]}
              </span>
              <h1>{exam.title}</h1>
            </div>
          </div>
        </div>
      </header>

      <div className="mtn-container mtn-order__body">
        {error ? (
          <p className="sc-exam__alert" role="alert">
            {error}
          </p>
        ) : null}

        {phase === 'OPEN' || phase === 'UPCOMING' ? (
          <div className="mtn-exam__before">
            <div className="mtn-exam__info">
              <dl className="mtn-exam__facts">
                {exam.opensAt ? (
                  <div>
                    <dt>{m.exams.opensAt}</dt>
                    <dd>
                      <LocalTime iso={exam.opensAt} />
                    </dd>
                  </div>
                ) : null}
                {exam.closesAt ? (
                  <div>
                    <dt>{m.exams.closesAt}</dt>
                    <dd>
                      <LocalTime iso={exam.closesAt} />
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt>{m.exams.duration}</dt>
                  <dd>
                    {exam.durationMin
                      ? m.exams.durationFromStart(exam.durationMin)
                      : m.exams.untilClose}
                  </dd>
                </div>
              </dl>
              {exam.instructions ? <p className="mtn-exam__instructions">{exam.instructions}</p> : null}
            </div>

            <aside className="mtn-ticket mtn-exam__ticket">
              {phase === 'OPEN' ? (
                <ExamStart exam={exam} />
              ) : (
                <p className="mtn-ticket__lead">{m.exams.notStarted}</p>
              )}
            </aside>
          </div>
        ) : null}

        {phase === 'PAPER' ? (
          <section className="mtn-exam__note">
            <h2>{m.exams.paperTitle}</h2>
            <p>{m.exams.paperText}</p>
          </section>
        ) : null}

        {phase === 'MISSED' ? (
          <section className="mtn-exam__note">
            <h2>{m.exams.missedTitle}</h2>
            <p>{m.exams.missed}</p>
          </section>
        ) : null}

        {phase === 'WAITING' ? (
          <section className="mtn-exam__note">
            <h2>{m.exams.submittedTitle}</h2>
            <p>
              {m.exams.submittedText}
              {exam.attempt?.submittedAt ? (
                <>
                  {' '}
                  {m.exams.submittedAt} <LocalTime iso={exam.attempt.submittedAt} />
                </>
              ) : null}
            </p>
          </section>
        ) : null}

        {phase === 'RESULT' && exam.result ? (
          <>
            <section className="mtn-exam__result">
              <p className="mtn-exam__score">
                <b>{f.number(exam.result.score, 2)}</b>
                <span>{m.exams.outOf(f.number(exam.result.maxScore, 2))}</span>
              </p>
              <p className="mtn-exam__percent">{props.percent}</p>
              {!exam.answersRevealed ? (
                <p className="mtn-exam__hint">
                  {exam.closed
                    ? m.exams.scoreOnly
                    : m.exams.detailsLater}
                </p>
              ) : null}
            </section>

            {exam.answersRevealed ? (
              <ol className="sc-exam__list">
                {exam.questions.map((question, index) => (
                  <li key={question._id}>
                    <ExamReview question={question} index={index} />
                  </li>
                ))}
              </ol>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}

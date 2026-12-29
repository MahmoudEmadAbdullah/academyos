import { startExamAction } from '@/app/account/exams/actions';
import type { StoreExam, StoreExamQuestion } from '@/lib/exams';
import { getI18n } from '@/lib/i18n/current';

export async function ExamStart({ exam }: { exam: StoreExam }) {
  const { m } = await getI18n();
  return (
    <form action={startExamAction} className="sc-exam__start">
      <input type="hidden" name="exam" value={exam._id} />
      <ul>
        {m.exams.rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
      <button type="submit" className="sc-button">
        {m.exams.start}
      </button>
    </form>
  );
}

export async function ExamReview({ question, index }: { question: StoreExamQuestion; index: number }) {
  const { m, f } = await getI18n();
  const full = question.earned !== null && question.earned >= question.score;

  const options =
    question.type === 'MCQ'
      ? question.options.map((option) => ({
          key: option._id,
          label: option.text,
          correct: option._id === question.correctOption,
          chosen: option._id === question.answerOption,
        }))
      : question.type === 'TRUE_FALSE'
        ? [true, false].map((value) => ({
            key: String(value),
            label: value ? m.exams.true : m.exams.false,
            correct: question.correctBoolean === value,
            chosen: question.answerBoolean === value,
          }))
        : [];

  return (
    <article
      className="sc-exam__q"
      data-result={question.voided ? 'void' : full ? 'full' : question.earned ? 'part' : 'none'}
    >
      <header>
        <span className="sc-exam__num">{f.number(index + 1)}</span>
        <span className="sc-exam__earned">
          {question.voided ? m.exams.voided : ''}
          {f.number(question.earned ?? 0, 2)} / {f.number(question.score, 2)}
        </span>
      </header>
      <p className="sc-exam__text">{question.text}</p>

      {options.length ? (
        <ul className="sc-exam__options sc-exam__options--review">
          {options.map((option) => (
            <li key={option.key} data-correct={option.correct} data-chosen={option.chosen}>
              <span>{option.label}</span>
              {option.chosen ? (
                <em>{option.correct ? m.exams.yourAnswerCorrect : m.exams.yourAnswer}</em>
              ) : option.correct ? (
                <em>{m.exams.correctAnswer}</em>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <>
          {question.answerCropUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="sc-exam__crop" src={question.answerCropUrl} alt={m.exams.paperCropAlt} />
          ) : (
            <p className="sc-exam__answer">{question.answerText || m.exams.noAnswer}</p>
          )}
          {question.reason ? (
            <p className="sc-exam__reason">
              <strong>{m.exams.gradingNote}</strong>
              {question.reason}
            </p>
          ) : null}
          {question.modelAnswer ? (
            <p className="sc-exam__model">
              <strong>{m.exams.modelAnswer}</strong>
              {question.modelAnswer}
            </p>
          ) : null}
        </>
      )}

      {question.explanation ? (
        <p className="sc-exam__model">
          <strong>{m.exams.explanation}</strong>
          {question.explanation}
        </p>
      ) : null}
    </article>
  );
}

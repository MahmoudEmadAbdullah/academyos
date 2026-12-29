'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n/client';
import { ESSAY_MAX, type StoreExam, type StoreExamQuestion } from '@/lib/exam-types';
import { type SaveAnswerInput, reportExamBlurAction, saveExamAnswerAction, submitExamAction } from '../actions';

type Answer = { option: string | null; boolean: boolean | null; text: string };
type SaveState = 'idle' | 'saving' | 'saved' | 'error';

const initial = (question: StoreExamQuestion): Answer => ({
  option: question.answerOption,
  boolean: question.answerBoolean,
  text: question.answerText ?? '',
});

const answered = (question: StoreExamQuestion, answer: Answer): boolean =>
  question.type === 'MCQ' ? Boolean(answer.option) : question.type === 'TRUE_FALSE' ? answer.boolean !== null : Boolean(answer.text.trim());

const clock = (seconds: number): string => {
  const total = Math.max(0, Math.floor(seconds));
  const pad = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(total / 3600);
  return `${hours ? `${hours}:` : ''}${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
};

export function ExamRunner({ exam }: { exam: StoreExam }) {
  const router = useRouter();
  const { m, f } = useI18n();
  const [answers, setAnswers] = useState<Record<string, Answer>>(() =>
    Object.fromEntries(exam.questions.map((question) => [question._id, initial(question)])),
  );
  const [saves, setSaves] = useState<Record<string, SaveState>>({});
  const [left, setLeft] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latest = useRef(answers);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const finished = useRef(false);

  const dueAt = exam.attempt ? new Date(exam.attempt.dueAt).getTime() : 0;

  const save = useCallback(
    async (question: StoreExamQuestion): Promise<boolean> => {
      const answer = latest.current[question._id];
      const input: SaveAnswerInput = { exam: exam._id, question: question._id };
      if (question.type === 'MCQ') input.option = answer.option;
      else if (question.type === 'TRUE_FALSE') input.boolean = answer.boolean;
      else input.text = answer.text;

      setSaves((current) => ({ ...current, [question._id]: 'saving' }));
      const result = await saveExamAnswerAction(input).catch(() => ({ ok: false, error: undefined }));
      setSaves((current) => ({ ...current, [question._id]: result.ok ? 'saved' : 'error' }));
      if (!result.ok && result.error) setError(result.error);
      return result.ok;
    },
    [exam._id],
  );

  const change = (question: StoreExamQuestion, patch: Partial<Answer>, delay = 0) => {
    const next = { ...latest.current, [question._id]: { ...latest.current[question._id], ...patch } };
    latest.current = next;
    setAnswers(next);
    setError(null);

    clearTimeout(timers.current[question._id]);
    if (delay) {
      setSaves((current) => ({ ...current, [question._id]: 'saving' }));
      timers.current[question._id] = setTimeout(() => void save(question), delay);
    } else {
      void save(question);
    }
  };

  const submit = useCallback(
    async (auto: boolean) => {
      if (finished.current) return;
      finished.current = true;
      setSubmitting(true);
      setError(null);

      for (const timer of Object.values(timers.current)) clearTimeout(timer);
      const pending = exam.questions.filter((question) => ['saving', 'error'].includes(saves[question._id] ?? 'idle'));
      const results = await Promise.all(pending.map(save));

      if (!auto && results.some((ok) => !ok)) {
        finished.current = false;
        setSubmitting(false);
        setError(m.exams.notSaved);
        return;
      }

      const result = await submitExamAction(exam._id).catch(() => ({ ok: false, error: m.errors.network }));
      if (!result.ok && !auto) {
        finished.current = false;
        setSubmitting(false);
        setError(result.error ?? m.exams.submitFailed);
        return;
      }
      router.refresh();
    },
    [exam._id, exam.questions, router, save, saves, m],
  );

  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);

  useEffect(() => {
    const offset = new Date(exam.now).getTime() - Date.now();
    const tick = () => {
      const remaining = (dueAt - (Date.now() + offset)) / 1000;
      setLeft(remaining);
      if (remaining <= 0) void submitRef.current(true);
    };
    const first = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [dueAt, exam.now]);

  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const header = document.querySelector('header');
    if (!header) return;

    const apply = () => {
      const position = getComputedStyle(header).position;
      const pinned = position === 'sticky' || position === 'fixed';
      bar.current?.style.setProperty('--sc-exam-top', pinned ? `${header.getBoundingClientRect().height}px` : '0px');
    };
    apply();

    const observer = new ResizeObserver(apply);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden' && !finished.current) void reportExamBlurAction(exam._id);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [exam._id]);

  const dirty = Object.values(saves).some((state) => state === 'saving' || state === 'error');
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const done = exam.questions.filter((question) => answered(question, answers[question._id])).length;
  const total = exam.questions.length;
  const low = left !== null && left <= 300;

  const confirmBox = useRef<HTMLDialogElement>(null);
  const missing = total - done;
  const confirmSubmit = () => confirmBox.current?.showModal();

  return (
    <div className="sc-order sc-exam">
      <div ref={bar} className="sc-exam__bar" data-low={low}>
        <div className="sc-exam__bar-main">
          <strong>{exam.title}</strong>
          <span>
            {m.exams.answered(done, total)}
          </span>
        </div>
        <div className="sc-exam__timer" role="timer" aria-label={m.exams.timeLeft}>
          <span>{m.exams.timeLeft}</span>
          <strong dir="ltr">{left === null ? '—' : clock(left)}</strong>
        </div>
        <span className="sc-exam__progress" aria-hidden="true">
          <span style={{ inlineSize: `${total ? (done / total) * 100 : 0}%` }} />
        </span>
      </div>

      <p className="sc-visually-hidden" aria-live="assertive">
        {low ? m.exams.lowTime : ''}
      </p>

      {exam.instructions ? <p className="sc-exam__instructions">{exam.instructions}</p> : null}

      <ol className="sc-exam__list">
        {exam.questions.map((question, index) => {
          const answer = answers[question._id];
          const state = saves[question._id] ?? 'idle';
          return (
            <li key={question._id}>
              <fieldset className="sc-exam__q" disabled={submitting}>
                <legend>
                  <span className="sc-exam__num">{f.number(index + 1)}</span>
                  <span className="sc-exam__text">{question.text}</span>
                </legend>
                <p className="sc-exam__meta">
                  <span>
                    {m.exams.points(question.score)}
                  </span>
                  <span className="sc-exam__save" data-state={state} aria-live="polite">
                    {state === 'saving' ? m.exams.saving : state === 'saved' ? m.exams.saved : state === 'error' ? m.exams.saveRetry : ''}
                  </span>
                </p>

                {question.type === 'MCQ' ? (
                  <div className="sc-exam__options">
                    {question.options.map((option) => (
                      <label key={option._id} data-checked={answer.option === option._id}>
                        <input
                          type="radio"
                          name={question._id}
                          checked={answer.option === option._id}
                          onChange={() => change(question, { option: option._id })}
                        />
                        <span>{option.text}</span>
                      </label>
                    ))}
                  </div>
                ) : question.type === 'TRUE_FALSE' ? (
                  <div className="sc-exam__options sc-exam__options--pair">
                    {[true, false].map((value) => (
                      <label key={String(value)} data-checked={answer.boolean === value}>
                        <input
                          type="radio"
                          name={question._id}
                          checked={answer.boolean === value}
                          onChange={() => change(question, { boolean: value })}
                        />
                        <span>{value ? m.exams.true : m.exams.false}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="sc-exam__essay">
                    <textarea
                      rows={5}
                      maxLength={ESSAY_MAX}
                      value={answer.text}
                      aria-label={m.exams.answerOf(index + 1)}
                      placeholder={m.exams.typeAnswer}
                      onChange={(event) => change(question, { text: event.target.value }, 1200)}
                      onBlur={() => {
                        if (state === 'saving') {
                          clearTimeout(timers.current[question._id]);
                          void save(question);
                        }
                      }}
                    />
                    <span>
                      {f.number(answer.text.length)} / {f.number(ESSAY_MAX)}
                    </span>
                  </div>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>

      {error ? <p className="sc-exam__alert" role="alert">{error}</p> : null}

      <div className="sc-exam__submit">
        <p>{m.exams.reviewBefore}</p>
        <button type="button" className="sc-button" disabled={submitting} onClick={confirmSubmit}>
          {submitting ? m.exams.submitting : m.exams.submit}
        </button>
      </div>

      <dialog ref={confirmBox} className="sc-confirm" aria-labelledby="exam-submit-title">
        <h2 id="exam-submit-title">{m.exams.submit}</h2>
        <p>
          {missing
            ? m.exams.confirmMissing(missing)
            : m.exams.confirm}
        </p>
        <div className="sc-confirm__actions">
          <button type="button" className="sc-confirm__cancel" onClick={() => confirmBox.current?.close()}>
            {m.exams.backToExam}
          </button>
          <button
            type="button"
            className="sc-button"
            onClick={() => {
              confirmBox.current?.close();
              void submit(false);
            }}
          >
            {m.exams.submitShort}
          </button>
        </div>
      </dialog>
    </div>
  );
}

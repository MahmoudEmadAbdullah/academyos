'use client';

import { useState, useTransition } from 'react';
import type { PracticeItem, PracticeSession, PracticeStreak } from '@/lib/practice-types';
import { useI18n } from '@/lib/i18n/client';
import { answerPracticeAction } from './actions';

export function PracticeRunner({ initial, streak: initialStreak }: { initial: PracticeSession; streak: PracticeStreak }) {
  const { m } = useI18n();
  const [session, setSession] = useState(initial);
  const [streak, setStreak] = useState(initialStreak);
  const firstOpen = initial.items.findIndex((item) => !item.answered);
  const [index, setIndex] = useState(firstOpen < 0 ? 0 : firstOpen);
  const [showSummary, setShowSummary] = useState(initial.completed);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [picked, setPicked] = useState<string | null>(null);

  const total = session.items.length;
  const item = session.items[index];

  const answer = (choice: { option?: string; boolean?: boolean }) => {
    if (pending || item.answered) return;
    setError(null);
    setPicked(choice.option ?? String(choice.boolean));
    startTransition(async () => {
      const result = await answerPracticeAction({ question: item.question, ...choice });
      setPicked(null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSession(result.session);
      if (result.streak) setStreak(result.streak);
    });
  };

  if (showSummary) return <Summary session={session} streak={streak} />;

  const last = index === total - 1;

  return (
    <div className="sc-practice__card">
      <div className="sc-practice__progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={session.answered} aria-label={m.practice.progress}>
        {session.items.map((row, position) => (
          <i key={row.question} data-state={row.answered ? (row.correct ? 'right' : 'wrong') : position === index ? 'current' : 'todo'} />
        ))}
      </div>

      <p className="sc-practice__meta">
        <span>
          {m.practice.questionOf(index + 1, total)}
        </span>
        <span className="sc-practice__reason" data-reason={item.reason}>
          {m.practice.reason[item.reason]}
        </span>
      </p>

      <h2 className="sc-practice__question" dir="auto">
        {item.text}
      </h2>

      <Choices item={item} pending={pending} picked={picked} onAnswer={answer} />

      {error ? (
        <p className="sc-auth__error" role="alert">
          {error}
        </p>
      ) : null}

      {item.answered ? (
        <div className="sc-practice__feedback" data-correct={item.correct === true} role="status">
          <p className="sc-practice__verdict">{item.correct ? m.practice.right : m.practice.wrong}</p>
          {item.explanation ? (
            <p className="sc-practice__explain" dir="auto">
              {item.explanation}
            </p>
          ) : null}
          <button
            type="button"
            className="sc-button"
            autoFocus
            onClick={() => (last || session.completed ? setShowSummary(true) : setIndex(index + 1))}
          >
            {last || session.completed ? m.practice.showResult : m.practice.next}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Choices({
  item,
  pending,
  picked,
  onAnswer,
}: {
  item: PracticeItem;
  pending: boolean;
  picked: string | null;
  onAnswer: (choice: { option?: string; boolean?: boolean }) => void;
}) {
  const { m, f } = useI18n();
  const state = (chosen: boolean, right: boolean): string =>
    !item.answered ? 'idle' : right ? 'right' : chosen ? 'wrong' : 'dim';

  if (item.type === 'TRUE_FALSE') {
    return (
      <div className="sc-practice__choices sc-practice__choices--pair">
        {[true, false].map((value) => (
          <button
            key={String(value)}
            type="button"
            disabled={pending || item.answered}
            aria-busy={picked === String(value)}
            data-state={state(item.answerBoolean === value, item.correctBoolean === value)}
            onClick={() => onAnswer({ boolean: value })}
          >
            {value ? m.practice.true : m.practice.false}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="sc-practice__choices">
      {item.options.map((option, position) => (
        <button
          key={option._id}
          type="button"
          disabled={pending || item.answered}
          aria-busy={picked === option._id}
          data-state={state(item.answerOption === option._id, item.correctOption === option._id)}
          onClick={() => onAnswer({ option: option._id })}
        >
          <b aria-hidden="true">{m.practice.letters[position] ?? f.number(position + 1)}</b>
          <span dir="auto">{option.text}</span>
        </button>
      ))}
    </div>
  );
}

function Summary({ session, streak }: { session: PracticeSession; streak: PracticeStreak }) {
  const { m, f } = useI18n();
  const total = session.items.length;
  const percent = total ? Math.round((session.correct / total) * 100) : 0;
  const title = m.practice.resultTitle(percent);

  return (
    <div className="sc-practice__card sc-practice__summary">
      <div className="sc-practice__ring" style={{ ['--p' as string]: `${percent}%` }} role="img" aria-label={m.practice.correctOf(session.correct, total)}>
        <strong>
          {f.number(session.correct)}
          <small>/{f.number(total)}</small>
        </strong>
      </div>
      <h2>{title}</h2>
      <p>
        {streak.current > 1
          ? m.practice.doneStreak(streak.current)
          : m.practice.doneFirst}
      </p>
      <p className="sc-practice__hint">{m.practice.spacing}</p>

      <ol className="sc-practice__review">
        {session.items.map((item, position) => {
          const mine = item.type === 'TRUE_FALSE' ? (item.answerBoolean ? m.practice.true : m.practice.false) : item.options.find((option) => option._id === item.answerOption)?.text;
          const right = item.type === 'TRUE_FALSE' ? (item.correctBoolean ? m.practice.true : m.practice.false) : item.options.find((option) => option._id === item.correctOption)?.text;
          return (
            <li key={item.question} data-correct={item.correct === true}>
              <span className="sc-practice__mark" aria-hidden="true">
                {item.correct ? '✓' : '✕'}
              </span>
              <div>
                <p dir="auto">
                  <b>{f.number(position + 1)}.</b> {item.text}
                </p>
                {item.correct ? null : (
                  <p className="sc-practice__diff" dir="auto">
                    {m.practice.diff(mine ?? '—', right ?? '—')}
                  </p>
                )}
                {item.explanation && !item.correct ? (
                  <p className="sc-practice__explain" dir="auto">
                    {item.explanation}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

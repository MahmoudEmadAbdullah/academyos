'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n/client';
import type { LessonCheckpoint as Checkpoint } from '@/lib/courses';

interface Props {
  checkpoint: Checkpoint;
  courseSlug: string;
  lessonId: string;
  onPassed: (id: string) => void;
}

export function LessonCheckpoint({ checkpoint, courseSlug, lessonId, onPassed }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const { m } = useI18n();
  const [wrong, setWrong] = useState<number[]>([]);
  const [state, setState] = useState<'idle' | 'sending' | 'failed'>('idle');
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, [checkpoint._id]);

  const submit = async () => {
    if (picked === null || state === 'sending') return;
    setState('sending');
    setError(null);

    try {
      const response = await fetch('/api/checkpoint', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ course: courseSlug, lesson: lessonId, checkpoint: checkpoint._id, answer: picked }),
      });
      const result = (await response.json().catch(() => ({}))) as { correct?: boolean; error?: string };

      if (!response.ok) {
        setError(m.lesson.answerFailed);
        setState('failed');
        return;
      }

      if (result.correct) return onPassed(checkpoint._id);

      setWrong((list) => [...list, picked]);
      setPicked(null);
      setState('idle');
    } catch {
      setError(m.lesson.answerOffline);
      setState('failed');
    }
  };

  return (
    <div className="sc-quiz" role="dialog" aria-modal="true" aria-labelledby={`quiz-${checkpoint._id}`}>
      <div className="sc-quiz__card">
        <p className="sc-quiz__hint">{m.lesson.quizHint}</p>
        <p id={`quiz-${checkpoint._id}`} className="sc-quiz__question" tabIndex={-1} ref={heading} dir="auto">
          {checkpoint.question}
        </p>

        <div className="sc-quiz__options" role="radiogroup" aria-labelledby={`quiz-${checkpoint._id}`}>
          {checkpoint.options.map((option, index) => {
            const isWrong = wrong.includes(index);
            return (
              <button
                key={index}
                type="button"
                role="radio"
                aria-checked={picked === index}
                className="sc-quiz__option"
                data-picked={picked === index || undefined}
                data-wrong={isWrong || undefined}
                disabled={isWrong || state === 'sending'}
                onClick={() => setPicked(index)}
                dir="auto"
              >
                {option}
              </button>
            );
          })}
        </div>

        <div className="sc-quiz__foot">
          <button type="button" className="sc-button" onClick={submit} disabled={picked === null || state === 'sending'}>
            {state === 'sending' ? m.lesson.checking : m.lesson.confirm}
          </button>
          <span className="sc-quiz__status" role="status" aria-live="polite">
            {error ?? (wrong.length && picked === null ? m.lesson.wrongTry : '')}
          </span>
        </div>
      </div>
    </div>
  );
}

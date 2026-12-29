'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/lib/i18n/client';

export function MarkDone({
  courseSlug,
  lessonId,
  done,
}: {
  courseSlug: string;
  lessonId: string;
  done: boolean;
}) {
  const router = useRouter();
  const { m } = useI18n();
  const [state, setState] = useState<'idle' | 'saving' | 'done' | 'failed'>(done ? 'done' : 'idle');

  if (state === 'done') {
    return (
      <p className="sc-done" role="status">
        {m.course.lessonDone}
      </p>
    );
  }

  const submit = async () => {
    setState('saving');
    try {
      const response = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ course: courseSlug, lesson: lessonId, done: true }),
      });
      if (!response.ok) throw new Error();
      setState('done');
      router.refresh();
    } catch {
      setState('failed');
    }
  };

  return (
    <div className="sc-done__box">
      <button type="button" className="sc-button" onClick={submit} disabled={state === 'saving'}>
        {state === 'saving' ? m.course.saving : m.course.markDone}
      </button>
      {state === 'failed' ? (
        <span className="sc-done__error" role="alert">
          {m.course.saveFailed}
        </span>
      ) : null}
    </div>
  );
}

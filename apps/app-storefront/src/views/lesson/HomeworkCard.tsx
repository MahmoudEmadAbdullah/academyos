import Link from 'next/link';
import type { Messages } from '@/lib/i18n';
import type { HomeworkCardProps } from './model';

export function HomeworkCard({
  homework,
  m,
  number,
  buttonClass,
}: {
  homework: HomeworkCardProps | null;
  m: Messages;
  number: (value: number) => string;
  buttonClass: string;
}) {
  if (!homework) return null;
  const text = m.lesson.homework;
  return (
    <section className="sc-homework" data-phase={homework.phase.toLowerCase()}>
      <div className="sc-homework__head">
        <span className="sc-homework__label">{text.title}</span>
        <b className="sc-homework__title">{homework.title}</b>
      </div>
      <p className="sc-homework__state">
        {text.state[homework.phase]}
        {homework.result ? ` — ${text.score(number(homework.result.score), number(homework.result.maxScore))}` : null}
      </p>
      {homework.dueAt ? <p className="sc-homework__meta">{text.due(homework.dueAt)}</p> : null}
      {homework.opensAt ? <p className="sc-homework__meta">{text.opens(homework.opensAt)}</p> : null}
      {homework.phase === 'OPEN' || homework.phase === 'UPCOMING' ? <p className="sc-homework__meta">{text.hint}</p> : null}
      {homework.action ? (
        <Link href={homework.href} className={buttonClass}>
          {text[homework.action]}
        </Link>
      ) : null}
    </section>
  );
}

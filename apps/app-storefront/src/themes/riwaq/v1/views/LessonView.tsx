import Link from 'next/link';
import { HomeworkCard } from '@/views/lesson/HomeworkCard';
import { JoinCodeForm } from '@/app/courses/join-code-form';
import { OutlineList } from '@/app/courses/outline-list';
import { courseHref, lessonHref } from '@/lib/routes';
import type { LessonViewProps } from '@/views';
import { LessonDone, LessonMedia } from '@/views/lesson/LessonMedia';
import { Icon } from '../widgets/_icons';
import { Eyebrow } from '../widgets/_shared';

export function LessonView(props: LessonViewProps) {
  const { m, f } = props;
  const done = props.doneIds.size;
  const percent = props.total ? Math.round((done / props.total) * 100) : 0;

  const top = (
    <div className="rwq-lbar">
      <Link href={courseHref(props.courseSlug)} className="rwq-lbar__back">
        <span className="rwq-lbar__icon">
          <Icon name="chevron" size={16} />
        </span>
        <span>
          <b>{props.courseTitle}</b>
          {props.number > 0 ? <small>{m.lesson.step(props.number, props.total)}</small> : null}
        </span>
      </Link>
      <div className="rwq-lbar__progress" aria-hidden="true">
        <div className="rwq-bar">
          <i style={{ inlineSize: `${percent}%` }} />
        </div>
        <span>{m.common.percent(percent)}</span>
      </div>
    </div>
  );

  const side = (
    <aside className="rwq-lside" aria-label={m.lesson.outline}>
      <div className="rwq-lside__head">
        <b>{m.lesson.outline}</b>
        <span>
          {f.number(done)} / {f.number(props.total)}
        </span>
      </div>
      <OutlineList nodes={props.outline} courseSlug={props.courseSlug} current={props.currentId} completed={props.doneIds} />
    </aside>
  );

  if (props.state === 'locked') {
    return (
      <div className="rwq-lesson">
        {top}
        <div className="rwq-lesson__grid">
          <div className="rwq-lesson__main">
            <div className="rwq-lesson__locked">
              <Icon name="lock" size={30} />
              <Eyebrow>{m.lesson.lockedTitle}</Eyebrow>
              {props.title ? <h1 className="rwq-lesson__title">{props.title}</h1> : null}
              <p>{m.lesson.lockedText}</p>
              <JoinCodeForm back={props.here} error={props.joinError} />
            </div>
          </div>
          {side}
        </div>
      </div>
    );
  }

  const { lesson, previous, next } = props;

  return (
    <div className="rwq-lesson">
      {top}
      <div className="rwq-lesson__grid">
        <article className="rwq-lesson__main">
          <div className="rwq-lesson__screen">
            <LessonMedia {...props} />
          </div>

          <h1 className="rwq-lesson__title">{lesson.title}</h1>

          {props.joinedGroup ? (
            <p className="sc-join__ok" role="status">
              {m.auth.joined(props.joinedGroup)}
            </p>
          ) : null}

          {lesson.body ? <div className="sc-lesson__body rwq-lesson__body">{lesson.body}</div> : null}
          <HomeworkCard homework={props.homework} m={props.m} number={props.f.number} buttonClass="rwq-btn rwq-btn--primary" />

          <LessonDone {...props} />

          {(previous || next) && (
            <nav className="rwq-lesson__nav" aria-label={m.lesson.nav}>
              {previous ? (
                <Link href={lessonHref(props.courseSlug, previous._id)} rel="prev" className="rwq-lesson__step">
                  <small>{m.lesson.previous}</small>
                  <b>{previous.title}</b>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link href={lessonHref(props.courseSlug, next._id)} rel="next" className="rwq-lesson__step rwq-lesson__step--next">
                  <small>{m.lesson.next}</small>
                  <b>{next.title}</b>
                </Link>
              ) : null}
            </nav>
          )}
        </article>

        {side}
      </div>
    </div>
  );
}

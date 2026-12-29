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
    <div className="acd-lbar">
      <Link href={courseHref(props.courseSlug)} className="acd-lbar__back">
        <span className="acd-lbar__icon">
          <Icon name="chevron" size={16} />
        </span>
        <span>
          <b>{props.courseTitle}</b>
          {props.number > 0 ? <small>{m.lesson.step(props.number, props.total)}</small> : null}
        </span>
      </Link>
      <div className="acd-lbar__progress" aria-hidden="true">
        <div className="acd-bar">
          <i style={{ inlineSize: `${percent}%` }} />
        </div>
        <span>{m.common.percent(percent)}</span>
      </div>
    </div>
  );

  const side = (
    <aside className="acd-lside" aria-label={m.lesson.outline}>
      <div className="acd-lside__head">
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
      <div className="acd-lesson">
        {top}
        <div className="acd-lesson__grid">
          <div className="acd-lesson__main">
            <div className="acd-lesson__locked">
              <Icon name="lock" size={30} />
              <Eyebrow>{m.lesson.lockedTitle}</Eyebrow>
              {props.title ? <h1 className="acd-lesson__title">{props.title}</h1> : null}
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
    <div className="acd-lesson">
      {top}
      <div className="acd-lesson__grid">
        <article className="acd-lesson__main">
          <div className="acd-lesson__screen">
            <LessonMedia {...props} />
          </div>

          <h1 className="acd-lesson__title">{lesson.title}</h1>

          {props.joinedGroup ? (
            <p className="sc-join__ok" role="status">
              {m.auth.joined(props.joinedGroup)}
            </p>
          ) : null}

          {lesson.body ? <div className="sc-lesson__body acd-lesson__body">{lesson.body}</div> : null}
          <HomeworkCard homework={props.homework} m={props.m} number={props.f.number} buttonClass="acd-btn acd-btn--primary" />

          <LessonDone {...props} />

          {(previous || next) && (
            <nav className="acd-lesson__nav" aria-label={m.lesson.nav}>
              {previous ? (
                <Link href={lessonHref(props.courseSlug, previous._id)} rel="prev" className="acd-lesson__step">
                  <small>{m.lesson.previous}</small>
                  <b>{previous.title}</b>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link href={lessonHref(props.courseSlug, next._id)} rel="next" className="acd-lesson__step acd-lesson__step--next">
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

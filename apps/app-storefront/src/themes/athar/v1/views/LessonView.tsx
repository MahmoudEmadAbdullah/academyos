import Link from 'next/link';
import { HomeworkCard } from '@/views/lesson/HomeworkCard';
import { JoinCodeForm } from '@/app/courses/join-code-form';
import { OutlineList } from '@/app/courses/outline-list';
import { courseHref, lessonHref } from '@/lib/routes';
import type { LessonViewProps } from '@/views';
import { LessonDone, LessonMedia } from '@/views/lesson/LessonMedia';

export function LessonView(props: LessonViewProps) {
  const done = props.doneIds.size;
  const percent = props.total ? Math.round((done / props.total) * 100) : 0;

  const playlist = (
    <aside className="ath-card ath-playlist" aria-label={props.m.lesson.outline}>
      <p className="ath-row">
        <Link href={courseHref(props.courseSlug)}>{props.courseTitle}</Link>
        <b>{props.m.common.percent(percent)}</b>
      </p>
      <span className="ath-bar" aria-hidden="true">
        <i style={{ inlineSize: `${percent}%` }} />
      </span>
      <OutlineList nodes={props.outline} courseSlug={props.courseSlug} current={props.currentId} completed={props.doneIds} />
    </aside>
  );

  if (props.state === 'locked') {
    return (
      <div className="atr-container ath-reader">
        <div className="ath-card">
          {props.title ? <h1>{props.title}</h1> : null}
          <h2>{props.m.lesson.lockedTitle}</h2>
          <p>{props.m.lesson.lockedText}</p>
          <JoinCodeForm back={props.here} error={props.joinError} />
        </div>
        {playlist}
      </div>
    );
  }

  const { lesson, previous, next } = props;

  return (
    <div className="atr-container ath-reader">
      <article className="ath-reader__main">
        <div className="ath-player">
          <LessonMedia {...props} />
        </div>
        <h1>{lesson.title}</h1>
        {props.number > 0 ? <p className="ath-muted">{props.m.lesson.step(props.number, props.total)}</p> : null}

        {props.joinedGroup ? (
          <p className="sc-join__ok" role="status">
            {props.m.auth.joined(props.joinedGroup)}
          </p>
        ) : null}

        {lesson.body ? <div className="sc-lesson__body">{lesson.body}</div> : null}
        <HomeworkCard homework={props.homework} m={props.m} number={props.f.number} buttonClass="atr-btn atr-btn--primary" />

        <LessonDone {...props} />

        {(previous || next) && (
          <nav className="ath-steps-nav" aria-label={props.m.lesson.nav}>
            {previous ? (
              <Link href={lessonHref(props.courseSlug, previous._id)} rel="prev" className="atr-btn atr-btn--ghost">
                {props.m.lesson.previous}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={lessonHref(props.courseSlug, next._id)} rel="next" className="atr-btn atr-btn--primary">
                {props.m.lesson.next}
              </Link>
            ) : null}
          </nav>
        )}
      </article>

      {playlist}
    </div>
  );
}

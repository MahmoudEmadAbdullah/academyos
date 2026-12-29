import Link from 'next/link';
import { HomeworkCard } from '@/views/lesson/HomeworkCard';
import { JoinCodeForm } from '@/app/courses/join-code-form';
import { OutlineList } from '@/app/courses/outline-list';
import { courseHref, lessonHref } from '@/lib/routes';
import type { LessonViewProps } from '@/views';
import { LessonDone, LessonMedia } from '@/views/lesson/LessonMedia';
import { Groove } from '../widgets/_art';

export function LessonView(props: LessonViewProps) {
  const done = props.doneIds.size;
  const percent = props.total ? Math.round((done / props.total) * 100) : 0;

  const playlist = (
    <aside className="nqd-card nqd-playlist" aria-label={props.m.lesson.outline}>
      <p className="nqd-row">
        <Link href={courseHref(props.courseSlug)}>{props.courseTitle}</Link>
        <b>{props.m.common.percent(percent)}</b>
      </p>
      <Groove percent={percent} />
      <OutlineList nodes={props.outline} courseSlug={props.courseSlug} current={props.currentId} completed={props.doneIds} />
    </aside>
  );

  if (props.state === 'locked') {
    return (
      <div className="nqs-container nqd-reader">
        <div className="nqd-card">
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
    <div className="nqs-container nqd-reader">
      <article className="nqd-reader__main">
        <div className="nqd-player">
          <LessonMedia {...props} />
        </div>
        <h1>{lesson.title}</h1>
        {props.number > 0 ? <p className="nqd-muted">{props.m.lesson.step(props.number, props.total)}</p> : null}

        {props.joinedGroup ? (
          <p className="sc-join__ok" role="status">
            {props.m.auth.joined(props.joinedGroup)}
          </p>
        ) : null}

        {lesson.body ? <div className="sc-lesson__body">{lesson.body}</div> : null}
        <HomeworkCard homework={props.homework} m={props.m} number={props.f.number} buttonClass="nqs-btn nqs-btn--primary" />

        <LessonDone {...props} />

        {(previous || next) && (
          <nav className="nqd-steps-nav" aria-label={props.m.lesson.nav}>
            {previous ? (
              <Link href={lessonHref(props.courseSlug, previous._id)} rel="prev" className="nqs-btn nqs-btn--ghost">
                {props.m.lesson.previous}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={lessonHref(props.courseSlug, next._id)} rel="next" className="nqs-btn nqs-btn--primary">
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

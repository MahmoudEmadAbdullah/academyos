import Link from 'next/link';
import { HomeworkCard } from '@/views/lesson/HomeworkCard';
import { JoinCodeForm } from '@/app/courses/join-code-form';
import { OutlineList } from '@/app/courses/outline-list';
import { courseHref, lessonHref } from '@/lib/routes';
import type { LessonViewProps } from '@/views';
import { LessonDone, LessonMedia } from '@/views/lesson/LessonMedia';
import { Slots } from '../widgets/_art';

export function LessonView(props: LessonViewProps) {
  const done = props.doneIds.size;
  const percent = props.total ? Math.round((done / props.total) * 100) : 0;

  const playlist = (
    <aside className="hsd-playlist" aria-label={props.m.lesson.outline}>
      <p className="hsd-row">
        <Link href={courseHref(props.courseSlug)}>{props.courseTitle}</Link>
        <span className="hsd-chip">{props.m.common.percent(percent)}</span>
      </p>
      <Slots total={props.total || 1} done={done} now={props.number > 0 && !props.doneIds.has(props.currentId ?? '') ? props.number - 1 : undefined} large />
      <OutlineList nodes={props.outline} courseSlug={props.courseSlug} current={props.currentId} completed={props.doneIds} />
    </aside>
  );

  if (props.state === 'locked') {
    return (
      <div className="hsd-reader">
        <div className="hsd-reader__main">
        <div className="hsd-card">
          {props.title ? <h1>{props.title}</h1> : null}
          <h2>{props.m.lesson.lockedTitle}</h2>
          <p>{props.m.lesson.lockedText}</p>
          <JoinCodeForm back={props.here} error={props.joinError} />
        </div>
        </div>
        {playlist}
      </div>
    );
  }

  const { lesson, previous, next } = props;

  return (
    <div className="hsd-reader">
      <article className="hsd-reader__main">
        <div className="hsd-player hsd-player--lesson">
          <LessonMedia {...props} />
        </div>
        <header className="hsd-reader__head">
          <div>
            {props.number > 0 ? <span className="hsd-chip hsd-chip--sun">{props.m.lesson.step(props.number, props.total)}</span> : null}
            <h1>{lesson.title}</h1>
          </div>
          {previous || next ? (
            <nav className="hsd-steps-nav" aria-label={props.m.lesson.nav}>
              {previous ? (
                <Link href={lessonHref(props.courseSlug, previous._id)} rel="prev" className="hsa-btn hsa-btn--glass hsa-btn--sm">
                  {props.m.lesson.previous}
                </Link>
              ) : null}
              {next ? (
                <Link href={lessonHref(props.courseSlug, next._id)} rel="next" className="hsa-btn hsa-btn--sun hsa-btn--sm">
                  {props.m.lesson.next}
                </Link>
              ) : null}
            </nav>
          ) : null}
        </header>

        {props.joinedGroup ? (
          <p className="sc-join__ok" role="status">
            {props.m.auth.joined(props.joinedGroup)}
          </p>
        ) : null}

        {lesson.body ? <div className="sc-lesson__body hsd-reader__body">{lesson.body}</div> : null}
        <HomeworkCard homework={props.homework} m={props.m} number={props.f.number} buttonClass="hsa-btn hsa-btn--primary" />

        <LessonDone {...props} />
      </article>

      {playlist}
    </div>
  );
}

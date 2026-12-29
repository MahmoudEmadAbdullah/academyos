import Link from 'next/link';
import { HomeworkCard } from '@/views/lesson/HomeworkCard';
import { JoinCodeForm } from '@/app/courses/join-code-form';
import { OutlineList } from '@/app/courses/outline-list';
import { courseHref, lessonHref } from '@/lib/routes';
import type { LessonViewProps } from '@/views';
import { LessonDone, LessonMedia } from '@/views/lesson/LessonMedia';
import { Eyebrow } from '../widgets/_shared';

export function LessonView(props: LessonViewProps) {
  const done = props.doneIds.size;

  const playlist = (
    <aside className="adw-playlist" aria-label={props.m.lesson.outline}>
      <header className="adw-playlist__head">
        <Link href={courseHref(props.courseSlug)}>{props.courseTitle}</Link>
        <span>
          {props.f.number(done)} / {props.f.number(props.total)}
        </span>
      </header>
      <div className="adw-playlist__bar" aria-hidden="true">
        <i style={{ inlineSize: `${props.total ? Math.round((done / props.total) * 100) : 0}%` }} />
      </div>
      <OutlineList nodes={props.outline} courseSlug={props.courseSlug} current={props.currentId} completed={props.doneIds} />
    </aside>
  );

  const top = (
    <div className="adw-stage__top">
      <Link href={courseHref(props.courseSlug)} className="adw-stage__back">
        <span aria-hidden="true">→</span> {props.courseTitle}
      </Link>
      {props.number > 0 ? (
        <span className="adw-stage__step">
          {props.m.lesson.step(props.number, props.total)}
        </span>
      ) : null}
    </div>
  );

  if (props.state === 'locked') {
    return (
      <div className="adw-lesson">
        <div className="adw-stage">
          <div className="adw-container">
            {top}
            <div className="adw-stage__locked">
              <Eyebrow>{props.m.lesson.lockedTitle}</Eyebrow>
              {props.title ? <h1 className="adw-lesson__title">{props.title}</h1> : null}
              <p>{props.m.lesson.lockedText}</p>
              <JoinCodeForm back={props.here} error={props.joinError} />
            </div>
          </div>
        </div>
        <div className="adw-container adw-lesson__grid adw-lesson__grid--solo">{playlist}</div>
      </div>
    );
  }

  const { lesson, previous, next } = props;

  return (
    <div className="adw-lesson">
      <div className="adw-stage">
        <div className="adw-container">
          {top}
          <div className="adw-stage__screen">
            <LessonMedia {...props} />
          </div>
        </div>
      </div>

      <div className="adw-container adw-lesson__grid">
        <article className="adw-lesson__main">
          <h1 className="adw-lesson__title">{lesson.title}</h1>

          {props.joinedGroup ? (
            <p className="sc-join__ok" role="status">
              {props.m.auth.joined(props.joinedGroup)}
            </p>
          ) : null}

          {lesson.body ? <div className="sc-lesson__body">{lesson.body}</div> : null}
          <HomeworkCard homework={props.homework} m={props.m} number={props.f.number} buttonClass="adw-btn adw-btn--primary" />

          <LessonDone {...props} />

          {(previous || next) && (
            <nav className="adw-lesson__nav" aria-label={props.m.lesson.nav}>
              {previous ? (
                <Link href={lessonHref(props.courseSlug, previous._id)} rel="prev" className="adw-lesson__step-card">
                  <small>{props.m.lesson.previous}</small>
                  <b>{previous.title}</b>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link
                  href={lessonHref(props.courseSlug, next._id)}
                  rel="next"
                  className="adw-lesson__step-card adw-lesson__step-card--next"
                >
                  <small>{props.m.lesson.next}</small>
                  <b>{next.title}</b>
                </Link>
              ) : null}
            </nav>
          )}
        </article>

        {playlist}
      </div>
    </div>
  );
}

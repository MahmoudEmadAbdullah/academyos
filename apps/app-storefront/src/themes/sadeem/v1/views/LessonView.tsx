import Link from 'next/link';
import { HomeworkCard } from '@/views/lesson/HomeworkCard';
import { JoinCodeForm } from '@/app/courses/join-code-form';
import { OutlineList } from '@/app/courses/outline-list';
import { courseHref, lessonHref } from '@/lib/routes';
import type { LessonViewProps } from '@/views';
import { LessonDone, LessonMedia } from '@/views/lesson/LessonMedia';
import { Constellation } from '../widgets/_art';
import { Eyebrow } from '../widgets/_shared';

export function LessonView(props: LessonViewProps) {
  const done = props.doneIds.size;

  const playlist = (
    <aside className="sdm-playlist" aria-label={props.m.lesson.outline}>
      <header className="sdm-playlist__head">
        <Link href={courseHref(props.courseSlug)}>{props.courseTitle}</Link>
        <span>
          {props.f.number(done)} / {props.f.number(props.total)}
        </span>
      </header>
      <Constellation total={props.total} done={done} height={90} />
      <OutlineList nodes={props.outline} courseSlug={props.courseSlug} current={props.currentId} completed={props.doneIds} />
    </aside>
  );

  const top = (
    <div className="sdm-stage__top">
      <Link href={courseHref(props.courseSlug)} className="sdm-stage__back">
        <span aria-hidden="true">→</span> {props.courseTitle}
      </Link>
      {props.number > 0 ? (
        <span className="sdm-stage__step">
          {props.m.lesson.step(props.number, props.total)}
        </span>
      ) : null}
    </div>
  );

  if (props.state === 'locked') {
    return (
      <div className="sdm-lesson">
        <div className="sdm-stage">
          <div className="sdm-container">
            {top}
            <div className="sdm-stage__locked">
              <Eyebrow>{props.m.lesson.lockedTitle}</Eyebrow>
              {props.title ? <h1 className="sdm-lesson__title">{props.title}</h1> : null}
              <p>{props.m.lesson.lockedText}</p>
              <JoinCodeForm back={props.here} error={props.joinError} />
            </div>
          </div>
        </div>
        <div className="sdm-container sdm-lesson__grid sdm-lesson__grid--solo">{playlist}</div>
      </div>
    );
  }

  const { lesson, previous, next } = props;

  return (
    <div className="sdm-lesson">
      <div className="sdm-stage">
        <div className="sdm-container">
          {top}
          <div className="sdm-stage__screen">
            <LessonMedia {...props} />
          </div>
        </div>
      </div>

      <div className="sdm-container sdm-lesson__grid">
        <article className="sdm-lesson__main">
          <h1 className="sdm-lesson__title">{lesson.title}</h1>

          {props.joinedGroup ? (
            <p className="sc-join__ok" role="status">
              {props.m.auth.joined(props.joinedGroup)}
            </p>
          ) : null}

          {lesson.body ? <div className="sc-lesson__body">{lesson.body}</div> : null}
          <HomeworkCard homework={props.homework} m={props.m} number={props.f.number} buttonClass="sdm-btn sdm-btn--primary" />

          <LessonDone {...props} />

          {(previous || next) && (
            <nav className="sdm-lesson__nav" aria-label={props.m.lesson.nav}>
              {previous ? (
                <Link href={lessonHref(props.courseSlug, previous._id)} rel="prev" className="sdm-lesson__step-card">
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
                  className="sdm-lesson__step-card sdm-lesson__step-card--next"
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

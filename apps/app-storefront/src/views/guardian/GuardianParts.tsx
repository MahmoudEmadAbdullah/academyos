import Link from 'next/link';
import { guardianLogout } from '@/app/guardian/actions';
import { GUARDIAN_SLUG } from '@/lib/guardian-types';
import type { GuardianViewProps } from './model';
import { GuardianEmailToggle, GuardianLogin, GuardianRequestForm } from './GuardianForms';
import { GuardianReportView } from './GuardianReportView';
import { LoginRole } from './LoginRole';

export function guardianTitle(props: GuardianViewProps): { title: string; lead: string } {
  const { m } = props;
  if (props.state === 'child') return { title: props.child.name, lead: m.guardian.lead };
  if (props.state === 'report') return { title: m.guardian.report.title, lead: props.report.dayLabel };
  if (props.state === 'home') return { title: m.guardian.homeTitle, lead: m.guardian.signedInAs(props.home.email) };
  return { title: m.guardian.title, lead: m.guardian.lead };
}

export function GuardianBody({ props, buttonClass, ghostClass }: { props: GuardianViewProps; buttonClass: string; ghostClass: string }) {
  const { m } = props;
  if (props.state === 'disabled') {
    return (
      <div className="sc-gdn">
        <section className="sc-gdn__card sc-gdn__card--narrow">
          <h2 className="sc-gdn__title">{m.guardian.disabledTitle}</h2>
          <p className="sc-gdn__muted">{m.guardian.disabledText}</p>
        </section>
      </div>
    );
  }

  if (props.state === 'login') {
    return (
      <div className="sc-gdn">
        <section className="sc-gdn__card sc-gdn__card--narrow">
          <LoginRole active="guardian" />
          <GuardianLogin buttonClass={buttonClass} ghostClass={ghostClass} />
        </section>
      </div>
    );
  }

  const logout = (
    <form action={guardianLogout}>
      <button type="submit" className={ghostClass}>
        {m.guardian.logout}
      </button>
    </form>
  );

  if (props.state === 'missing') {
    return (
      <div className="sc-gdn">
        <section className="sc-gdn__card">
          <h2 className="sc-gdn__title">{m.guardian.missingTitle}</h2>
          <p className="sc-gdn__muted">{m.guardian.missingText}</p>
          <Link href={GUARDIAN_SLUG} className={buttonClass}>
            {m.guardian.back}
          </Link>
        </section>
      </div>
    );
  }

  if (props.state === 'home') {
    const { home } = props;
    return (
      <div className="sc-gdn sc-gdn--home">
        {home.children.length ? (
          <ul className="sc-gdn__children">
            {home.children.map((child) => (
              <li key={child.link}>
                <Link href={`${GUARDIAN_SLUG}?child=${encodeURIComponent(child.link)}`} className="sc-gdn__child">
                  <span className="sc-gdn__avatar" aria-hidden="true">
                    {child.name.trim().slice(0, 1)}
                  </span>
                  <span className="sc-gdn__child-text">
                    <b>{child.name}</b>
                    <small>{m.guardian.childHint}</small>
                  </span>
                  <span className={buttonClass}>{m.guardian.openChild}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <section className="sc-gdn__card sc-gdn__empty">
            <h2 className="sc-gdn__title">{m.guardian.noChildren}</h2>
            <p className="sc-gdn__muted">{m.guardian.noChildrenHint}</p>
          </section>
        )}
        {home.pending > 0 ? <p className="sc-gdn__note">{m.guardian.pending(home.pending)}</p> : null}
        {home.children.length ? (
          <section className="sc-gdn__card">
            <h2 className="sc-gdn__title">{m.guardian.report.listTitle}</h2>
            {props.reports.rows.length ? (
              <ul className="sc-gdn__reports">
                {props.reports.rows.map((row) => (
                  <li key={row._id}>
                    <Link href={`${GUARDIAN_SLUG}?report=${encodeURIComponent(row._id)}`} data-unread={!row.opened || undefined}>
                      <span>
                        <b>{row.dayLabel}</b>
                        <small>{row.children.join(m.common.sep)}</small>
                      </span>
                      {!row.opened ? <em>{m.guardian.unread}</em> : null}
                      <i aria-hidden="true">←</i>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="sc-gdn__muted">{m.guardian.report.none}</p>
            )}
            <GuardianEmailToggle muted={props.reports.emailMuted} />
          </section>
        ) : null}
        <details className="sc-gdn__card sc-gdn__settings" open={!home.children.length}>
          <summary>{m.guardian.settingsTitle}</summary>
          <GuardianRequestForm buttonClass={buttonClass} />
          <div className="sc-gdn__actions">{logout}</div>
        </details>
      </div>
    );
  }

  if (props.state === 'report') return <GuardianReportView props={props} />;

  const { child } = props;
  const g = m.guardian.glance;
  return (
    <div className="sc-gdn sc-gdn--child">
      <Link href={GUARDIAN_SLUG} className="sc-gdn__back">
        → {m.guardian.back}
      </Link>

      <section className="sc-gdn__glance" aria-label={g.title}>
        {child.glance.map((item) => (
          <article key={item.key} className="sc-gdn__stat" data-level={item.level ?? 'none'}>
            <span className="sc-gdn__ring" style={{ '--p': item.percent ?? 0 } as React.CSSProperties} aria-hidden="true">
              <b>{item.percent === null ? '—' : m.common.percent(item.percent)}</b>
            </span>
            <div>
              <h3>{g[item.key]}</h3>
              <p>{item.text ?? g.none}</p>
              {item.level ? <span className="sc-gdn__level">{g.level[item.level]}</span> : null}
            </div>
          </article>
        ))}
      </section>
      <ul className="sc-gdn__legend" aria-label={g.legendTitle}>
        {(['good', 'ok', 'watch'] as const).map((key) => (
          <li key={key} data-level={key}>
            {g.legend[key]}
          </li>
        ))}
      </ul>

      <section className="sc-gdn__card">
        <h2 className="sc-gdn__title">{m.guardian.today}</h2>
        {child.today.length ? (
          <ol className="sc-gdn__timeline">
            {child.today.map((row, index) => (
              <li key={index} data-cancelled={row.cancelled || undefined}>
                <time>{row.time}</time>
                <span>
                  <b>{row.title}</b>
                  <small>{row.cancelled ? m.guardian.cancelled : row.online ? m.guardian.online : row.place}</small>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="sc-gdn__muted">{m.guardian.noToday}</p>
        )}
      </section>

      <section className="sc-gdn__card">
        <h2 className="sc-gdn__title">{m.guardian.attendance}</h2>
        {child.attendanceRate === null ? (
          <p className="sc-gdn__muted">{m.guardian.noAttendance}</p>
        ) : (
          <>
            <ul className="sc-gdn__counts">
              {(['present', 'late', 'absent', 'excused'] as const).map((key) => (
                <li key={key} data-status={key}>
                  <b>{props.f.number(child.attendance[key])}</b>
                  <span>{m.guardian.count[key]}</span>
                </li>
              ))}
            </ul>
            {child.attendanceRecent.length ? (
              <>
                <h3 className="sc-gdn__sub">{m.guardian.recentTitle}</h3>
                <ol className="sc-gdn__recent">
                  {child.attendanceRecent.map((row, index) => (
                    <li key={index} data-status={row.status.toLowerCase()}>
                      <span>{row.day}</span>
                      <b>{m.guardian.status[row.status]}</b>
                    </li>
                  ))}
                </ol>
              </>
            ) : null}
          </>
        )}
      </section>

      <section className="sc-gdn__card">
        <h2 className="sc-gdn__title">{m.guardian.courses}</h2>
        {child.courses.length ? (
          <>
            <ul className="sc-gdn__keys">
              <li data-lesson="done">{m.guardian.lessonLegend.done}</li>
              <li data-lesson="partial">{m.guardian.lessonLegend.partial}</li>
              <li data-lesson="none">{m.guardian.lessonLegend.none}</li>
            </ul>
            {child.courses.map((course) => (
              <details key={course.title} className="sc-gdn__course">
                <summary>
                  <b>{course.title}</b>
                  <span className="sc-gdn__muted">
                    {m.guardian.progress(course.completed, course.total)} — {m.common.percent(course.percent)}
                  </span>
                  <span className="sc-gdn__bar" aria-hidden="true">
                    <span style={{ width: `${course.percent}%` }} />
                  </span>
                </summary>
                <ul className="sc-gdn__lessons">
                  {course.lessons.map((lesson, index) => (
                    <li key={index} data-lesson={lesson.completed ? 'done' : lesson.opened ? 'partial' : 'none'}>
                      <span>{lesson.title}</span>
                      {lesson.homework ? <span className="sc-gdn__tag">{m.guardian.homeworkTag}</span> : null}
                      <span className="sc-gdn__muted">
                        {lesson.completed
                          ? m.guardian.completed
                          : lesson.watched !== null && lesson.opened
                            ? m.guardian.watched(lesson.watched)
                            : lesson.opened
                              ? ''
                              : m.guardian.notOpened}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </>
        ) : (
          <p className="sc-gdn__muted">{m.guardian.noCourses}</p>
        )}
      </section>

      <section className="sc-gdn__card">
        <h2 className="sc-gdn__title">{m.guardian.assessments}</h2>
        {child.assessments.length ? (
          <ul className="sc-gdn__grades">
            {child.assessments.map((row, index) => (
              <li key={index} data-state={row.state} data-level={row.percent === null ? undefined : row.percent >= 85 ? 'good' : row.percent >= 65 ? 'ok' : 'watch'}>
                <span className="sc-gdn__grade-main">
                  <span className="sc-gdn__tag">{row.homework ? m.guardian.homework : m.guardian.exam}</span>
                  <b>{row.title}</b>
                  {row.state === 'not_started' && row.due ? <small>{m.guardian.due(row.due)}</small> : null}
                </span>
                {row.state === 'result' && row.score !== null ? (
                  <span className="sc-gdn__score">
                    <b>{row.percent !== null ? m.common.percent(row.percent) : ''}</b>
                    <small>
                      {props.f.number(row.score)} / {props.f.number(row.maxScore ?? 0)}
                    </small>
                  </span>
                ) : (
                  <span className="sc-gdn__state">{m.guardian.state[row.state]}</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="sc-gdn__muted">{m.guardian.noAssessments}</p>
        )}
      </section>
    </div>
  );
}

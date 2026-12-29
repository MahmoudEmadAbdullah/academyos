import Link from 'next/link';
import { courseHref } from '@/lib/routes';
import type { ProfileViewProps } from '@/views';
import { Media } from '../widgets/_art';
import { Icon } from '../widgets/_icons';
import { Eyebrow } from '../widgets/_shared';

export function ProfileView({ m, f, profile, stats }: ProfileViewProps) {
  if (!profile || !stats) {
    return (
      <div className="acd-container acd-profile acd-profile--missing">
        <div className="acd-empty">
          <Icon name="lock" size={30} />
          <h1>{m.profile.unavailableTitle}</h1>
          <p>{m.profile.unavailableText}</p>
        </div>
      </div>
    );
  }

  const name = profile.name ?? m.reviews.anonymous;

  return (
    <div className="acd-profile">
      <header className="acd-profile__top">
        <div className="acd-ctop__paper" aria-hidden="true" />
        <div className="acd-glow acd-profile__glow" aria-hidden="true" />
        <div className="acd-container acd-profile__id">
          <span className="acd-profile__avatar" aria-hidden="true">
            {name.trim().charAt(0)}
          </span>
          <div>
            <Eyebrow>{m.profile.eyebrow}</Eyebrow>
            <h1>{name}</h1>
            <p>
              {m.profile.memberSince(f.date(profile.joinedAt))}
              {m.common.sep}
              {m.profile.updated(f.date(profile.generatedAt))}
            </p>
          </div>
        </div>
      </header>

      <div className="acd-container acd-profile__body">
        <ul className="acd-kpis">
          <li>
            <span>
              <b>{f.number(stats.started)}</b>
              <span>{m.profile.stats.courses}</span>
            </span>
          </li>
          <li>
            <span>
              <b>{f.number(stats.finished)}</b>
              <span>{m.profile.stats.finished}</span>
            </span>
          </li>
          <li>
            <span>
              <b>{f.number(stats.certificates)}</b>
              <span>{m.profile.stats.certificates}</span>
            </span>
          </li>
          <li>
            <span>
              <b>{stats.average === null ? '—' : m.common.percent(stats.average)}</b>
              <span>{m.profile.stats.average}</span>
            </span>
          </li>
        </ul>

        {stats.empty ? <p className="acd-note">{m.profile.nothing}</p> : null}

        {profile.courses.length ? (
          <section className="acd-profile__block" aria-labelledby="profile-courses">
            <h2 id="profile-courses">{m.profile.courses}</h2>
            <ul className="acd-profile__courses">
              {profile.courses.map((course) => {
                const percent = course.total ? Math.round((course.completed / course.total) * 100) : 0;
                return (
                  <li key={course.slug}>
                    <Link href={courseHref(course.slug)} className="acd-profile__course">
                      <span className="acd-profile__cover">
                        <Media src={course.cover} alt="" seed={`course-${course.title}`} width={160} height={110} />
                      </span>
                      <span className="acd-profile__course-body">
                        <b>{course.title}</b>
                        <span className="acd-bar" aria-hidden="true">
                          <i style={{ inlineSize: `${percent}%` }} />
                        </span>
                        <small>
                          {course.finished ? (
                            <span className="acd-profile__done">
                              <Icon name="check" size={13} />
                              {m.profile.finished}
                            </span>
                          ) : (
                            m.profile.progress(course.completed, course.total)
                          )}
                        </small>
                      </span>
                      <span className="acd-profile__percent">{m.common.percent(percent)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <div className="acd-profile__grid">
          {profile.exams.length ? (
            <section className="acd-profile__block" aria-labelledby="profile-exams">
              <h2 id="profile-exams">{m.profile.exams}</h2>
              <ul className="acd-profile__exams">
                {profile.exams.map((exam, index) => {
                  const percent = exam.maxScore ? Math.round((exam.score / exam.maxScore) * 100) : 0;
                  return (
                    <li key={`${exam.title}-${index}`}>
                      <span>
                        <b>{exam.title}</b>
                        {exam.at ? <small>{f.date(exam.at)}</small> : null}
                      </span>
                      <span className="acd-profile__score">
                        <b>
                          {f.number(exam.score, 1)} / {f.number(exam.maxScore, 1)}
                        </b>
                        <i style={{ ['--p' as string]: `${percent}%` }} aria-hidden="true" />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {profile.practice ? (
            <section className="acd-profile__block acd-profile__practice" aria-labelledby="profile-practice">
              <h2 id="profile-practice">{m.profile.practice}</h2>
              <div className="acd-profile__streak">
                <Icon name="flame" size={26} />
                <span>
                  <b>{m.profile.streak(profile.practice.streak)}</b>
                  <small>{m.profile.best(profile.practice.bestStreak)}</small>
                </span>
                {stats.accuracy !== null ? (
                  <span className="acd-profile__ring" style={{ ['--p' as string]: `${stats.accuracy}%` }}>
                    <b>{m.common.percent(stats.accuracy)}</b>
                    <small>{m.profile.accuracy}</small>
                  </span>
                ) : null}
              </div>
              {profile.practice.topics.length ? (
                <>
                  <h3>{m.profile.topics}</h3>
                  <ul className="acd-profile__topics">
                    {profile.practice.topics.map((topic) => (
                      <li key={topic.tag}>
                        <span>{topic.tag}</span>
                        <span className="acd-bar" aria-hidden="true">
                          <i style={{ inlineSize: `${topic.percent}%` }} />
                        </span>
                        <small>{m.common.percent(topic.percent)}</small>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>
          ) : null}
        </div>

        {profile.certificates.length ? (
          <section className="acd-profile__block" aria-labelledby="profile-certs">
            <h2 id="profile-certs">{m.profile.certificates}</h2>
            <ul className="acd-profile__certs">
              {profile.certificates.map((certificate) => (
                <li key={certificate.code}>
                  <span className="acd-profile__seal" aria-hidden="true">
                    <Icon name="award" size={22} />
                  </span>
                  <span>
                    <b>{certificate.courseTitle}</b>
                    <small>{f.date(certificate.issuedAt)}</small>
                  </span>
                  <Link href={`/certificates/${certificate.code}`} className="acd-link">
                    {m.profile.verify}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

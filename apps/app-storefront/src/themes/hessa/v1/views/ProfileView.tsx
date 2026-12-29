import Link from 'next/link';
import { SafeImage } from '@/components/SafeImage';
import { courseHref } from '@/lib/routes';
import type { ProfileViewProps } from '@/views';
import { Medal } from '../widgets/_art';
import { Eyebrow } from '../widgets/_shared';

export function ProfileView({ m, f, profile, stats }: ProfileViewProps) {
  if (!profile || !stats) {
    return (
      <div className="hsa-profile">
        <header className="hsa-me__hero">
          <div className="hsa-container hsa-profile__missing">
            <Medal size={44} />
            <h1 className="hsa-page-title">{m.profile.unavailableTitle}</h1>
            <p className="hsa-page-lead">{m.profile.unavailableText}</p>
          </div>
        </header>
      </div>
    );
  }

  const name = profile.name ?? m.reviews.anonymous;

  return (
    <div className="hsa-profile">
      <header className="hsa-me__hero hsa-profile__hero">
        <div className="hsa-container">
          <Eyebrow>{m.profile.eyebrow}</Eyebrow>
          <h1 className="hsa-profile__name">{name}</h1>
          <p className="hsa-me__meta">
            <span>{m.profile.memberSince(f.date(profile.joinedAt))}</span>
            <span>{m.profile.updated(f.date(profile.generatedAt))}</span>
          </p>

          <ul className="hsa-me__stats">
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
                <b className="hsa-exams__avg">{stats.average === null ? '—' : m.common.percent(stats.average)}</b>
                <span>{m.profile.stats.average}</span>
              </span>
            </li>
          </ul>
        </div>
      </header>

      <div className="hsa-container hsa-profile__body">
        {stats.empty ? <p className="hsa-page-lead">{m.profile.nothing}</p> : null}

        {profile.certificates.length ? (
          <section className="hsa-profile__block" aria-labelledby="profile-certs">
            <h2 id="profile-certs">{m.profile.certificates}</h2>
            <ul className="hsa-profile__certs">
              {profile.certificates.map((certificate) => (
                <li key={certificate.code}>
                  <Medal size={38} />
                  <b>{certificate.courseTitle}</b>
                  <small>{f.date(certificate.issuedAt)}</small>
                  <Link href={`/certificates/${certificate.code}`}>{m.profile.verify}</Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {profile.courses.length ? (
          <section className="hsa-profile__block" aria-labelledby="profile-courses">
            <h2 id="profile-courses">{m.profile.courses}</h2>
            <ul className="hsa-profile__courses">
              {profile.courses.map((course) => {
                const percent = course.total ? Math.round((course.completed / course.total) * 100) : 0;
                return (
                  <li key={course.slug}>
                    <Link href={courseHref(course.slug)} className="hsa-profile__poster">
                      {course.cover ? (
                        <SafeImage src={course.cover} alt="" width={420} height={280} sizes="(max-width: 720px) 90vw, 320px" />
                      ) : (
                        <span className="hsa-profile__poster-blank" aria-hidden="true" />
                      )}
                      <span className="hsa-profile__poster-shade" aria-hidden="true" />
                      <span className="hsa-profile__poster-body">
                        <b>{course.title}</b>
                        <small>{course.finished ? m.profile.finished : m.profile.progress(course.completed, course.total)}</small>
                        <i aria-hidden="true">
                          <em style={{ inlineSize: `${percent}%` }} />
                        </i>
                      </span>
                      <span className="hsa-profile__poster-percent">{m.common.percent(percent)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <div className="hsa-profile__split">
          {profile.exams.length ? (
            <section className="hsa-profile__block" aria-labelledby="profile-exams">
              <h2 id="profile-exams">{m.profile.exams}</h2>
              <ol className="hsa-profile__timeline">
                {profile.exams.map((exam, index) => (
                  <li key={`${exam.title}-${index}`}>
                    <span>
                      <b>{exam.title}</b>
                      {exam.at ? <small>{f.date(exam.at)}</small> : null}
                    </span>
                    <strong>
                      {f.number(exam.score, 1)}
                      <small> / {f.number(exam.maxScore, 1)}</small>
                    </strong>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {profile.practice ? (
            <section className="hsa-profile__block hsa-profile__practice" aria-labelledby="profile-practice">
              <h2 id="profile-practice">{m.profile.practice}</h2>
              <div className="hsa-profile__streak">
                <span>
                  <b>{m.profile.streak(profile.practice.streak)}</b>
                  <small>{m.profile.best(profile.practice.bestStreak)}</small>
                </span>
                {stats.accuracy !== null ? (
                  <span className="hsa-profile__ring" style={{ ['--p' as string]: `${stats.accuracy}%` }}>
                    <b>{m.common.percent(stats.accuracy)}</b>
                    <small>{m.profile.accuracy}</small>
                  </span>
                ) : null}
              </div>
              {profile.practice.topics.length ? (
                <>
                  <h3>{m.profile.topics}</h3>
                  <ul className="hsa-profile__topics">
                    {profile.practice.topics.map((topic) => (
                      <li key={topic.tag}>
                        <span>{topic.tag}</span>
                        <i aria-hidden="true">
                          <em style={{ inlineSize: `${topic.percent}%` }} />
                        </i>
                        <small>{m.common.percent(topic.percent)}</small>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

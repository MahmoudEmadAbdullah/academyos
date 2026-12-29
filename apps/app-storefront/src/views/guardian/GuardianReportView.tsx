import Link from 'next/link';
import { GUARDIAN_SLUG } from '@/lib/guardian-types';
import type { GuardianViewProps } from './model';

type ReportProps = Extract<GuardianViewProps, { state: 'report' }>;

export function GuardianReportView({ props }: { props: ReportProps }) {
  const { m, report } = props;
  const t = m.guardian.report;
  return (
    <div className="sc-gdn">
      <Link href={GUARDIAN_SLUG} className="sc-gdn__back">
        → {m.guardian.back}
      </Link>
      {report.children.map((child) => (
        <section key={child.name} className="sc-gdn__card">
          <h2 className="sc-gdn__title">{child.name}</h2>

          {(['weekly', 'monthly'] as const).map((key) => {
            const period = child[key];
            if (!period) return null;
            const stats = [
              { label: t.period.attendance, value: period.attendanceRate === null ? '—' : t.period.percent(period.attendanceRate), hint: t.period.sessions(period.present + period.late, period.present + period.late + period.absent) },
              { label: t.period.lessons, value: String(period.lessons) },
              { label: t.period.average, value: period.average === null ? '—' : t.period.percent(period.average), hint: t.period.results(period.results) },
              { label: t.period.homework, value: String(period.submitted), hint: period.missed ? t.period.missed(period.missed) : undefined },
            ];
            return (
              <div key={key} className="sc-gdn__period" data-period={key}>
                <h3>{t.period[key]}</h3>
                <ul className="sc-gdn__stats">
                  {stats.map((stat) => (
                    <li key={stat.label}>
                      <b>{stat.value}</b>
                      <span>{stat.label}</span>
                      {stat.hint ? <small>{stat.hint}</small> : null}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

          {child.attendance.length ? (
            <div className="sc-gdn__block">
              <h3>{t.attendance}</h3>
              <ul className="sc-gdn__list">
                {child.attendance.map((row, index) => (
                  <li key={index} data-status={row.status.toLowerCase()}>
                    <span>{row.title}</span>
                    <span className="sc-gdn__muted">{row.time}</span>
                    <b className="sc-gdn__status">{row.status === 'LATE' && row.lateMinutes ? t.lateBy(row.lateMinutes) : m.guardian.status[row.status]}</b>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {child.lessons.length ? (
            <div className="sc-gdn__block">
              <h3>{t.lessons}</h3>
              <ul className="sc-gdn__list">
                {child.lessons.map((row, index) => (
                  <li key={index}>
                    <span>{row.title}</span>
                    <span className="sc-gdn__muted">{row.course}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {child.results.length || child.submitted.length || child.missed.length ? (
            <div className="sc-gdn__block">
              <h3>{t.assessments}</h3>
              <ul className="sc-gdn__list">
                {child.results.map((row, index) => (
                  <li key={`r${index}`} data-state="result">
                    <span>
                      {row.title} <span className="sc-gdn__tag">{row.homework ? m.guardian.homework : m.guardian.exam}</span>
                    </span>
                    <b>{`${row.score} / ${row.maxScore}`}</b>
                  </li>
                ))}
                {child.submitted.map((row, index) => (
                  <li key={`s${index}`} data-state="submitted">
                    <span>
                      {row.title} <span className="sc-gdn__tag">{row.homework ? m.guardian.homework : m.guardian.exam}</span>
                    </span>
                    <span className="sc-gdn__muted">{t.submitted}</span>
                  </li>
                ))}
                {child.missed.map((row, index) => (
                  <li key={`m${index}`} data-state="missed">
                    <span>
                      {row.title} <span className="sc-gdn__tag">{row.homework ? m.guardian.homework : m.guardian.exam}</span>
                    </span>
                    <b className="sc-gdn__status">{m.guardian.state.missed}</b>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {child.due.length ? (
            <div className="sc-gdn__block">
              <h3>{t.due}</h3>
              <ul className="sc-gdn__list">
                {child.due.map((row, index) => (
                  <li key={index}>
                    <span>
                      {row.title} <span className="sc-gdn__tag">{row.homework ? m.guardian.homework : m.guardian.exam}</span>
                    </span>
                    <span className="sc-gdn__muted">{m.guardian.due(row.when)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {child.updates.length ? (
            <div className="sc-gdn__block">
              <h3>{t.updates}</h3>
              <ul className="sc-gdn__list">
                {child.updates.map((row, index) => (
                  <li key={index}>
                    <span>
                      {row.kind === 'attendance'
                        ? t.attendanceUpdate(row.title, row.when, row.statusFrom ? m.guardian.status[row.statusFrom] : '—', row.statusTo ? m.guardian.status[row.statusTo] : '—')
                        : t.gradeUpdate(row.title, row.scoreFrom ?? 0, row.scoreTo ?? 0, row.maxScore ?? 0)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ))}
    </div>
  );
}

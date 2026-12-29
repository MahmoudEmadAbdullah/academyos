import { SafeImage } from '@/components/SafeImage';
import { SmartLink } from '@/components/SmartLink';
import { FormattedText } from '@/components/FormattedText';
import type { Messages } from '@/lib/i18n';
import Link from 'next/link';
import { courseHref } from '@/lib/routes';
import type { CourseInstructor, StoreInstructorProfile, StoreInstructorSlot } from '@/lib/instructor-types';

function Portrait({ name, photo, size }: { name: string; photo: string | null; size: number }) {
  return (
    <span className="sc-tutor__portrait" style={{ width: size, height: size }}>
      <SafeImage
        src={photo ?? undefined}
        alt=""
        width={size * 2}
        height={size * 2}
        className="sc-tutor__photo"
        fallback={
          <span className="sc-tutor__initial" aria-hidden="true">
            {name.trim().charAt(0) || '?'}
          </span>
        }
      />
    </span>
  );
}

export function CourseInstructors({ instructors, m, className }: { instructors: CourseInstructor[]; m: Messages; className?: string }) {
  if (!instructors.length) return null;
  const t = m.instructors;

  return (
    <section className={['sc-tutors', className].filter(Boolean).join(' ')} aria-labelledby="tutors-title">
      <h2 id="tutors-title" className="sc-tutors__title">
        {t.heading(instructors.length)}
      </h2>
      <div className="sc-tutors__list">
        {instructors.map((person, index) => (
          <SmartLink key={person.slug} href={person.href} className="sc-tutor">
            <Portrait name={person.name} photo={person.photo} size={index === 0 ? 76 : 60} />
            <span className="sc-tutor__body">
              <span className="sc-tutor__name">
                {person.name}
                {instructors.length > 1 && index === 0 ? <span className="sc-tutor__lead">{t.lead}</span> : null}
              </span>
              {person.title ? <span className="sc-tutor__role">{person.title}</span> : null}
              {person.courses > 0 ? (
                <span className="sc-tutor__count">
                  <b>{t.courses(person.courses)}</b> {t.onPlatform}
                </span>
              ) : null}
            </span>
            <span className="sc-tutor__go">
              <span className="sc-tutor__go-label">{t.viewProfile}</span>
              <svg className="sc-tutor__arrow" viewBox="0 0 24 24" width={18} height={18} aria-hidden="true">
                <path d="M19 12H5m0 0 6-6m-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </SmartLink>
        ))}
      </div>
    </section>
  );
}

export function InstructorHero({ instructor, m, rating }: { instructor: StoreInstructorProfile; m: Messages; rating: string | null }) {
  const t = m.instructors;

  return (
    <header className="sc-tutor-hero">
      <Portrait name={instructor.name} photo={instructor.photo} size={148} />
      <div className="sc-tutor-hero__body">
        <h1 className="sc-tutor-hero__name">{instructor.name}</h1>
        {instructor.title ? <p className="sc-tutor-hero__role">{instructor.title}</p> : null}
        <ul className="sc-tutor-hero__stats">
          <li>
            <b>{t.courses(instructor.courses)}</b> {instructor.courses > 0 ? t.onPlatform : null}
          </li>
          {rating ? (
            <li>
              <span aria-hidden="true">★</span> {rating}
            </li>
          ) : null}
        </ul>
        {instructor.subjects.length ? (
          <ul className="sc-tutor-hero__subjects">
            {instructor.subjects.map((subject) => (
              <li key={subject}>{subject}</li>
            ))}
          </ul>
        ) : null}
        {instructor.bio ? (
          <div className="sc-tutor-hero__bio">
            <h2>{t.about}</h2>
            <FormattedText text={instructor.bio} />
          </div>
        ) : null}
      </div>
    </header>
  );
}

export function InstructorGrid({
  instructors,
  m,
  stars,
}: {
  instructors: StoreInstructorProfile[];
  m: Messages;
  stars: (instructor: StoreInstructorProfile) => string | null;
}) {
  const t = m.instructors;

  return (
    <ul className="sc-tutor-grid">
      {instructors.map((person) => {
        const rating = stars(person);
        return (
          <li key={person.slug}>
            <SmartLink href={person.href} className="sc-tutor-card">
              <Portrait name={person.name} photo={person.photo} size={112} />
              <span className="sc-tutor-card__name">{person.name}</span>
              {person.title ? <span className="sc-tutor-card__role">{person.title}</span> : null}
              {person.subjects.length ? (
                <span className="sc-tutor-card__subjects">
                  {person.subjects.slice(0, 3).map((subject) => (
                    <span key={subject}>{subject}</span>
                  ))}
                </span>
              ) : null}
              <span className="sc-tutor-card__foot">
                <span>
                  <b>{t.courses(person.courses)}</b>
                </span>
                {rating ? (
                  <span>
                    <span aria-hidden="true">★</span> {rating}
                  </span>
                ) : null}
              </span>
            </SmartLink>
          </li>
        );
      })}
    </ul>
  );
}

export function InstructorSchedule({ slots, m, locale, name }: { slots: StoreInstructorSlot[]; m: Messages; locale: string; name: string }) {
  return <WeekGrid slots={slots} m={m} locale={locale} id="tutor-schedule" title={m.instructors.schedule} lead={m.instructors.scheduleLead(name)} className="sc-container" />;
}

export function CourseSchedule({ slots, m, locale }: { slots: StoreInstructorSlot[]; m: Messages; locale: string }) {
  return <WeekGrid slots={slots} m={m} locale={locale} id="course-schedule" title={m.instructors.courseSchedule} lead={m.instructors.courseScheduleLead} byGroup />;
}

function WeekGrid({
  slots,
  m,
  locale,
  id,
  title,
  lead,
  className,
  byGroup = false,
}: {
  slots: StoreInstructorSlot[];
  m: Messages;
  locale: string;
  id: string;
  title: string;
  lead: string;
  className?: string;
  byGroup?: boolean;
}) {
  if (!slots.length) return null;
  const tag = locale === 'en' ? 'en-GB' : 'ar-EG';
  const dayName = new Intl.DateTimeFormat(tag, { weekday: 'long', timeZone: 'UTC' });
  const clock = new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
  const num = new Intl.NumberFormat(tag);
  const at = (time: string) => clock.format(new Date(Date.UTC(2000, 0, 1, Number(time.slice(0, 2)), Number(time.slice(3, 5)))));
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const ONLINE = '__online';
  const colOf = (slot: StoreInstructorSlot) => (slot.online ? ONLINE : (slot.place ?? '—'));
  const places = [...new Set(slots.filter((slot) => !slot.online).map(colOf))];
  const columns = [
    ...places.map((key) => ({ key, label: key, online: false })),
    ...(slots.some((slot) => slot.online) ? [{ key: ONLINE, label: m.instructors.online, online: true }] : []),
  ];
  const days = [6, 0, 1, 2, 3, 4, 5].filter((day) => slots.some((slot) => slot.weekday === day));

  return (
    <section className={[className, 'sc-tutor-schedule'].filter(Boolean).join(' ')} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <p>{lead}</p>
      <div className="sc-tgrid" role="region" aria-labelledby={id} tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col" className="sc-tgrid__day">
                <GridIcon kind="day" />
                {m.instructors.gridDay}
              </th>
              <th scope="col" className="sc-tgrid__time">
                <GridIcon kind="time" />
                {m.instructors.gridTime}
              </th>
              {columns.map((column) => (
                <th key={column.key} scope="col">
                  <GridIcon kind={column.online ? 'online' : 'place'} />
                  <span>{column.label}</span>
                  <em>{num.format(slots.filter((slot) => colOf(slot) === column.key).length)}</em>
                </th>
              ))}
            </tr>
          </thead>
          {days.map((day) => {
            const mine = slots.filter((slot) => slot.weekday === day);
            const ranges = [...new Map(mine.map((slot) => [`${slot.start}-${slot.end}`, slot])).values()].sort(
              (a, b) => minutes(a.start) - minutes(b.start) || minutes(a.end) - minutes(b.end),
            );
            return (
              <tbody key={day}>
                {ranges.map((range, index) => (
                  <tr key={`${range.start}-${range.end}`}>
                    {index === 0 ? (
                      <th scope="rowgroup" rowSpan={ranges.length} className="sc-tgrid__dayname">
                        <b>{dayName.format(new Date(Date.UTC(2026, 10, 15 + day)))}</b>
                        <small>{m.instructors.gridCount(mine.length, num.format(mine.length))}</small>
                      </th>
                    ) : null}
                    <td className="sc-tgrid__clock">
                      <b>{at(range.start)}</b>
                      <small>– {at(range.end)}</small>
                    </td>
                    {columns.map((column) => (
                      <td key={column.key}>
                        {mine
                          .filter((slot) => slot.start === range.start && slot.end === range.end && colOf(slot) === column.key)
                          .map((slot, k) => (
                            <div key={k} className="sc-tgrid__slot">
                              {byGroup ? (
                                <b>{slot.group ?? slot.title}</b>
                              ) : slot.courseSlug ? (
                                <Link href={courseHref(slot.courseSlug)}>
                                  <b>{slot.courseTitle}</b>
                                </Link>
                              ) : (
                                <b>{slot.courseTitle ?? slot.title}</b>
                              )}
                              {slot.group && !byGroup ? <small>{slot.group}</small> : null}
                            </div>
                          ))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            );
          })}
        </table>
      </div>
    </section>
  );
}

function GridIcon({ kind }: { kind: 'day' | 'time' | 'place' | 'online' }) {
  const path =
    kind === 'day'
      ? 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'
      : kind === 'time'
        ? 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z'
        : kind === 'place'
          ? 'M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'
          : 'M15 10l4.5-2.5v9L15 14M4 7h11v10H4z';
  return (
    <svg className="sc-tgrid__icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

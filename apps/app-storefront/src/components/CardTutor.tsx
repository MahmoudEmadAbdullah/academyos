import { SafeImage } from '@/components/SafeImage';

export interface CardTutorData {
  name: string;
  photo: string | null;
}

export function CardTutor({ tutor, caption, className }: { tutor: CardTutorData; caption: string; className?: string }) {
  return (
    <span className={['sc-card-tutor', className].filter(Boolean).join(' ')}>
      <span className="sc-card-tutor__face">
        <SafeImage
          src={tutor.photo ?? undefined}
          alt=""
          width={72}
          height={72}
          className="sc-card-tutor__photo"
          fallback={
            <span className="sc-card-tutor__initial" aria-hidden="true">
              {tutor.name.trim().charAt(0) || '?'}
            </span>
          }
        />
      </span>
      <span className="sc-card-tutor__text">
        <span className="sc-card-tutor__caption">{caption}</span>
        <span className="sc-card-tutor__name">{tutor.name}</span>
      </span>
    </span>
  );
}

export function blockTutor(settings: { instructor?: unknown; instructorPhoto?: unknown }): CardTutorData | undefined {
  return typeof settings.instructor === 'string' && settings.instructor
    ? { name: settings.instructor, photo: typeof settings.instructorPhoto === 'string' ? settings.instructorPhoto : null }
    : undefined;
}

export function courseTutor(course: { instructors?: { name: string; photo: string | null }[] }): CardTutorData | undefined {
  const lead = course.instructors?.[0];
  return lead ? { name: lead.name, photo: lead.photo } : undefined;
}

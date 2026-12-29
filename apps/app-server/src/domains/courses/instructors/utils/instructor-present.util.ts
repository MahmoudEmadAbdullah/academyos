import { instructorPath } from 'src/shared/constants';

export interface StoreInstructor {
  id: string;
  slug: string;
  href: string;
  name: string;
  title: string | null;
  bio: string | null;
  photo: string | null;
  subjects: string[];
}

interface InstructorLike {
  _id: unknown;
  slug: string;
  name: string;
  title?: string | null;
  bio?: string | null;
  photo?: string | null;
  subjects?: string[];
}

export function toStoreInstructor(row: InstructorLike): StoreInstructor {
  return {
    id: String(row._id),
    slug: row.slug,
    href: instructorPath(row.slug),
    name: row.name,
    title: row.title ?? null,
    bio: row.bio ?? null,
    photo: row.photo ?? null,
    subjects: row.subjects ?? [],
  };
}

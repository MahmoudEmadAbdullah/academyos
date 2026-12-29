import { cache } from 'react';
import { resolveHost } from './host';
import { MY_STUDENT_CARD } from './queries';
import { studentRequest } from './student-session';

export type MyStudentCard = { code: string; version: number; token: string; svg: string };

export const getMyStudentCard = cache(async (): Promise<MyStudentCard | null> => {
  try {
    const data = await studentRequest<{ myStudentCard: { card: MyStudentCard | null } }>(MY_STUDENT_CARD, { host: await resolveHost() });
    return data.myStudentCard.card;
  } catch {
    return null;
  }
});

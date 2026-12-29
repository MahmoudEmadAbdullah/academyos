import { resolveHost } from './host';
import { MY_SCHEDULE } from './queries';
import { studentRequest } from './student-session';
import type { ScheduleItem } from './schedule-types';

export type { ScheduleItem } from './schedule-types';

export async function getMySchedule(from: Date, to: Date): Promise<{ items: ScheduleItem[]; now: string } | null> {
  try {
    const data = await studentRequest<{
      mySchedule: { items: ScheduleItem[]; now: string };
    }>(MY_SCHEDULE, {
      host: await resolveHost(),
      from: from.toISOString(),
      to: to.toISOString(),
    });
    return data.mySchedule;
  } catch {
    return null;
  }
}

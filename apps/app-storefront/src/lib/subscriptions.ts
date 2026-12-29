import { cache } from 'react';
import { resolveHost } from './host';
import { MY_STUDENT_SUBSCRIPTIONS } from './queries';
import { studentRequest } from './student-session';

export type MySubscriptionState = 'active' | 'grace' | 'overdue' | 'frozen' | 'scheduled' | 'ended';
export type MySubscription = {
  _id: string;
  kind: 'custom' | 'group' | 'online' | 'grant';
  title: string;
  state: MySubscriptionState;
  accessUntil: string | null;
  dueMinor: number;
  currency: string | null;
  renewCourse: string | null;
};

export const getMySubscriptions = cache(async (): Promise<MySubscription[]> => {
  try {
    const data = await studentRequest<{ myStudentSubscriptions: { subscriptions: MySubscription[] } }>(MY_STUDENT_SUBSCRIPTIONS, { host: await resolveHost() });
    return data.myStudentSubscriptions.subscriptions;
  } catch {
    return [];
  }
});

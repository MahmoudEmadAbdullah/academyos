import { BusinessEvents } from '@academyos/enums';

export const STUDENT_ACTIVITY_EVENTS: readonly string[] = [
  BusinessEvents.STUDENT_REGISTERED,
  BusinessEvents.PROOF_SUBMITTED,
  BusinessEvents.ORDER_PAID,
  BusinessEvents.ENROLLMENT_GRANTED,
  BusinessEvents.EXAM_SUBMITTED,
  BusinessEvents.COURSE_COMPLETED,
  BusinessEvents.CERTIFICATE_ISSUED,
];

export const actionArea = (action: string): string => action.split('.')[0];

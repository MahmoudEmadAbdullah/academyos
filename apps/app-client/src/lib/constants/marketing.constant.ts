import { CUSTOMER_SEGMENTS, HEARD_FROM_OPTIONS, STUDENT_BANDS } from "@academyos/constants";

export { CUSTOMER_SEGMENTS, HEARD_FROM_OPTIONS, STUDENT_BANDS };

export type HeardFrom = (typeof HEARD_FROM_OPTIONS)[number];

export type CustomerSegment = (typeof CUSTOMER_SEGMENTS)[number];

export type StudentBand = (typeof STUDENT_BANDS)[number];

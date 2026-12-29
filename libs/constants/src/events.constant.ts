export const VISIT_DIMENSIONS = ['device', 'browser', 'os', 'country', 'city'] as const;

export type VisitDimension = (typeof VISIT_DIMENSIONS)[number];

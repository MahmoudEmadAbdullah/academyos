export const INSIGHT_ACTIONS = [
  'courses',
  'offers',
  'theme',
  'students',
  'payment_methods',
  'domains',
  'analytics',
] as const;

export type InsightAction = (typeof INSIGHT_ACTIONS)[number];

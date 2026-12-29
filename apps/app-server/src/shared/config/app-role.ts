export type AppRole = 'all' | 'api' | 'worker';

const ROLES: readonly AppRole[] = ['all', 'api', 'worker'];

export const appRole = (): AppRole => {
  const value = (process.env.APP_ROLE ?? 'all').trim().toLowerCase() as AppRole;
  return ROLES.includes(value) ? value : 'all';
};

export const runsBackgroundWork = (): boolean => appRole() !== 'api';

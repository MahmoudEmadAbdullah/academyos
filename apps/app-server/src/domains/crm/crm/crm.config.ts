export function crmAutoAssignEnabled(): boolean {
  const raw = process.env.CRM_AUTO_ASSIGN?.trim().toLowerCase();
  return raw === 'on' || raw === 'true' || raw === '1';
}

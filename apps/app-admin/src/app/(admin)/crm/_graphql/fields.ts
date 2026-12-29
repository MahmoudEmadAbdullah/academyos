export const CONTACT_FIELDS = `
  id userId name phone email source
  owner { id name }
  assignedAt lifecycle daysLeft planName platformsCount
  firstTouchAt lastTouchAt nextTaskAt slaDueAt slaOverdue waitingSince waitingDueAt
  openDeal { id kind stage amountMinor }
  archived createdAt
`;

export const TASK_FIELDS = `id contactId dealId kind title dueAt status overdue assignee { id name }`;

export const DEAL_FIELDS = `
  id contactId platformId kind stage stageEnteredAt status probability targetPlan amountMinor expectedCloseAt
  owner { id name } closedAt wonAmountMinor reversed attribution lostReason lostNote createdAt
`;

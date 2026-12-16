import type {HandoverPlan, State, VatCover} from './types.ts';
import {coverIsActive, parisToday, validPortfolioDate} from './vat-portfolio.ts';

// Tax deadlines are calendar days, not instants in the viewer's time zone.
const calendarDay = new Intl.DateTimeFormat('fr-FR', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
export function vatDateLabel(day?: string | null) {
  return day && validPortfolioDate(day) ? calendarDay.format(new Date(day)) : 'À confirmer';
}

export function vatCoverIndex(data: Pick<State, 'handoverPlans' | 'vatCovers'>, today = parisToday()) {
  const plans = new Map(data.handoverPlans?.map(plan => [plan.id, plan]));
  const index = new Map<string, {journal: VatCover[]; active?: VatCover}>();
  for (const cover of data.vatCovers || []) {
    const plan = plans.get(cover.planId);
    if (!plan?.vat || !plan.client || cover.client !== plan.client || cover.campaignId !== plan.campaignId) continue;
    if (!index.has(plan.id)) index.set(plan.id, {journal: []});
    const record = index.get(plan.id)!;
    record.journal.push(cover);
    if (coverIsActive(cover, today)) record.active = cover;
  }
  return index;
}

export function vatChecklistTasks(data: Pick<State, 'tasks' | 'user'>, plan: HandoverPlan) {
  // Older dossier-wide tasks have no campaign. Keep them accessible in this dossier.
  return data.tasks.filter(task => task.client === plan.client && task.ownerId === data.user.id &&
    (!task.campaignId || task.campaignId === plan.campaignId) &&
    (!task.vatFollowUp || task.vatFollowUp.planId === plan.id));
}

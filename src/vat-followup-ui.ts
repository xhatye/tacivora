import type {Campaign, Client, HandoverPlan, State, Task, VatCover, VatCoverEntry} from './types';
import {validPortfolioDate} from './vat-portfolio.ts';

export const followUpTitleMax = 300;

export function coverMatchesPlan(cover: VatCover, plan: HandoverPlan) {
  return cover.tenant === plan.tenant && cover.client === plan.client &&
    cover.campaignId === plan.campaignId && cover.planId === plan.id;
}

export function canOfferFollowUp(cover: VatCover, returnedDay: string | null, plan: HandoverPlan,
  campaign: Campaign | undefined, client: Client, user: State['user'], members: State['members']) {
  if (!coverMatchesPlan(cover, plan) || !cover.returnedAt || !returnedDay || !validPortfolioDate(cover.start) || returnedDay < cover.start || !plan.vat ||
    !plan.client || campaign?.id !== plan.campaignId || campaign.tenant !== plan.tenant ||
    !campaign.clientIds.includes(plan.client) || !['collecte','revue','prête'].includes(campaign.status) ||
    client.id !== plan.client || client.tenant !== plan.tenant || ['archived','archivée','Archivé','Archivée'].includes(client.status) ||
    (user.tenant && user.tenant !== plan.tenant) || (user.role !== 'admin' && user.access && !user.access.includes(plan.client))) return false;
  const owner = members.find(member => member.id === plan.ownerId);
  if (!owner || (owner.role !== 'admin' && owner.access && !owner.access.includes(plan.client))) return false;
  return user.role === 'admin' || user.role === 'manager' || (user.role === 'contributor' && user.id === owner.id);
}

export function matchesFollowUpTask(task: Task, cover: VatCover, entry: VatCoverEntry) {
  return task.tenant === cover.tenant && task.client === cover.client && task.campaignId === cover.campaignId &&
    task.vatFollowUp?.coverId === cover.id && task.vatFollowUp.entryId === entry.id && task.vatFollowUp.planId === cover.planId;
}

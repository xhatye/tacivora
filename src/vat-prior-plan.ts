import type {Card, State, User} from './types.ts';
import {parisToday, validPortfolioDate} from './vat-portfolio.ts';

function currentSources(card: Card & {sourceVersions?: Record<string,number>}, sources: State['sources']) {
  return card.sourceIds.length > 0 && card.sourceIds.every(id => sources.some(source =>
    source.id === id && source.tenant === card.tenant && source.client === card.client &&
    !source.deleted && source.status === 'ready' &&
    (card.sourceVersions === undefined || card.sourceVersions?.[id] === source.version)));
}

// Project display fields only. Never spread a prior plan into the new period.
export function priorVatPlans(data: State, clientId: string, campaignId: string, today = parisToday()) {
  const target = data.campaigns.find(item => item.id === campaignId);
  const plans = data.handoverPlans ?? [];
  if (!['admin','manager'].includes(data.user.role) || !target?.tenant ||
    (data.tenant.id && data.tenant.id !== target.tenant) || (data.user.tenant && data.user.tenant !== target.tenant) ||
    !['collecte','revue'].includes(target.status) || !target.clientIds.includes(clientId) ||
    !data.clients.some(client => client.id === clientId && client.tenant === target.tenant) ||
    plans.some(plan => plan.client === clientId && plan.campaignId === campaignId)) return [];

  const earlier = new Map(data.campaigns.filter(item => item.id !== campaignId &&
    item.tenant === target.tenant && item.clientIds.includes(clientId) &&
    Date.parse(item.created) < Date.parse(target.created)).map(item => [item.id, item]));
  return plans.flatMap(plan => {
    const origin = earlier.get(plan.campaignId);
    if (!origin || !plan.vat || plan.client !== clientId || plan.tenant !== target.tenant) return [];
    const card = data.cards.find(item => item.id === plan.vat?.cardId && item.tenant === target.tenant &&
      item.client === clientId && item.status === 'published' && !item.invalidated &&
      item.category === 'cycle' && item.validatorId && item.reviewDue &&
      validPortfolioDate(item.reviewDue) && item.reviewDue > today && currentSources(item, data.sources));
    const owner = data.members.find(member => member.id === plan.ownerId);
    if (!owner && !card) return [];
    return [{
      id:plan.id, label:[origin.name, plan.vat.period].filter(Boolean).join(' · '), ownerId:owner?.id,
      instruction:card && {title:card.title, content:card.content},
    }];
  });
}

export function eligiblePriorOwner(participants: User[], clientId: string, ownerId?: string) {
  // GET /agent-participants returns only active members with access to this client.
  if (!ownerId) return;
  const owner = participants.find(user => user.id === ownerId && user.access?.includes(clientId) &&
    (!('active' in user) || user.active === true));
  if (owner && participants.filter(user => user.name === owner.name).length === 1) return owner;
}

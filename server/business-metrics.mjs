export function knowledgeMetrics({tenant,cards,campaigns,clients},at=new Date()){
 const today=at.getTime(),day=86400000,start=Date.parse(tenant?.created??'');
 const live=new Set(clients.filter(c=>c.dataScope==='real'&&!['archived','archivée','Archivé','Archivée'].includes(c.status)).map(c=>c.id));
 const valid=cards.filter(c=>live.has(c.client)&&c.status==='published'&&!c.invalidated);
 const recent=(date,days)=>{const stamp=Date.parse(date);return stamp>=today-days*day&&stamp<=today};
 const activation=(date,days)=>{const stamp=Date.parse(date);return Number.isFinite(start)&&stamp>=start&&stamp<=Math.min(today,start+days*day)};
 const realCampaigns=campaigns.filter(c=>c.clientIds?.some(id=>live.has(id)));
 return {
  maintainedDossiers:new Set(valid.filter(c=>recent(c.updated??c.publishedAt,90)).map(c=>c.client)).size,
  realDossiers:live.size,
  firstHandoverWithin7Days:realCampaigns.some(c=>activation(c.created,7)),
  validatedWithin14Days:valid.filter(c=>activation(c.publishedAt,14)).length,
  activityLast30Days:[...valid,...realCampaigns].some(row=>recent(row.updated??row.created,30)),
 };
}

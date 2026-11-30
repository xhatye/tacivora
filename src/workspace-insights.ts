import {dashboardModel} from './dashboard-model.ts';
import {vatStatus} from './workbench-model.ts';
import type {State} from './types.ts';

const vatBuckets=[
  {label:'Échéance dépassée',tone:'danger'},
  {label:'Échéance dans les 7 jours',tone:'warning'},
  {label:'Période ou date à confirmer',tone:'blue'},
  {label:'Pièces manquantes',tone:'violet'},
  {label:'Reprise à compléter',tone:'slate'},
] as const;

export function workspaceInsights(data:State,now=new Date()){
  const {valid,pending,invalid,active}=dashboardModel(data,now);
  const cards=[
    {label:'Validées',count:valid.length,tone:'valid'},
    ...(data.user.role==='reader'?[]:[
      {label:'À relire',count:pending.length,tone:'review'},
      {label:'Sources à vérifier',count:invalid.length,tone:'invalid'},
    ]),
  ];
  const clients=new Map(data.clients.map(client=>[client.id,client]));
  const campaigns=new Map(active.map(campaign=>[campaign.id,campaign]));
  const members=new Map(data.members.map(member=>[member.id,member.name]));
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(now);
  const rows=(data.handoverPlans||[]).flatMap(plan=>{
    const client=plan.client?clients.get(plan.client):undefined;
    const campaign=campaigns.get(plan.campaignId);
    if(!client||!campaign?.clientIds.includes(client.id)||!plan.vat)return [];
    const status=vatStatus(plan,today);
    if(!status)return [];
    return [{
      id:plan.id,
      client,
      campaign:campaign.name,
      owner:members.get(plan.ownerId)||'À attribuer',
      deadline:plan.vat.deadline,
      status,
    }];
  }).sort((a,b)=>a.status.rank-b.status.rank
    ||(a.deadline||'9999').localeCompare(b.deadline||'9999')
    ||a.client.name.localeCompare(b.client.name,'fr'));
  const vat=vatBuckets.map((bucket,rank)=>({...bucket,count:rows.filter(row=>row.status.rank===rank).length}));
  return {cards,vat,rows};
}


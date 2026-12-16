create table if not exists tacivora_private.business_leads (
  id uuid primary key,
  kind text not null check (kind in ('pilot','checklist')),
  email text not null,
  details jsonb not null,
  channel text not null,
  created timestamptz not null default now()
);
create index if not exists business_leads_created on tacivora_private.business_leads(created);
create table if not exists tacivora_private.business_funnel (
  day date not null,
  channel text not null,
  event text not null,
  total integer not null default 0,
  primary key (day,channel,event)
);
alter table tacivora_private.business_leads enable row level security;
alter table tacivora_private.business_funnel enable row level security;
revoke all on tacivora_private.business_leads,tacivora_private.business_funnel from public,anon,authenticated;

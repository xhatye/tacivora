-- Server-only schema: deliberately outside the Supabase Data API.
create schema if not exists tacivora_private;
revoke all on schema tacivora_private from public,anon,authenticated;
create table if not exists tacivora_private.tenants(
 id text primary key,name text not null,description text not null default '',onboarding_step int not null default 1 check(onboarding_step between 1 and 4),created timestamptz not null default now()
);
create table if not exists tacivora_private.members(
 id text primary key,tenant text not null references tacivora_private.tenants(id),name text not null,email text not null,role text not null check(role in ('admin','manager','contributor','reader')),access jsonb not null default '[]',active boolean not null default true,version int not null default 1,created timestamptz not null default now(),unique(tenant,email)
);
create index if not exists members_tenant on tacivora_private.members(tenant);
create table if not exists tacivora_private.records(
 id text primary key,kind text not null,tenant text not null references tacivora_private.tenants(id),client text,version int not null default 1,payload jsonb not null,created timestamptz not null default now(),updated timestamptz not null default now()
);
create index if not exists records_scope on tacivora_private.records(tenant,kind,client);
create table if not exists tacivora_private.invitations(
 id text primary key,tenant text not null references tacivora_private.tenants(id),email text not null,role text not null check(role in ('manager','contributor','reader')),access jsonb not null default '[]',token_hash text not null unique,expires timestamptz not null,used_by text,used_at timestamptz,revoked_at timestamptz,created_by text not null,created timestamptz not null default now(),delivery text not null default 'link_ready',provider_id text
);
create index if not exists invitations_scope on tacivora_private.invitations(tenant,email);
create table if not exists tacivora_private.rate_limits(key text primary key,count int not null,expires timestamptz not null);
alter table tacivora_private.tenants enable row level security;
alter table tacivora_private.members enable row level security;
alter table tacivora_private.records enable row level security;
alter table tacivora_private.invitations enable row level security;
alter table tacivora_private.rate_limits enable row level security;
revoke all on all tables in schema tacivora_private from public,anon,authenticated;
alter default privileges in schema tacivora_private revoke all on tables from public,anon,authenticated;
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


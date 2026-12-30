-- Run once, after 005_campaign.sql.
alter table orders add column meta jsonb;
create table audit_log (id bigint generated always as identity primary key, staff_id uuid references staff(id), action text not null, details jsonb, created_at timestamptz not null default now());
alter table audit_log enable row level security;

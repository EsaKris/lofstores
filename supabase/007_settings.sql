-- Run once, after 006_tracking.sql.
create table settings (id int primary key default 1 check (id = 1), data jsonb not null default '{}');
insert into settings (id) values (1);
alter table settings enable row level security;

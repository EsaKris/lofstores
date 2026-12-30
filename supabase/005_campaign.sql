-- Run once, after 004_bank.sql.
create table campaign (id int primary key default 1 check (id = 1), ends_at timestamptz, notifications boolean not null default false);
insert into campaign (id) values (1);
alter table campaign enable row level security;

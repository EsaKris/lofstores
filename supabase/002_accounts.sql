-- Run once, after schema.sql.
create table expenses (id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('stock','adverts','staff_pay','other')),
  amount int not null check (amount > 0), paid_to uuid references staff(id), note text,
  spent_on date not null, staff_id uuid references staff(id), voided boolean not null default false,
  created_at timestamptz not null default now());
alter table expenses enable row level security;

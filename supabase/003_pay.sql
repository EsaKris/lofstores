-- Run once, after 002_accounts.sql.
alter table staff add column commission_flat int not null default 0 check (commission_flat >= 0),
  add column commission_percent numeric(5,2) not null default 0 check (commission_percent between 0 and 100);
alter table orders add column commission int not null default 0;   -- fixed when the money is confirmed
alter table expenses add column pay_month text;                    -- month a staff payment is for, YYYY-MM
create table salaries (staff_id uuid not null references staff(id) on delete cascade, from_month text not null,
  amount int not null check (amount >= 0), primary key (staff_id, from_month));
alter table salaries enable row level security;
create or replace function record_remittance(p_agent uuid, p_orders uuid[], p_amount int, p_note text, p_staff uuid) returns void language plpgsql as $$
declare r uuid; n int; total int; begin
  perform 1 from orders where id = any(p_orders) for update;
  select count(*), sum(amount - delivery_fee) into n, total from orders
    where id = any(p_orders) and agent_id = p_agent and status = 'delivered_paid' and remittance_id is null;
  if n = 0 or n <> cardinality(p_orders) then raise exception 'Orders changed, refresh and try again'; end if;
  insert into remittances (agent_id, expected, amount, note, staff_id) values (p_agent, total, p_amount, p_note, p_staff) returning id into r;
  update orders set remittance_id = r where id = any(p_orders);
  update orders o set commission = s.commission_flat + round(o.amount * s.commission_percent / 100)::int
    from staff s where s.id = o.rep_id and o.id = any(p_orders);
end $$;

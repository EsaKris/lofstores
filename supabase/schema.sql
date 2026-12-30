create sequence order_seq start 1001;
create table staff (id uuid primary key references auth.users on delete cascade, name text not null,
  role text not null check (role in ('admin','rep')), active boolean not null default true);
create table agents (id uuid primary key default gen_random_uuid(), name text not null, phone text, state text not null);
create table remittances (id uuid primary key default gen_random_uuid(), agent_id uuid not null references agents(id),
  expected int not null, amount int not null check (amount >= 0), note text, staff_id uuid references staff(id),
  created_at timestamptz not null default now());
create table orders (id uuid primary key default gen_random_uuid(),
  number text not null unique default ('BO-' || nextval('order_seq')),
  name text not null, phone text not null, alt_phone text, email text, state text not null, address text not null,
  package text not null, qty int not null, amount int not null,
  status text not null default 'new' check (status in ('new','missed_call','follow_up','confirmed','with_agent','delivered_paid','failed','cancelled')),
  rep_id uuid references staff(id), agent_id uuid references agents(id), delivery_fee int not null default 0 check (delivery_fee >= 0),
  follow_up_on date, delivered_at timestamptz, remittance_id uuid references remittances(id),
  created_at timestamptz not null default now());
create table order_events (id bigint generated always as identity primary key, order_id uuid not null references orders(id) on delete cascade,
  staff_id uuid references staff(id), status text, note text, created_at timestamptz not null default now());

-- New orders go to the active rep with the fewest orders in the last 24 hours.
create function assign_rep() returns trigger language plpgsql as $$ begin
  if new.rep_id is null then
    select s.id into new.rep_id from staff s left join orders o on o.rep_id = s.id and o.created_at > now() - interval '1 day'
    where s.role = 'rep' and s.active group by s.id order by count(o.id), random() limit 1;
  end if; return new; end $$;
create trigger orders_assign before insert on orders for each row execute function assign_rep();

-- Money received from an agent: all or nothing, and an order can only be settled once.
create function record_remittance(p_agent uuid, p_orders uuid[], p_amount int, p_note text, p_staff uuid) returns void language plpgsql as $$
declare r uuid; n int; total int; begin
  perform 1 from orders where id = any(p_orders) for update;
  select count(*), sum(amount - delivery_fee) into n, total from orders
    where id = any(p_orders) and agent_id = p_agent and status = 'delivered_paid' and remittance_id is null;
  if n = 0 or n <> cardinality(p_orders) then raise exception 'Orders changed, refresh and try again'; end if;
  insert into remittances (agent_id, expected, amount, note, staff_id) values (p_agent, total, p_amount, p_note, p_staff) returning id into r;
  update orders set remittance_id = r where id = any(p_orders);
end $$;
revoke execute on function record_remittance from public, anon, authenticated;

alter table staff enable row level security; alter table agents enable row level security;
alter table remittances enable row level security; alter table orders enable row level security;
alter table order_events enable row level security;

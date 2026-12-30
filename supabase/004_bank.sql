-- Run once, after 003_pay.sql.
alter table staff add column bank_name text, add column account_number text check (account_number ~ '^[0-9]{10}$'),
  add column account_name text, add column bank_updated_at timestamptz;

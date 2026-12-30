-- Only if you ran the FIRST version of schema.sql. Fails if agents already exist without a state.
alter table agents rename column area to state; alter table agents alter column state set not null;

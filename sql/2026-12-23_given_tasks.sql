-- N199: tasks given by one member to another (extends personal_tasks)
-- NOT RUN YET (written 23 Dec 2026). Run in Supabase SQL Editor. After running, change this line to "-- already run live on <date>".
-- What it does: adds given_by / returned_at / return_reason to personal_tasks; the receiver stays the owner row (member_id),
-- the giver can read it; four functions do the giving, editing, cancelling and returning; notifications go through the existing
-- notifications table. Own tasks and repeating tasks are not changed. Check results are printed at the end.

begin;

alter table public.personal_tasks
  add column if not exists given_by uuid references public.team_members(id) on delete set null,
  add column if not exists returned_at timestamptz,
  add column if not exists return_reason text;

alter table public.personal_tasks drop constraint if exists pt_given_one_time;
alter table public.personal_tasks add constraint pt_given_one_time check (given_by is null or repeat_kind = 'none');
alter table public.personal_tasks drop constraint if exists pt_return_len;
alter table public.personal_tasks add constraint pt_return_len check (return_reason is null or char_length(return_reason) <= 500);

create index if not exists personal_tasks_given_idx on public.personal_tasks (given_by) where given_by is not null;

-- the giver can read the tasks he gave; the receiver can no longer delete a given task (he returns it instead)
drop policy if exists pt_select_giver on public.personal_tasks;
create policy pt_select_giver on public.personal_tasks for select to authenticated
  using (given_by = public.my_member_id());

drop policy if exists pt_delete on public.personal_tasks;
create policy pt_delete on public.personal_tasks for delete to authenticated
  using (member_id = public.my_member_id() and given_by is null);

-- INSERT: own tasks as before; the give_task function sets nw.give_task so the receiver is kept
create or replace function public.personal_tasks_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare cnt int;
begin
  if coalesce(current_setting('nw.give_task', true), '') = '1' then
    select count(*) into cnt from public.personal_tasks where member_id = new.member_id;
    if cnt >= 200 then
      raise exception 'This person already has 200 tasks. Ask them to finish old tasks first.';
    end if;
  else
    if not coalesce(public.i_am_active(), false) then
      raise exception 'Not allowed';
    end if;
    new.member_id := public.my_member_id();
    new.organization_id := public.my_org_id();
    if new.member_id is null or new.organization_id is null then
      raise exception 'Not allowed';
    end if;
    new.given_by := null;
    new.returned_at := null;
    new.return_reason := null;
    select count(*) into cnt from public.personal_tasks where member_id = new.member_id;
    if cnt >= 200 then
      raise exception 'Task limit reached (200). Finish or delete old tasks first.';
    end if;
  end if;
  new.done_at := case when new.status = 'done' then now() else null end;
  new.created_at := now();
  new.updated_at := now();
  return new;
end $$;

-- UPDATE: a receiver of a given task can only tick it done / open; the giver's functions may change the rest
create or replace function public.personal_tasks_before_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare rname text;
begin
  new.id := old.id;
  new.organization_id := old.organization_id;
  new.created_at := old.created_at;
  if coalesce(current_setting('nw.give_task', true), '') <> '1' then
    new.member_id := old.member_id;
    new.given_by := old.given_by;
    new.returned_at := old.returned_at;
    new.return_reason := old.return_reason;
    if old.given_by is not null then
      new.title := old.title;
      new.note := old.note;
      new.due_date := old.due_date;
      new.due_time := old.due_time;
      new.content_id := old.content_id;
      new.repeat_kind := old.repeat_kind;
      new.repeat_weekdays := old.repeat_weekdays;
      new.repeat_month_day := old.repeat_month_day;
      new.skip_friday := old.skip_friday;
      new.stopped := old.stopped;
      if old.returned_at is not null then
        new.status := old.status;
      end if;
    end if;
  else
    new.given_by := old.given_by;
  end if;
  if new.status = 'done' and old.status <> 'done' then
    new.done_at := now();
    if old.given_by is not null and old.given_by <> old.member_id then
      select coalesce(nullif(nickname, ''), full_name) into rname from public.team_members where id = old.member_id;
      insert into public.notifications (organization_id, member_id, message)
      values (old.organization_id, old.given_by, coalesce(rname, 'Someone') || ' finished the task you gave: ' || left(old.title, 120));
    end if;
  elsif new.status = 'open' then
    new.done_at := null;
  else
    new.done_at := old.done_at;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- helper used by the functions below: the giver (me) and a checked receiver
create or replace function public.give_task(p_receiver uuid, p_title text, p_note text, p_due_date date, p_due_time time, p_content_id text)
returns public.personal_tasks language plpgsql security definer set search_path = public as $$
declare me public.team_members; rc public.team_members; r public.personal_tasks; gname text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into me from public.my_member_row();
  if me.id is null or coalesce(me.active, true) = false or me.member_type = 'external' then raise exception 'Not allowed'; end if;
  select * into rc from public.team_members where id = p_receiver;
  if rc.id is null or rc.organization_id is distinct from me.organization_id or not rc.active or rc.member_type = 'external' then
    raise exception 'Choose an active team member';
  end if;
  if rc.id = me.id then raise exception 'Use your own task list for yourself'; end if;
  perform set_config('nw.give_task', '1', true);
  insert into public.personal_tasks (organization_id, member_id, title, note, due_date, due_time, content_id, given_by)
  values (me.organization_id, rc.id, p_title, nullif(btrim(p_note), ''), p_due_date, case when p_due_date is null then null else p_due_time end, nullif(btrim(p_content_id), ''), me.id)
  returning * into r;
  perform set_config('nw.give_task', '', true);
  gname := coalesce(nullif(me.nickname, ''), me.full_name);
  insert into public.notifications (organization_id, member_id, message)
  values (me.organization_id, rc.id, 'New task from ' || gname || ': ' || left(r.title, 120)
          || case when r.due_date is not null then ' (due ' || to_char(r.due_date, 'DD Mon') || case when r.due_time is not null then ' ' || to_char(r.due_time, 'HH12:MI AM') else '' end || ')' else '' end);
  return r;
end $$;

create or replace function public.update_given_task(p_id uuid, p_receiver uuid, p_title text, p_note text, p_due_date date, p_due_time time, p_content_id text)
returns public.personal_tasks language plpgsql security definer set search_path = public as $$
declare me public.team_members; rc public.team_members; t public.personal_tasks; r public.personal_tasks; gname text; moved boolean; was_returned boolean;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into me from public.my_member_row();
  if me.id is null or coalesce(me.active, true) = false then raise exception 'Not allowed'; end if;
  select * into t from public.personal_tasks where id = p_id and given_by = me.id;
  if t.id is null then raise exception 'Task not found'; end if;
  if t.status = 'done' then raise exception 'A finished task cannot be changed'; end if;
  select * into rc from public.team_members where id = p_receiver;
  if rc.id is null or rc.organization_id is distinct from me.organization_id or not rc.active or rc.member_type = 'external' or rc.id = me.id then
    raise exception 'Choose an active team member';
  end if;
  moved := rc.id <> t.member_id;
  was_returned := t.returned_at is not null;
  perform set_config('nw.give_task', '1', true);
  update public.personal_tasks
     set member_id = rc.id, title = p_title, note = nullif(btrim(p_note), ''), due_date = p_due_date,
         due_time = case when p_due_date is null then null else p_due_time end,
         content_id = nullif(btrim(p_content_id), ''), returned_at = null, return_reason = null
   where id = p_id
   returning * into r;
  perform set_config('nw.give_task', '', true);
  gname := coalesce(nullif(me.nickname, ''), me.full_name);
  insert into public.notifications (organization_id, member_id, message)
  values (me.organization_id, rc.id,
          case when moved or was_returned then 'New task from ' else 'Task updated by ' end || gname || ': ' || left(r.title, 120));
  if moved and not was_returned then
    insert into public.notifications (organization_id, member_id, message)
    values (me.organization_id, t.member_id, gname || ' gave the task to someone else: ' || left(t.title, 120));
  end if;
  return r;
end $$;

create or replace function public.cancel_given_task(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare me public.team_members; t public.personal_tasks; gname text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into me from public.my_member_row();
  if me.id is null or coalesce(me.active, true) = false then raise exception 'Not allowed'; end if;
  select * into t from public.personal_tasks where id = p_id and given_by = me.id;
  if t.id is null then raise exception 'Task not found'; end if;
  if t.status = 'done' then raise exception 'A finished task cannot be cancelled'; end if;
  delete from public.personal_tasks where id = p_id;
  if t.returned_at is null then
    gname := coalesce(nullif(me.nickname, ''), me.full_name);
    insert into public.notifications (organization_id, member_id, message)
    values (me.organization_id, t.member_id, gname || ' cancelled the task: ' || left(t.title, 120));
  end if;
end $$;

create or replace function public.return_given_task(p_id uuid, p_reason text)
returns public.personal_tasks language plpgsql security definer set search_path = public as $$
declare me public.team_members; t public.personal_tasks; r public.personal_tasks; rname text; why text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into me from public.my_member_row();
  if me.id is null or coalesce(me.active, true) = false then raise exception 'Not allowed'; end if;
  select * into t from public.personal_tasks where id = p_id and member_id = me.id and given_by is not null;
  if t.id is null then raise exception 'Task not found'; end if;
  if t.status = 'done' then raise exception 'A finished task cannot be returned'; end if;
  if t.returned_at is not null then raise exception 'This task is already returned'; end if;
  why := nullif(btrim(coalesce(p_reason, '')), '');
  if why is null then raise exception 'Please write why you are returning it'; end if;
  perform set_config('nw.give_task', '1', true);
  update public.personal_tasks set returned_at = now(), return_reason = left(why, 500) where id = p_id returning * into r;
  perform set_config('nw.give_task', '', true);
  rname := coalesce(nullif(me.nickname, ''), me.full_name);
  insert into public.notifications (organization_id, member_id, message)
  values (me.organization_id, t.given_by, rname || ' returned the task "' || left(t.title, 100) || '": ' || left(why, 200));
  return r;
end $$;

grant execute on function public.give_task(uuid, text, text, date, time, text) to authenticated;
grant execute on function public.update_given_task(uuid, uuid, text, text, date, time, text) to authenticated;
grant execute on function public.cancel_given_task(uuid) to authenticated;
grant execute on function public.return_given_task(uuid, text) to authenticated;

-- sanity checks: expect new_columns=3, functions=4, giver_policy=1
do $$
declare a int; b int; c int;
begin
  select count(*) into a from information_schema.columns where table_schema='public' and table_name='personal_tasks' and column_name in ('given_by','returned_at','return_reason');
  select count(*) into b from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('give_task','update_given_task','cancel_given_task','return_given_task');
  select count(*) into c from pg_policies where schemaname='public' and tablename='personal_tasks' and policyname='pt_select_giver';
  if a <> 3 or b <> 4 or c <> 1 then raise exception 'Check failed: columns %, functions %, policy %', a, b, c; end if;
end $$;

commit;

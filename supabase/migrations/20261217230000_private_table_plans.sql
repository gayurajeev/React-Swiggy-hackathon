-- Private group plans are invitations, not restaurant reservations.
create table public.private_table_plans (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  invite_token uuid not null unique default gen_random_uuid(),
  restaurant_name text not null check (char_length(restaurant_name) between 2 and 100),
  area text not null check (char_length(area) between 2 and 160),
  slot_at timestamptz not null,
  target_size integer not null check (target_size between 2 and 8),
  price_paise integer not null check (price_paise between 100 and 1000000),
  meetup_tag text not null check (char_length(meetup_tag) between 2 and 60),
  status text not null default 'open' check (status in ('open','cancelled')),
  created_at timestamptz not null default now()
);

create table public.private_table_rsvps (
  plan_id uuid not null references public.private_table_plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'requested' check (status in ('requested','accepted','declined')),
  created_at timestamptz not null default now(),
  primary key (plan_id,user_id)
);

create index private_table_plans_host_idx on public.private_table_plans(host_id,created_at desc);
create index private_table_rsvps_plan_status_idx on public.private_table_rsvps(plan_id,status);
alter table public.private_table_plans enable row level security;
alter table public.private_table_rsvps enable row level security;

create policy private_plan_host_read on public.private_table_plans for select to authenticated
  using (host_id = (select auth.uid()));
create policy private_rsvp_parties_read on public.private_table_rsvps for select to authenticated
  using (user_id = (select auth.uid()) or exists (
    select 1 from public.private_table_plans p where p.id = plan_id and p.host_id = (select auth.uid())
  ));

revoke all on public.private_table_plans,public.private_table_rsvps from public,anon,authenticated;
grant select on public.private_table_plans,public.private_table_rsvps to authenticated;

create function public.create_private_table_plan(
  p_restaurant_name text,p_area text,p_slot_at timestamptz,p_target_size integer,
  p_price_paise integer,p_meetup_tag text
) returns table(plan_id uuid,invite_token uuid)
language plpgsql security definer set search_path='' as $$
begin
  if (select auth.uid()) is null or not exists (
    select 1 from public.profiles p where p.id = (select auth.uid()) and p.age_attested
  ) then raise exception 'Sign in and complete your 18+ profile first'; end if;
  if p_slot_at < now() + interval '1 hour' or p_slot_at > now() + interval '30 days'
     or p_target_size not between 2 and 8 or p_price_paise not between 100 and 1000000
     or char_length(trim(coalesce(p_restaurant_name,''))) not between 2 and 100
     or char_length(trim(coalesce(p_area,''))) not between 2 and 160
     or char_length(trim(coalesce(p_meetup_tag,''))) not between 2 and 60
  then raise exception 'Check the venue, date, party size, price and meetup tag'; end if;
  return query insert into public.private_table_plans
    (host_id,restaurant_name,area,slot_at,target_size,price_paise,meetup_tag)
    values ((select auth.uid()),trim(p_restaurant_name),trim(p_area),p_slot_at,
      p_target_size,p_price_paise,trim(p_meetup_tag))
    returning id,public.private_table_plans.invite_token;
end $$;

create function public.read_private_table_plan(p_invite_token uuid)
returns table(plan_id uuid,restaurant_name text,area text,slot_at timestamptz,
  target_size integer,price_paise integer,meetup_tag text,status text,
  host_name text,accepted_count integer,my_status text)
language sql stable security definer set search_path='' as $$
  select p.id,p.restaurant_name,p.area,p.slot_at,p.target_size,p.price_paise,p.meetup_tag,p.status,
    h.display_name,
    (select count(*)::integer from public.private_table_rsvps r where r.plan_id=p.id and r.status='accepted'),
    (select r.status from public.private_table_rsvps r where r.plan_id=p.id and r.user_id=(select auth.uid()))
  from public.private_table_plans p join public.profiles h on h.id=p.host_id
  where p.invite_token=p_invite_token;
$$;

create function public.request_private_table_seat(p_invite_token uuid) returns text
language plpgsql security definer set search_path='' as $$
declare p public.private_table_plans; existing text; accepted integer;
begin
  if (select auth.uid()) is null or not exists (
    select 1 from public.profiles x where x.id=(select auth.uid()) and x.age_attested
  ) then raise exception 'Sign in and complete your 18+ profile first'; end if;
  select * into p from public.private_table_plans where invite_token=p_invite_token for update;
  if not found or p.status<>'open' or p.slot_at<=now() or p.host_id=(select auth.uid())
  then raise exception 'Invitation unavailable'; end if;
  select count(*) into accepted from public.private_table_rsvps where plan_id=p.id and status='accepted';
  if accepted>=p.target_size-1 then raise exception 'This table is full'; end if;
  select status into existing from public.private_table_rsvps where plan_id=p.id and user_id=(select auth.uid());
  if existing is not null then return existing; end if;
  insert into public.private_table_rsvps(plan_id,user_id) values(p.id,(select auth.uid()));
  return 'requested';
end $$;

create function public.private_table_requests(p_plan_id uuid)
returns table(user_id uuid,display_name text,status text,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  if not exists(select 1 from public.private_table_plans p where p.id=p_plan_id and p.host_id=(select auth.uid()))
  then raise exception 'Not authorized'; end if;
  return query select r.user_id,coalesce(x.display_name,'Student'),r.status,r.created_at
    from public.private_table_rsvps r left join public.profiles x on x.id=r.user_id
    where r.plan_id=p_plan_id order by r.created_at;
end $$;

create function public.review_private_table_request(p_plan_id uuid,p_user_id uuid,p_accept boolean) returns text
language plpgsql security definer set search_path='' as $$
declare p public.private_table_plans; current_status text; accepted integer; next_status text;
begin
  select * into p from public.private_table_plans where id=p_plan_id for update;
  if not found or p.host_id<>(select auth.uid()) or p.status<>'open' or p.slot_at<=now()
  then raise exception 'Table unavailable'; end if;
  select status into current_status from public.private_table_rsvps where plan_id=p.id and user_id=p_user_id for update;
  if current_status<>'requested' then raise exception 'Request unavailable'; end if;
  if p_accept then
    select count(*) into accepted from public.private_table_rsvps where plan_id=p.id and status='accepted';
    if accepted>=p.target_size-1 then raise exception 'Table full'; end if;
    next_status:='accepted';
  else next_status:='declined'; end if;
  update public.private_table_rsvps set status=next_status where plan_id=p.id and user_id=p_user_id;
  return next_status;
end $$;

create function public.cancel_private_table_plan(p_plan_id uuid) returns text
language plpgsql security definer set search_path='' as $$
begin
  update public.private_table_plans set status='cancelled'
    where id=p_plan_id and host_id=(select auth.uid()) and status='open';
  if not found then raise exception 'Table unavailable'; end if;
  return 'cancelled';
end $$;

revoke all on function public.create_private_table_plan(text,text,timestamptz,integer,integer,text),
  public.read_private_table_plan(uuid),public.request_private_table_seat(uuid),
  public.private_table_requests(uuid),public.review_private_table_request(uuid,uuid,boolean),
  public.cancel_private_table_plan(uuid) from public,anon;
grant execute on function public.create_private_table_plan(text,text,timestamptz,integer,integer,text),
  public.request_private_table_seat(uuid),public.private_table_requests(uuid),
  public.review_private_table_request(uuid,uuid,boolean),public.cancel_private_table_plan(uuid) to authenticated;
grant execute on function public.read_private_table_plan(uuid) to anon,authenticated;

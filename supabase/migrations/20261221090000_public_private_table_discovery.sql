-- Hosts may opt in to listing an invitation on Explore. Existing invitations stay private.
alter table public.private_table_plans
  add column is_public boolean not null default false;

create index private_table_public_slot_idx on public.private_table_plans(slot_at)
  where is_public and status = 'open';

create function public.set_private_table_visibility(p_plan_id uuid,p_is_public boolean)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  update public.private_table_plans
    set is_public=p_is_public
    where id=p_plan_id and host_id=(select auth.uid())
      and status='open' and slot_at>now();
  if not found then raise exception 'Table unavailable or not yours'; end if;
  return p_is_public;
end $$;

create function public.discover_public_table_plans()
returns table(invite_token uuid,restaurant_name text,area text,slot_at timestamptz,
  target_size integer,price_paise integer,meetup_tag text,host_name text,
  accepted_count integer)
language sql stable security definer set search_path='' as $$
  select p.invite_token,p.restaurant_name,p.area,p.slot_at,p.target_size,
    p.price_paise,p.meetup_tag,h.display_name,
    (select count(*)::integer from public.private_table_rsvps r
     where r.plan_id=p.id and r.status='accepted') as accepted_count
  from public.private_table_plans p
  join public.profiles h on h.id=p.host_id
  where p.is_public and p.status='open' and p.slot_at>now()
    and (select count(*) from public.private_table_rsvps r
         where r.plan_id=p.id and r.status='accepted') < p.target_size-1
  order by p.slot_at asc
  limit 100
$$;

revoke all on function public.set_private_table_visibility(uuid,boolean),
  public.discover_public_table_plans() from public,anon,authenticated;
grant execute on function public.set_private_table_visibility(uuid,boolean) to authenticated;
grant execute on function public.discover_public_table_plans() to anon,authenticated;

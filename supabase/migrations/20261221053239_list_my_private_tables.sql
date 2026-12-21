-- Return only plans hosted by the caller or requested by the caller.
create function public.list_my_private_tables()
returns table(plan_id uuid,invite_token uuid,restaurant_name text,area text,
  slot_at timestamptz,target_size integer,price_paise integer,meetup_tag text,
  plan_status text,my_role text,my_status text,accepted_count integer)
language sql stable security definer set search_path='' as $$
 with me as (select auth.uid() as id)
 select p.id,p.invite_token,p.restaurant_name,p.area,p.slot_at,p.target_size,
   p.price_paise,p.meetup_tag,p.status,'host'::text,null::text,
   (select count(*)::integer from public.private_table_rsvps x
    where x.plan_id=p.id and x.status='accepted')
 from public.private_table_plans p,me where p.host_id=me.id
 union all
 select p.id,p.invite_token,p.restaurant_name,p.area,p.slot_at,p.target_size,
   p.price_paise,p.meetup_tag,p.status,'guest'::text,r.status,
   (select count(*)::integer from public.private_table_rsvps x
    where x.plan_id=p.id and x.status='accepted')
 from public.private_table_rsvps r
 join public.private_table_plans p on p.id=r.plan_id,me where r.user_id=me.id
 order by slot_at desc
$$;
revoke all on function public.list_my_private_tables() from public,anon;
grant execute on function public.list_my_private_tables() to authenticated;

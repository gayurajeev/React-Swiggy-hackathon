-- Restrict a pre-existing Supabase helper exposed to anonymous API callers.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

create or replace function public.discover_open_tables() returns table(listing_id uuid,restaurant_name text,slot_at timestamptz,price_paise integer,tag text,host_name text,open_seats integer) language sql stable security definer set search_path='' as $$
 select l.id,r.name,o.slot_at,b.price_paise,l.tag,p.display_name,
 greatest(0,least(l.published_seats - (select count(*)::integer from public.seat_requests sr where sr.listing_id=l.id and sr.status='confirmed'), b.target_size-(select count(*)::integer from public.booking_members bm where bm.booking_id=b.id and bm.status='confirmed')-(select count(*)::integer from public.seat_requests sr where sr.listing_id=l.id and sr.status='held' and sr.hold_expires_at>now())))
 from public.open_table_listings l join public.bookings b on b.id=l.booking_id join public.offers o on o.id=b.offer_id join public.restaurants r on r.id=o.restaurant_id join public.profiles p on p.id=b.organizer_id
 where l.status='open' and b.status in ('open','needs_replacement') and o.cutoff_at>now() and public.is_eligible(b.campus_id)
 and not exists(select 1 from public.blocks x where (x.blocker_id=(select auth.uid()) and x.blocked_id=b.organizer_id) or (x.blocked_id=(select auth.uid()) and x.blocker_id=b.organizer_id)); $$;
revoke all on function public.discover_open_tables() from public,anon;
grant execute on function public.discover_open_tables() to authenticated;

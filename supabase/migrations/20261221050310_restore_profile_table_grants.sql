-- RLS already restricts profile rows to their owners. These grants let
-- authenticated requests reach those policies for profile setup.
grant select, insert on table public.profiles to authenticated;
grant update (display_name, age_attested, gender, show_gender)
  on table public.profiles to authenticated;

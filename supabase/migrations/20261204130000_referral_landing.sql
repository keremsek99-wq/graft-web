-- Referral landing page: counts the click and returns only what the public page shows
-- about the clinic (no join code, no patient data). Paused clinics show nothing.
create function public.follow_referral(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r public.referrals;
  c public.clinics;
begin
  select * into r from public.referrals where code = lower(p_code);
  if not found then
    return null;
  end if;
  select * into c from public.clinics where id = r.clinic_id and status <> 'paused';
  if not found then
    return null;
  end if;
  insert into public.referral_events (clinic_id, referral_id, kind) values (r.clinic_id, r.id, 'click');
  return jsonb_build_object(
    'name', c.name,
    'whatsapp', c.whatsapp,
    'primary_color', c.primary_color,
    'logo_path', c.logo_path,
    'default_language', c.default_language
  );
end $$;

revoke execute on function public.follow_referral(text) from public;
grant execute on function public.follow_referral(text) to anon, authenticated;

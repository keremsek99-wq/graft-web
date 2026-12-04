-- Local development only (`supabase db reset`). Never runs against the hosted project.
-- A fictional clinic; sign in once, then make yourself its owner:
--   insert into public.clinic_staff (clinic_id, user_id, role)
--   select '00000000-0000-4000-8000-0000000000d1', id, 'owner' from auth.users where email = '<your email>';
insert into public.clinics (id, name, slug, join_code, primary_color, whatsapp, default_language)
values ('00000000-0000-4000-8000-0000000000d1', 'Demo Klinik', 'demo-klinik', 'DEMO01', '#1F4E79', '+905550000000', 'en')
on conflict (id) do nothing;

insert into public.invites (clinic_id, token, first_name, language)
values ('00000000-0000-4000-8000-0000000000d1', 'local-demo-invite-token', 'Demo', 'en')
on conflict (token) do nothing;

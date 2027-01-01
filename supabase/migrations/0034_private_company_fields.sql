-- Запустить до выкладки нового кода. Старый код продолжает работать. Файл можно запускать повторно.

-- Мастерская со всеми полями: своя — хозяину, любая — администратору.
-- Представление работает от владельца базы, поэтому условие ниже —
-- единственный замок. security_barrier не даёт обойти его хитрым фильтром.
create or replace view public.companies_private
  with (security_barrier = true) as
  select * from public.companies
   where owner_user_id = auth.uid() or public.is_admin();

revoke all on public.companies_private from public, anon, authenticated;
grant select on public.companies_private to authenticated;

-- Подтверждение номера из бота: вызов с ключом сервера, как у verify_phone_by_gateway.
create or replace function public.verify_phone_by_telegram(p_secret text, p_chat_id text, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_expected text;
begin
  select value into v_expected from public.app_secrets where name = 'ai_moderation';
  if v_expected is null or coalesce(p_secret, '') = '' then
    return jsonb_build_object('status', 'not_configured');
  end if;
  if p_secret <> v_expected then
    return jsonb_build_object('status', 'forbidden');
  end if;
  return public.verify_phone_by_telegram(p_chat_id, p_phone);
end;
$function$;

revoke all on function public.verify_phone_by_telegram(text, text, text) from public;
grant execute on function public.verify_phone_by_telegram(text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';

-- Шаг 2 из 2. Запустить ПОСЛЕ выкладки нового кода: старый код после этого
-- файла не откроет кабинет мастера. Файл можно запускать повторно.
begin;

-- Страницы администратора берут данные через эти функции. Если какая-то
-- работает от имени вошедшего, запрет ниже её сломает: лучше остановиться.
do $$
declare
  v_bad text;
begin
  if to_regclass('public.companies_private') is null then
    raise exception 'Сначала запустите 0034_private_company_fields.sql';
  end if;
  select string_agg(p.proname, ', ') into v_bad
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and not p.prosecdef
     and p.proname in ('admin_overview', 'admin_company_stats', 'admin_company_detail', 'admin_users');
  if v_bad is not null then
    raise exception 'Остановлено, ничего не изменено. Эти функции сломаются: %', v_bad;
  end if;
end $$;

-- Вошедшему — те же столбцы, что и гостю. Телефон отдаёт reveal_phone
-- по одному, своё и админское читается через companies_private.
revoke select on public.companies from authenticated;
grant select (
  id, owner_user_id, name, slug, description, address,
  latitude, longitude, district, work_type, status,
  logo_url, cover_url, instagram, telegram,
  phone_verified, has_phone, boosted_until, views_count,
  rating_avg, rating_count, created_at, updated_at
) on public.companies to authenticated;

-- Старый вход без секрета закрываем для всех, кроме функции с секретом.
revoke all on function public.verify_phone_by_telegram(text, text) from public, anon, authenticated;

commit;
notify pgrst, 'reload schema';

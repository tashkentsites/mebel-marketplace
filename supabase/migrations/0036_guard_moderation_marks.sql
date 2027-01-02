-- Кто и как проверил работу, меняет только администратор или автопроверка.
-- Раньше мастер запросом мимо сайта мог стереть отметку «отклонил
-- администратор» и отправить работу на автопроверку снова.
-- Код сайта менять не нужно. Файл можно запускать повторно.
create or replace function public.guard_product_service_fields()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.boosted_until      := null;
    new.views_count        := 0;
    new.moderated_by       := null;
    new.moderated_at       := null;
    new.moderation_verdict := null;
    new.moderation_reason  := null;
  else
    new.boosted_until      := old.boosted_until;
    new.views_count        := old.views_count;
    new.moderated_by       := old.moderated_by;
    new.moderated_at       := old.moderated_at;
    new.moderation_verdict := old.moderation_verdict;
    new.moderation_reason  := old.moderation_reason;
  end if;
  return new;
end;
$function$;

revoke all on function public.guard_product_service_fields() from public, anon, authenticated;

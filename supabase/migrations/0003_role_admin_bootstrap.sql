-- StudyScope: роль может менять админ — или сервер/SQL Editor (там нет вошедшего
-- пользователя, auth.uid() пустой). Через API сайта студент по-прежнему не может
-- повысить себе роль.
-- Назначить первого админа (в SQL Editor):
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'твой@email');

create or replace function public.protect_role() returns trigger
language plpgsql as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Только администратор может менять роли';
  end if;
  new.updated_at := now();
  return new;
end $$;

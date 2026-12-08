-- StudyScope: доступ администратора ко всем таблицам (страница отладки #/admin/db).
-- Политики RLS складываются через OR: эти просто добавляют «админу можно всё»
-- к уже существующим правилам для студентов и редакторов.

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'subjects', 'curriculum_topics', 'courses', 'lessons', 'lesson_topics',
    'glossary_terms', 'content_revisions', 'quiz_questions', 'quiz_attempts', 'topic_mastery',
    'lesson_progress', 'support_tickets', 'support_messages', 'ai_conversations', 'ai_messages']
  loop
    execute format('drop policy if exists "admin all" on public.%I', t);
    execute format('create policy "admin all" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Описание таблиц для редактора: столбцы, типы, первичный ключ.
-- (OpenAPI-описание API закрыто для публичного ключа, поэтому отдаём сами и только админу.)
create or replace function public.admin_columns()
returns table (table_name text, column_name text, data_type text, ordinal int,
               is_nullable boolean, has_default boolean, is_generated boolean, is_identity boolean, pk_position int)
language sql stable security definer set search_path = public as $$
  select c.table_name::text, c.column_name::text, c.data_type::text, c.ordinal_position::int,
         c.is_nullable = 'YES', c.column_default is not null,
         c.is_generated = 'ALWAYS', c.is_identity = 'YES',
         k.ordinal_position::int
  from information_schema.columns c
  left join information_schema.table_constraints tc
    on tc.table_schema = c.table_schema and tc.table_name = c.table_name and tc.constraint_type = 'PRIMARY KEY'
  left join information_schema.key_column_usage k
    on k.constraint_name = tc.constraint_name and k.table_schema = c.table_schema
   and k.table_name = c.table_name and k.column_name = c.column_name
  join information_schema.tables t
    on t.table_schema = c.table_schema and t.table_name = c.table_name and t.table_type = 'BASE TABLE'
  where c.table_schema = 'public' and public.is_admin()
  order by c.table_name, c.ordinal_position
$$;

-- Пользователи (auth.users закрыта для API): почта, подтверждение, последний вход.
create or replace function public.admin_users()
returns table (id uuid, email text, created_at timestamptz, email_confirmed_at timestamptz,
               last_sign_in_at timestamptz, role public.user_role, display_name text)
language sql stable security definer set search_path = public as $$
  select u.id, u.email::text, u.created_at, u.email_confirmed_at, u.last_sign_in_at, p.role, p.display_name
  from auth.users u left join public.profiles p on p.id = u.id
  where public.is_admin()
  order by u.created_at desc
$$;

revoke execute on function public.admin_columns(), public.admin_users() from anon, public;
grant execute on function public.admin_columns(), public.admin_users() to authenticated;

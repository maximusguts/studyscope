-- StudyScope: права для ролей Data API + коды тем программы.
-- Новые проекты Supabase не выдают ролям anon/authenticated доступ к таблицам
-- автоматически. Сами строки по-прежнему защищает RLS (см. 0001_init.sql):
-- GRANT лишь пускает роль к таблице, а политика решает, какие строки ей видны.

grant usage on schema public to anon, authenticated;

-- аноним: только публичная библиотека (чтение)
grant select on public.subjects, public.curriculum_topics, public.courses,
  public.lessons, public.lesson_topics, public.glossary_terms to anon;
-- аноним может написать в поддержку
grant insert on public.support_tickets, public.support_messages to anon;

-- вошедший пользователь: всё, что разрешат политики RLS
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated, anon;
grant execute on all functions in schema public to anon, authenticated;

-- то же для таблиц, созданных позже
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated, anon;
alter default privileges in schema public grant execute on functions to anon, authenticated;

-- коды тем программы ('chem-8-bonding') — на них ссылаются уроки и контент
alter table public.curriculum_topics add column if not exists code text unique;

-- StudyScope — схема базы данных (Supabase / Postgres)
-- Запуск: Supabase Dashboard → SQL Editor → вставить файл целиком → Run.
--
-- Принципы:
--   * опубликованный контент читают все (включая анонимов) — «библиотека»;
--   * редактируют контент роли editor и admin;
--   * личные данные (профиль, прогресс, тесты, чаты) видит только владелец (+ admin);
--   * всё защищено Row Level Security (RLS).

create extension if not exists pg_trgm;   -- нечёткий поиск по темам

-- =====================================================================
-- 1. Роли и профили
-- =====================================================================
create type public.user_role as enum ('student', 'editor', 'admin');

create table public.profiles (
  id            uuid primary key references auth.users on delete cascade,
  display_name  text,
  role          public.user_role not null default 'student',
  grade         smallint check (grade between 1 and 12),   -- класс
  interests     text[] not null default '{}',              -- слаги предметов/тем: {'chemistry','space'}
  goals         text,                                      -- что хочет изучить, своими словами
  locale        text not null default 'uk',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- профиль создаётся автоматически при регистрации
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- помощники для политик доступа
create function public.app_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'student'::public.user_role)
$$;

create function public.is_editor() returns boolean
language sql stable as $$ select public.app_role() in ('editor', 'admin') $$;

create function public.is_admin() returns boolean
language sql stable as $$ select public.app_role() = 'admin' $$;

-- студент не может сам повысить себе роль
create function public.protect_role() returns trigger
language plpgsql as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Только администратор может менять роли';
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_role();

-- =====================================================================
-- 2. Школьная программа (Украина: Типовая образовательная программа МОН)
-- =====================================================================
create table public.subjects (
  id          text primary key,              -- 'physics', 'chemistry'
  title       text not null,                 -- 'Фізика'
  color       text,
  sort        smallint not null default 0
);

-- раздел/тема программы конкретного класса
create table public.curriculum_topics (
  id           uuid primary key default gen_random_uuid(),
  subject_id   text not null references public.subjects on delete cascade,
  grade        smallint not null check (grade between 1 and 12),
  parent_id    uuid references public.curriculum_topics on delete cascade,  -- раздел → тема
  title        text not null,
  expected_results text,                     -- очікувані результати навчання
  source_doc   text,                         -- ссылка на документ МОН/ІМЗО
  sort         smallint not null default 0,
  status       text not null default 'draft' check (status in ('draft', 'verified'))
);
create index on public.curriculum_topics (subject_id, grade, sort);

-- =====================================================================
-- 3. Контент: курсы, уроки, глоссарий
-- =====================================================================
create table public.courses (
  id           text primary key,             -- 'chem-shapes'
  subject_id   text references public.subjects,
  title        text not null,
  description  text,
  level        text,
  color        text,
  published    boolean not null default false,
  sort         smallint not null default 0,
  updated_at   timestamptz not null default now(),
  updated_by   uuid references auth.users
);

create table public.lessons (
  id           text not null,                -- 'water'
  course_id    text not null references public.courses on delete cascade,
  title        text not null,
  body_md      text not null default '',     -- текст урока, Markdown + [[вики-ссылки]]
  scene        text,                         -- 'molecule' | 'pendulum' | 'truss' | …
  scene_params jsonb not null default '{}',
  published    boolean not null default false,
  sort         smallint not null default 0,
  search       tsvector generated always as (
                 setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
                 setweight(to_tsvector('simple', coalesce(body_md, '')), 'B')) stored,
  updated_at   timestamptz not null default now(),
  updated_by   uuid references auth.users,
  primary key (course_id, id)
);
create index on public.lessons using gin (search);

-- урок ↔ темы школьной программы (многие-ко-многим)
create table public.lesson_topics (
  course_id    text not null,
  lesson_id    text not null,
  topic_id     uuid not null references public.curriculum_topics on delete cascade,
  primary key (course_id, lesson_id, topic_id),
  foreign key (course_id, lesson_id) references public.lessons on delete cascade
);

create table public.glossary_terms (
  slug         text primary key,             -- 'covalent-bond'
  title        text not null,
  body_md      text not null default '',
  sources      jsonb not null default '{}',  -- {"wikipedia": {"uk": "Ковалентний зв'язок", "ru": "…"}}
  published    boolean not null default true,
  search       tsvector generated always as (
                 setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
                 setweight(to_tsvector('simple', coalesce(body_md, '')), 'B')) stored,
  updated_at   timestamptz not null default now(),
  updated_by   uuid references auth.users
);
create index on public.glossary_terms using gin (search);
create index on public.glossary_terms using gin (title gin_trgm_ops);

-- история правок контента (кто и что поменял)
create table public.content_revisions (
  id           bigint generated always as identity primary key,
  entity       text not null,                -- 'lesson' | 'glossary_term' | 'course'
  entity_key   text not null,
  body         jsonb not null,               -- снимок записи до правки
  edited_by    uuid references auth.users,
  edited_at    timestamptz not null default now()
);

-- =====================================================================
-- 4. Тесты и знания студента
-- =====================================================================
create table public.quiz_questions (
  id           uuid primary key default gen_random_uuid(),
  topic_id     uuid references public.curriculum_topics on delete set null,
  course_id    text,
  lesson_id    text,
  kind         text not null default 'single' check (kind in ('single', 'multiple', 'number', 'text')),
  prompt_md    text not null,
  options      jsonb,                        -- [{"id":"a","text":"…"}]
  answer       jsonb not null,               -- {"ids":["a"]} | {"value":2.0,"tolerance":0.05}
  explanation_md text,
  difficulty   smallint not null default 2 check (difficulty between 1 and 5),
  published    boolean not null default false,
  foreign key (course_id, lesson_id) references public.lessons on delete cascade
);

create table public.quiz_attempts (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references auth.users on delete cascade default auth.uid(),
  question_id  uuid not null references public.quiz_questions on delete cascade,
  given        jsonb not null,
  correct      boolean not null,
  created_at   timestamptz not null default now()
);
create index on public.quiz_attempts (user_id, created_at desc);

-- освоение темы: 0..1, обновляется после каждой попытки
create table public.topic_mastery (
  user_id      uuid not null references auth.users on delete cascade,
  topic_id     uuid not null references public.curriculum_topics on delete cascade,
  score        real not null default 0.5 check (score between 0 and 1),
  attempts     integer not null default 0,
  updated_at   timestamptz not null default now(),
  primary key (user_id, topic_id)
);

create function public.update_mastery() returns trigger
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  select topic_id into t from public.quiz_questions where id = new.question_id;
  if t is null then return new; end if;
  -- экспоненциальное сглаживание: свежие ответы важнее старых
  insert into public.topic_mastery (user_id, topic_id, score, attempts)
  values (new.user_id, t, case when new.correct then 0.65 else 0.35 end, 1)
  on conflict (user_id, topic_id) do update
    set score = topic_mastery.score * 0.7 + (case when new.correct then 1 else 0 end) * 0.3,
        attempts = topic_mastery.attempts + 1,
        updated_at = now();
  return new;
end $$;

create trigger quiz_attempt_mastery after insert on public.quiz_attempts
  for each row execute function public.update_mastery();

create table public.lesson_progress (
  user_id      uuid not null references auth.users on delete cascade default auth.uid(),
  course_id    text not null,
  lesson_id    text not null,
  status       text not null default 'started' check (status in ('started', 'completed')),
  updated_at   timestamptz not null default now(),
  primary key (user_id, course_id, lesson_id),
  foreign key (course_id, lesson_id) references public.lessons on delete cascade
);

-- слабые темы текущего пользователя → кандидаты для «разжёвывания»
create view public.my_weak_topics with (security_invoker = true) as
  select m.topic_id, t.title, t.subject_id, t.grade, m.score, m.attempts
  from public.topic_mastery m
  join public.curriculum_topics t on t.id = m.topic_id
  where m.user_id = auth.uid() and m.score < 0.6
  order by m.score asc;

-- =====================================================================
-- 5. Поддержка и ИИ-ассистент
-- =====================================================================
create table public.support_tickets (
  id           bigint generated always as identity primary key,
  user_id      uuid references auth.users on delete set null default auth.uid(),
  email        text,                         -- для анонимных обращений
  subject      text not null,
  status       text not null default 'open' check (status in ('open', 'answered', 'closed')),
  page_url     text,
  created_at   timestamptz not null default now()
);

create table public.support_messages (
  id           bigint generated always as identity primary key,
  ticket_id    bigint not null references public.support_tickets on delete cascade,
  author_id    uuid references auth.users on delete set null default auth.uid(),
  body         text not null,
  created_at   timestamptz not null default now()
);

create table public.ai_conversations (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users on delete cascade default auth.uid(),
  course_id    text,
  lesson_id    text,
  title        text,
  created_at   timestamptz not null default now()
);

create table public.ai_messages (
  id           bigint generated always as identity primary key,
  conversation_id uuid not null references public.ai_conversations on delete cascade,
  role         text not null check (role in ('user', 'assistant')),
  content      jsonb not null,               -- текст + вызовы инструментов сцены
  created_at   timestamptz not null default now()
);

-- =====================================================================
-- 6. Row Level Security
-- =====================================================================
alter table public.profiles          enable row level security;
alter table public.subjects          enable row level security;
alter table public.curriculum_topics enable row level security;
alter table public.courses           enable row level security;
alter table public.lessons           enable row level security;
alter table public.lesson_topics     enable row level security;
alter table public.glossary_terms    enable row level security;
alter table public.content_revisions enable row level security;
alter table public.quiz_questions    enable row level security;
alter table public.quiz_attempts     enable row level security;
alter table public.topic_mastery     enable row level security;
alter table public.lesson_progress   enable row level security;
alter table public.support_tickets   enable row level security;
alter table public.support_messages  enable row level security;
alter table public.ai_conversations  enable row level security;
alter table public.ai_messages       enable row level security;

-- профили: свой читаешь и правишь; админ видит всех
create policy "own profile read"   on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- публичный контент: читают все; пишут редакторы
create policy "read subjects" on public.subjects for select using (true);
create policy "edit subjects" on public.subjects for all using (public.is_editor()) with check (public.is_editor());

create policy "read curriculum" on public.curriculum_topics for select using (true);
create policy "edit curriculum" on public.curriculum_topics for all using (public.is_editor()) with check (public.is_editor());

create policy "read courses" on public.courses for select using (published or public.is_editor());
create policy "edit courses" on public.courses for all using (public.is_editor()) with check (public.is_editor());

create policy "read lessons" on public.lessons for select using (published or public.is_editor());
create policy "edit lessons" on public.lessons for all using (public.is_editor()) with check (public.is_editor());

create policy "read lesson_topics" on public.lesson_topics for select using (true);
create policy "edit lesson_topics" on public.lesson_topics for all using (public.is_editor()) with check (public.is_editor());

create policy "read glossary" on public.glossary_terms for select using (published or public.is_editor());
create policy "edit glossary" on public.glossary_terms for all using (public.is_editor()) with check (public.is_editor());

create policy "editors read revisions" on public.content_revisions for select using (public.is_editor());
create policy "editors add revisions"  on public.content_revisions for insert with check (public.is_editor());

-- вопросы: читают только вошедшие (чтобы не светить ответы анонимам — ответы лучше проверять функцией)
create policy "read questions" on public.quiz_questions for select using ((published and auth.uid() is not null) or public.is_editor());
create policy "edit questions" on public.quiz_questions for all using (public.is_editor()) with check (public.is_editor());

-- личные данные студента
create policy "own attempts"  on public.quiz_attempts   for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own mastery"   on public.topic_mastery   for select using (user_id = auth.uid() or public.is_admin());
create policy "own progress"  on public.lesson_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- поддержка: пишет кто угодно, читает автор и админ
create policy "create ticket" on public.support_tickets for insert with check (user_id is null or user_id = auth.uid());
create policy "read ticket"   on public.support_tickets for select using (user_id = auth.uid() or public.is_admin());
create policy "admin ticket"  on public.support_tickets for update using (public.is_admin());
create policy "read messages" on public.support_messages for select using (
  public.is_admin() or exists (select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = auth.uid()));
create policy "write messages" on public.support_messages for insert with check (
  public.is_admin() or exists (select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = auth.uid()));

-- чаты с ИИ: только свои
create policy "own conversations" on public.ai_conversations for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own ai messages" on public.ai_messages for all using (
  exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = auth.uid()));

-- =====================================================================
-- 7. Поиск по темам (уроки + глоссарий) одним запросом
-- =====================================================================
create function public.search_content(q text, max_results int default 20)
returns table (kind text, key text, course_id text, title text, snippet text, rank real)
language sql stable as $$
  with query as (select websearch_to_tsquery('simple', q) as tsq)
  select 'lesson', l.id, l.course_id, l.title,
         ts_headline('simple', l.body_md, query.tsq, 'MaxWords=18, MinWords=8'),
         ts_rank(l.search, query.tsq)
  from public.lessons l, query
  where l.published and l.search @@ query.tsq
  union all
  select 'term', g.slug, null, g.title,
         ts_headline('simple', g.body_md, query.tsq, 'MaxWords=18, MinWords=8'),
         ts_rank(g.search, query.tsq) + similarity(g.title, q)
  from public.glossary_terms g, query
  where g.published and (g.search @@ query.tsq or g.title % q)
  order by 6 desc
  limit max_results
$$;

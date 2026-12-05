#!/usr/bin/env python3
"""Собирает supabase/seed.sql из файлов content/ (курсы, уроки, глоссарий, программа).
Запуск: python3 tools/build_seed.py  → затем выполнить seed.sql в Supabase SQL Editor.
Повторный запуск безопасен: строки обновляются (upsert)."""
import json, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
c = root / 'content'

def q(s):
    return 'null' if s is None else "'" + str(s).replace("'", "''") + "'"

def body(s):
    tag = '$md$'
    assert tag not in s
    return f'{tag}{s}{tag}'

out = ['-- СГЕНЕРИРОВАНО tools/build_seed.py — не править руками.', 'begin;', '']
cur = json.loads((c / 'curriculum/ua.json').read_text())
for i, s in enumerate(cur['subjects']):
    out.append(f"insert into public.subjects (id, title, color, sort) values ({q(s['id'])}, {q(s['title'])}, {q(s.get('color'))}, {i})\n"
               f"  on conflict (id) do update set title = excluded.title, color = excluded.color, sort = excluded.sort;")
for i, t in enumerate(cur['topics']):
    out.append(f"insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values "
               f"({q(t['id'])}, {q(t['subject'])}, {t['grade']}, {q(t['title'])}, {q(t.get('status', 'draft'))}, {i})\n"
               f"  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, "
               f"title = excluded.title, status = excluded.status, sort = excluded.sort;")
out.append('')

subj = {'Химия': 'chemistry', 'Хімія': 'chemistry', 'Физика': 'physics', 'Фізика': 'physics'}
courses = json.loads((c / 'courses.json').read_text())['courses']
for i, co in enumerate(courses):
    out.append(f"insert into public.courses (id, subject_id, title, description, level, color, published, sort) values "
               f"({q(co['id'])}, {q(subj.get(co.get('subject')))}, {q(co['title'])}, {q(co.get('description'))}, "
               f"{q(co.get('level'))}, {q(co.get('color'))}, true, {i})\n"
               f"  on conflict (id) do update set subject_id = excluded.subject_id, title = excluded.title, "
               f"description = excluded.description, level = excluded.level, color = excluded.color, sort = excluded.sort;")
    for j, l in enumerate(co['lessons']):
        md = (c / 'lessons' / co['id'] / f"{l['id']}.md").read_text()
        out.append(f"insert into public.lessons (course_id, id, title, body_md, scene, scene_params, published, sort) values "
                   f"({q(co['id'])}, {q(l['id'])}, {q(l['title'])}, {body(md)}, {q(l.get('scene'))}, "
                   f"{q(json.dumps(l.get('params', {}), ensure_ascii=False))}::jsonb, true, {j})\n"
                   f"  on conflict (course_id, id) do update set title = excluded.title, body_md = excluded.body_md, "
                   f"scene = excluded.scene, scene_params = excluded.scene_params, sort = excluded.sort;")
        out.append(f"delete from public.lesson_topics where course_id = {q(co['id'])} and lesson_id = {q(l['id'])};")
        for code in l.get('topics', []):
            out.append(f"insert into public.lesson_topics (course_id, lesson_id, topic_id) "
                       f"select {q(co['id'])}, {q(l['id'])}, id from public.curriculum_topics where code = {q(code)};")
    out.append('')

terms = json.loads((c / 'wiki/index.json').read_text())
for slug, t in terms.items():
    md = (c / 'wiki' / f'{slug}.md').read_text()
    out.append(f"insert into public.glossary_terms (slug, title, body_md, sources) values "
               f"({q(slug)}, {q(t['title'])}, {body(md)}, {q(json.dumps(t.get('sources', {}), ensure_ascii=False))}::jsonb)\n"
               f"  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;")

out += ['', 'commit;', '']
(root / 'supabase/seed.sql').write_text('\n'.join(out))
print('supabase/seed.sql:', len(courses), 'courses,', sum(len(x['lessons']) for x in courses), 'lessons,',
      len(terms), 'terms,', len(cur['topics']), 'topics')

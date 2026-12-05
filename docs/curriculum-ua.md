# Шкільна програма України — джерела

Курси й теми StudyScope прив'язуються до тем чинних програм МОН. Структура даних: `content/curriculum/ua.json` (зараз) → таблиця `curriculum_topics` у Supabase (потім).

## Офіційні джерела

| Що | Де |
|---|---|
| Перелік модельних навчальних програм НУШ 5–9 | [МОН: модельні програми 7–9 класів](https://mon.gov.ua/news/zatverdzheno-modelni-navchalni-programi-dlya-79-klasiv-nush), [огляд НУШ](https://nus.org.ua/2021/07/14/mon-zatverdylo-modelni-programy-nush-dlya-bazovoyi-shkoly-perelik/) |
| Програми природничої галузі (фізика, хімія, біологія, «Природничі науки» 5–6) | [ІМЗО: природнича освітня галузь](https://imzo.gov.ua/model-ni-navchal-ni-prohramy/pryrodnycha-osvitnia-haluz/) |
| Програми для 10–11 класів | [МОН: навчальні програми 10–11](https://mon.gov.ua/osvita-2/zagalna-serednya-osvita/osvitni-programi/navchalni-programi-dlya-10-11-klasiv) |
| Добірка програм 5–9 за предметами | [osvita.ua](https://osvita.ua/school/program/program-5-9/83193/) |

Важливо:
- з одного предмета може бути **кілька** модельних програм різних авторів (напр. хімія 7–9: Лашевська, Григорович) — школа обирає одну. Для платформи беремо спільний «стрижень» тем і зберігаємо, з якої програми тема;
- профільна старша школа за новим стандартом (постанова КМУ № 851 від 2024 р.) запроваджується поступово; поки 10–11 класи вчаться за програмами за стандартом 2011 року.

## Як наповнювати

1. Завантажити PDF програми з МОН/ІМЗО.
2. Виписати розділи й теми по класах → `curriculum_topics` (`subject_id`, `grade`, `parent_id`, `title`, `expected_results`, `source_doc`).
3. Позначити `status = verified` після звірки.
4. Прив'язати уроки до тем (`lesson_topics`, у статичній версії — поле `topics` у `courses.json`).

Поточні теми в `ua.json` — **чернетка** за структурою програм з фізики й хімії 7–9 класів; їх треба звірити з документами.

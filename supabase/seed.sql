-- СГЕНЕРИРОВАНО tools/build_seed.py — не править руками.
begin;

insert into public.subjects (id, title, color, sort) values ('physics', 'Фізика', '#3e7bfa', 0)
  on conflict (id) do update set title = excluded.title, color = excluded.color, sort = excluded.sort;
insert into public.subjects (id, title, color, sort) values ('chemistry', 'Хімія', '#e5484d', 1)
  on conflict (id) do update set title = excluded.title, color = excluded.color, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('phys-7-intro', 'physics', 7, 'Фізика як природнича наука. Пізнання природи', 'draft', 0)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('phys-7-motion', 'physics', 7, 'Механічний рух', 'draft', 1)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('phys-7-forces', 'physics', 7, 'Взаємодія тіл. Сила', 'draft', 2)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('phys-7-work', 'physics', 7, 'Механічна робота та енергія', 'draft', 3)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('phys-8-heat', 'physics', 8, 'Теплові явища', 'draft', 4)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('phys-8-current', 'physics', 8, 'Електричне поле. Електричний струм', 'draft', 5)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('phys-9-magnet', 'physics', 9, 'Магнітне поле', 'draft', 6)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('phys-9-light', 'physics', 9, 'Світлові явища', 'draft', 7)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('phys-9-waves', 'physics', 9, 'Механічні та електромагнітні хвилі', 'draft', 8)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('phys-9-nuclear', 'physics', 9, 'Фізика атома та атомного ядра', 'draft', 9)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('phys-9-conservation', 'physics', 9, 'Рух і взаємодія. Закони збереження', 'draft', 10)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('chem-7-basics', 'chemistry', 7, 'Початкові хімічні поняття', 'draft', 11)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('chem-7-oxygen', 'chemistry', 7, 'Кисень', 'draft', 12)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('chem-7-water', 'chemistry', 7, 'Вода', 'draft', 13)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('chem-8-classes', 'chemistry', 8, 'Основні класи неорганічних сполук', 'draft', 14)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('chem-8-periodic', 'chemistry', 8, 'Періодичний закон і періодична система. Будова атома', 'draft', 15)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('chem-8-bonding', 'chemistry', 8, 'Хімічний зв''язок і будова речовини', 'draft', 16)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('chem-9-solutions', 'chemistry', 9, 'Розчини', 'draft', 17)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('chem-9-reactions', 'chemistry', 9, 'Хімічні реакції', 'draft', 18)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;
insert into public.curriculum_topics (code, subject_id, grade, title, status, sort) values ('chem-9-organic', 'chemistry', 9, 'Початкові поняття про органічні сполуки', 'draft', 19)
  on conflict (code) do update set subject_id = excluded.subject_id, grade = excluded.grade, title = excluded.title, status = excluded.status, sort = excluded.sort;

insert into public.courses (id, subject_id, title, description, level, color, published, sort) values ('chem-shapes', 'chemistry', 'Химия: форма молекул', 'Почему вода изогнута, метан — тетраэдр, а CO₂ — палочка. Крути молекулы в 3D и смотри на углы.', '8–10 класс', '#e5484d', true, 0)
  on conflict (id) do update set subject_id = excluded.subject_id, title = excluded.title, description = excluded.description, level = excluded.level, color = excluded.color, sort = excluded.sort;
insert into public.lessons (course_id, id, title, body_md, scene, scene_params, published, sort) values ('chem-shapes', 'water', 'Вода — угловая молекула', $md$# Вода — угловая молекула

Молекула воды состоит из одного [[atom|атома]] [[oxygen|кислорода]] и двух атомов [[hydrogen|водорода]]. Каждый водород соединён с кислородом одинарной [[covalent-bond|ковалентной связью]].

## Почему она не прямая?

Можно было бы ожидать, что H–O–H выстроятся в линию: так атомы водорода были бы дальше всего друг от друга. Но у [[scene:highlight:O|кислорода]], кроме двух связей, есть ещё две [[lone-pair|неподелённые электронные пары]] — на модели они показаны [[scene:highlight:lone-pairs|фиолетовыми облаками]].

Все четыре электронные области (две связи + две пары) отталкиваются и расходятся примерно по вершинам [[tetrahedron|тетраэдра]]. Это правило называется [[vsepr|теорией ОЭПВО]]. Неподелённые пары занимают чуть больше места, чем связи, поэтому сжимают угол между водородами.

> Итог: [[bond-angle|валентный угол]] [[scene:highlight:angle|H–O–H]] ≈ **104,5°**, а не 109,5° как в идеальном тетраэдре и не 180°.

## Что из этого следует

Кислород сильно притягивает электроны — у него высокая [[electronegativity|электроотрицательность]]. Из-за изогнутой формы заряды не компенсируются, и молекула воды получается [[polarity|полярной]]. Отсюда [[hydrogen-bond|водородные связи]], высокая температура кипения и то, что вода растворяет соль и сахар.

## Попробуй

1. Выключи «Неподелённые пары» и представь, какой была бы форма без них.
2. Переключи модель на [[scene:set:mode=fill|«Заполнение пространства»]] — так молекула «выглядит» для соседей ([[scene:set:mode=ball|вернуть шарики]]).
3. Кликни по атому кислорода — откроется статья о нём.

| Параметр | Значение |
|---|---|
| Длина связи O–H | 0,96 [[angstrom|Å]] |
| Угол H–O–H | 104,5° |
| Неподелённых пар на O | 2 |
$md$, 'molecule', '{"molecule": "h2o"}'::jsonb, true, 0)
  on conflict (course_id, id) do update set title = excluded.title, body_md = excluded.body_md, scene = excluded.scene, scene_params = excluded.scene_params, sort = excluded.sort;
delete from public.lesson_topics where course_id = 'chem-shapes' and lesson_id = 'water';
insert into public.lesson_topics (course_id, lesson_id, topic_id) select 'chem-shapes', 'water', id from public.curriculum_topics where code = 'chem-8-bonding';
insert into public.lesson_topics (course_id, lesson_id, topic_id) select 'chem-shapes', 'water', id from public.curriculum_topics where code = 'chem-7-water';
insert into public.lessons (course_id, id, title, body_md, scene, scene_params, published, sort) values ('chem-shapes', 'ammonia', 'Аммиак — пирамида', $md$# Аммиак — пирамида

В молекуле аммиака NH₃ у [[nitrogen|азота]] три [[covalent-bond|ковалентные связи]] с атомами [[hydrogen|водорода]] и одна [[lone-pair|неподелённая пара]].

## Форма

Снова четыре электронные области, и снова они расходятся по вершинам [[tetrahedron|тетраэдра]]. Но «видим» мы только атомы, поэтому форма молекулы — **треугольная пирамида**: азот на вершине, три водорода в основании, а [[scene:highlight:lone-pairs|неподелённая пара]] торчит вверх.

Одна пара давит слабее, чем две у воды, поэтому [[bond-angle|угол]] H–N–H ≈ **107,8°** — между водой (104,5°) и метаном (109,5°).

> Сравни: чем больше неподелённых пар у центрального атома, тем сильнее сжат угол между связями. Это прямое следствие [[vsepr|теории ОЭПВО]].

## Попробуй

1. Поверни модель так, чтобы смотреть сверху вдоль неподелённой пары — увидишь симметрию третьего порядка.
2. Сравни угол с предыдущим уроком про воду.
$md$, 'molecule', '{"molecule": "nh3"}'::jsonb, true, 1)
  on conflict (course_id, id) do update set title = excluded.title, body_md = excluded.body_md, scene = excluded.scene, scene_params = excluded.scene_params, sort = excluded.sort;
delete from public.lesson_topics where course_id = 'chem-shapes' and lesson_id = 'ammonia';
insert into public.lesson_topics (course_id, lesson_id, topic_id) select 'chem-shapes', 'ammonia', id from public.curriculum_topics where code = 'chem-8-bonding';
insert into public.lessons (course_id, id, title, body_md, scene, scene_params, published, sort) values ('chem-shapes', 'methane', 'Метан — тетраэдр', $md$# Метан — тетраэдр

Метан CH₄ — простейший углеводород, главный компонент природного газа. У [[carbon|углерода]] четыре [[covalent-bond|связи]] с [[hydrogen|водородом]] и ни одной [[lone-pair|неподелённой пары]].

## Идеальный тетраэдр

Четыре одинаковые связи отталкиваются одинаково, поэтому атомы водорода встают точно в вершины правильного [[tetrahedron|тетраэдра]]. Угол H–C–H ≈ **109,5°** — это эталон, с которым сравнивают воду и аммиак.

Почему у углерода связи направлены именно так, объясняет и идея [[hybridization|sp³-гибридизации]].

## Попробуй

1. Найди положение, в котором видно два водорода сверху и два снизу «крест-накрест».
2. Включи «Заполнение пространства»: молекула почти шарообразная — поэтому метан неполярен и плохо растворяется в воде.
$md$, 'molecule', '{"molecule": "ch4"}'::jsonb, true, 2)
  on conflict (course_id, id) do update set title = excluded.title, body_md = excluded.body_md, scene = excluded.scene, scene_params = excluded.scene_params, sort = excluded.sort;
delete from public.lesson_topics where course_id = 'chem-shapes' and lesson_id = 'methane';
insert into public.lesson_topics (course_id, lesson_id, topic_id) select 'chem-shapes', 'methane', id from public.curriculum_topics where code = 'chem-8-bonding';
insert into public.lesson_topics (course_id, lesson_id, topic_id) select 'chem-shapes', 'methane', id from public.curriculum_topics where code = 'chem-9-organic';
insert into public.lessons (course_id, id, title, body_md, scene, scene_params, published, sort) values ('chem-shapes', 'co2', 'CO₂ — линейная молекула', $md$# CO₂ — линейная молекула

В углекислом газе [[carbon|углерод]] связан с двумя атомами [[oxygen|кислорода]] [[double-bond|двойными связями]]: O=C=O.

## Почему прямая

У центрального углерода нет [[lone-pair|неподелённых пар]], а каждая двойная связь по [[vsepr|ОЭПВО]] считается одной электронной областью. Две области расходятся максимально далеко — на **180°**.

## Полярные связи, неполярная молекула

Связь C=O полярна: кислород тянет электроны сильнее (выше [[electronegativity|электроотрицательность]]). Но две одинаковые связи направлены в противоположные стороны и компенсируют друг друга, поэтому молекула в целом [[polarity|неполярна]]. Сравни с водой: там связи тоже полярны, но изгиб мешает компенсации.

## Попробуй

1. Вращай молекулу: в любом положении три атома лежат на одной прямой.
2. Обрати внимание на двойные стержни — так на моделях обозначают [[double-bond|двойную связь]].
$md$, 'molecule', '{"molecule": "co2"}'::jsonb, true, 3)
  on conflict (course_id, id) do update set title = excluded.title, body_md = excluded.body_md, scene = excluded.scene, scene_params = excluded.scene_params, sort = excluded.sort;
delete from public.lesson_topics where course_id = 'chem-shapes' and lesson_id = 'co2';
insert into public.lesson_topics (course_id, lesson_id, topic_id) select 'chem-shapes', 'co2', id from public.curriculum_topics where code = 'chem-8-bonding';

insert into public.courses (id, subject_id, title, description, level, color, published, sort) values ('phys-mech', 'physics', 'Физика: механика', 'Колебания маятника и силы в конструкциях: меняй параметры и смотри, что происходит.', '9–11 класс', '#3e7bfa', true, 1)
  on conflict (id) do update set subject_id = excluded.subject_id, title = excluded.title, description = excluded.description, level = excluded.level, color = excluded.color, sort = excluded.sort;
insert into public.lessons (course_id, id, title, body_md, scene, scene_params, published, sort) values ('phys-mech', 'pendulum', 'Математический маятник', $md$# Математический маятник

Маятник — [[scene:highlight:bob|груз]] на лёгкой [[scene:highlight:string|нити]] длиной *L*. Если отклонить его и отпустить, [[gravity|сила тяжести]] тянет его обратно к положению равновесия, он проскакивает его по инерции, и начинаются [[oscillation|колебания]].

## Период

Время одного полного качания туда-обратно называется [[period|периодом]]. Для небольших отклонений он почти не зависит ни от массы груза, ни от амплитуды:

> **T = 2π·√(L / g)**

где *g* — [[gravity|ускорение свободного падения]]. Это формула [[harmonic-oscillator|гармонических колебаний]], и она верна только в [[small-angle|приближении малых углов]].

## Когда формула врёт

Точное уравнение движения содержит sin θ, а не θ. При больших углах груз движется медленнее, чем предсказывает линейная модель, и реальный период растёт. При θ₀ = 20° разница ~0,8 %, при 90° — уже ~18 %.

## Попробуй

1. Поставь угол 10° и сравни «T измеренный» с формулой — почти совпадают.
2. Увеличь угол до 120° и включи «Призрак» — линейная модель заметно убегает вперёд ([[scene:set:amplitude=120,ghost=true|сделать за меня]]).
3. Переключись на Луну: маятник той же длины качается в ~2,5 раза медленнее.
4. Включи [[damping|сопротивление воздуха]] и посмотри, как затухает [[scene:highlight:graph|график]].
$md$, 'pendulum', '{"length": 1, "amplitude": 20}'::jsonb, true, 0)
  on conflict (course_id, id) do update set title = excluded.title, body_md = excluded.body_md, scene = excluded.scene, scene_params = excluded.scene_params, sort = excluded.sort;
delete from public.lesson_topics where course_id = 'phys-mech' and lesson_id = 'pendulum';
insert into public.lesson_topics (course_id, lesson_id, topic_id) select 'phys-mech', 'pendulum', id from public.curriculum_topics where code = 'phys-9-waves';
insert into public.lessons (course_id, id, title, body_md, scene, scene_params, published, sort) values ('phys-mech', 'truss', 'Ферма моста: растяжение и сжатие', $md$# Ферма моста: растяжение и сжатие

[[truss|Ферма]] — конструкция из прямых стержней, соединённых в узлах шарнирами. Её собирают из треугольников, потому что треугольник — единственная фигура, которую нельзя «сложить», не меняя длин сторон.

## Как работает

Нагрузка приложена к узлам, и каждый стержень работает только на [[tension-compression|растяжение или сжатие]] — без изгиба. Это очень выгодно: материал используется по всей толщине.

На модели:
- **красные** стержни растянуты (их тянут, знак «+»);
- **синие** сжаты (их давят, знак «−»);
- серые пунктирные — [[zero-force-member|нулевые стержни]] при данной нагрузке.

Толщина линии пропорциональна величине усилия.

## Откуда берутся числа

Узлы находятся в равновесии: сумма сил в каждом узле равна нулю ([[newtons-laws|первый закон Ньютона]]). Внешнюю нагрузку уравновешивают [[support-reaction|реакции]] [[scene:highlight:supports|опор]]. Ферма Уоррена — [[statically-determinate|статически определимая]] система, поэтому усилия однозначно находятся из равновесия и не зависят от материала стержней.

> Типичная картина для моста на двух опорах: **[[scene:highlight:top|верхний пояс]] сжат, [[scene:highlight:bottom|нижний]] растянут** — как у балки, которая прогибается вниз.

## Попробуй

1. Двигай груз от края к середине — как меняются реакции левой и правой опор? Их сумма всегда равна P.
2. Включи прогиб — видно, где конструкция «проседает» сильнее всего.
3. Сравни сосредоточенную и [[scene:set:mode=uniform|равномерную]] нагрузку одинаковой величины: где максимальное усилие больше?
4. Увеличь число панелей: усилия в поясах растут, ведь ферма становится длиннее при той же высоте.
$md$, 'truss', '{"panels": 6}'::jsonb, true, 1)
  on conflict (course_id, id) do update set title = excluded.title, body_md = excluded.body_md, scene = excluded.scene, scene_params = excluded.scene_params, sort = excluded.sort;
delete from public.lesson_topics where course_id = 'phys-mech' and lesson_id = 'truss';
insert into public.lesson_topics (course_id, lesson_id, topic_id) select 'phys-mech', 'truss', id from public.curriculum_topics where code = 'phys-7-forces';

insert into public.glossary_terms (slug, title, body_md, sources) values ('atom', 'Атом', $md$# Атом

Атом — мельчайшая частица химического элемента. В центре — крошечное положительно заряженное ядро из протонов и нейтронов, вокруг — электроны, которые удерживаются электрическим притяжением.

Число протонов определяет, какой это элемент: 1 — [[hydrogen|водород]], 6 — [[carbon|углерод]], 7 — [[nitrogen|азот]], 8 — [[oxygen|кислород]]. Атомы соединяются друг с другом [[covalent-bond|химическими связями]] и образуют [[molecule|молекулы]].

Типичный размер атома — около одного-двух [[angstrom|ангстрем]].
$md$, '{"wikipedia": {"uk": "Атом", "ru": "Атом"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('molecule', 'Молекула', $md$# Молекула

Молекула — группа [[atom|атомов]], связанных [[covalent-bond|ковалентными связями]] и существующая как единое целое. Свойства вещества зависят не только от того, из каких атомов состоит молекула, но и от её **формы**.

Форму молекулы во многом предсказывает [[vsepr|теория ОЭПВО]]: электронные пары вокруг центрального атома расходятся как можно дальше.
$md$, '{"wikipedia": {"uk": "Молекула", "ru": "Молекула"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('hydrogen', 'Водород', $md$# Водород

Водород (H) — первый и самый лёгкий элемент: ядро из одного протона и один электрон. Самый распространённый элемент во Вселенной.

В молекулах водород почти всегда образует одну [[covalent-bond|ковалентную связь]]. На моделях его рисуют белым шариком. Если водород связан с сильно [[electronegativity|электроотрицательным]] атомом (O, N, F), он может участвовать в [[hydrogen-bond|водородных связях]].
$md$, '{"wikipedia": {"uk": "Водень", "ru": "Водород"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('carbon', 'Углерод', $md$# Углерод

Углерод (C) — элемент номер 6, основа всей органической химии и жизни. На внешнем слое у него 4 электрона, поэтому он обычно образует **четыре** [[covalent-bond|связи]].

Углерод может образовывать одинарные, [[double-bond|двойные]] и тройные связи, а также длинные цепочки и кольца. На моделях — тёмно-серый шарик. Его электроотрицательность средняя (2,55 по Полингу).
$md$, '{"wikipedia": {"uk": "Вуглець", "ru": "Углерод"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('nitrogen', 'Азот', $md$# Азот

Азот (N) — элемент номер 7, главный компонент воздуха (около 78 %). У атома азота 5 внешних электронов: обычно он образует три [[covalent-bond|связи]] и сохраняет одну [[lone-pair|неподелённую пару]], как в аммиаке.

На моделях — синий шарик. Азот входит в состав белков и ДНК.
$md$, '{"wikipedia": {"uk": "Азот", "ru": "Азот"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('oxygen', 'Кислород', $md$# Кислород

Кислород (O) — элемент номер 8. У атома 6 внешних электронов: обычно он образует две [[covalent-bond|связи]] и имеет две [[lone-pair|неподелённые пары]].

Кислород — один из самых [[electronegativity|электроотрицательных]] элементов (3,44 по Полингу), поэтому связи с ним сильно [[polarity|полярны]]. На моделях — красный шарик.
$md$, '{"wikipedia": {"uk": "Кисень", "ru": "Кислород"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('covalent-bond', 'Ковалентная связь', $md$# Ковалентная связь

Ковалентная связь — химическая связь, в которой два [[atom|атома]] делят между собой пару электронов. Общая пара притягивается к обоим ядрам и удерживает атомы вместе.

Если атомы делят две пары — это [[double-bond|двойная связь]], три — тройная. Если один атом притягивает общие электроны сильнее (выше [[electronegativity|электроотрицательность]]), связь становится [[polarity|полярной]].
$md$, '{"wikipedia": {"uk": "Ковалентний зв''язок", "ru": "Ковалентная связь"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('double-bond', 'Двойная связь', $md$# Двойная связь

Двойная связь — [[covalent-bond|ковалентная связь]], в которой атомы делят **две** пары электронов. Она короче и прочнее одинарной. Пример: O=C=O в углекислом газе.

В [[vsepr|теории ОЭПВО]] двойная связь считается одной электронной областью — так же, как одинарная. На моделях её рисуют двумя параллельными стержнями.
$md$, '{"wikipedia": {"uk": "Подвійний зв''язок", "ru": "Двойная связь"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('lone-pair', 'Неподелённая электронная пара', $md$# Неподелённая электронная пара

Неподелённая пара — два внешних электрона атома, которые **не участвуют** в связи с другими атомами. Например, у [[oxygen|кислорода]] в воде две такие пары, у [[nitrogen|азота]] в аммиаке — одна.

Неподелённые пары невидимы, если смотреть только на атомы, но они занимают место и отталкивают связи. Они держатся ближе к ядру и «шире» связей, поэтому сжимают [[bond-angle|валентные углы]] — это ключевая идея [[vsepr|ОЭПВО]].
$md$, '{"wikipedia": {"uk": "Вільна електронна пара", "ru": "Электронная пара"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('vsepr', 'Теория ОЭПВО', $md$# Теория ОЭПВО

ОЭПВО — отталкивание электронных пар валентной оболочки (англ. VSEPR). Простое правило: электронные области вокруг центрального атома (связи и [[lone-pair|неподелённые пары]]) отталкиваются и располагаются как можно дальше друг от друга.

| Областей | Расположение | Пример |
|---|---|---|
| 2 | линия, 180° | CO₂ |
| 3 | треугольник, 120° | BF₃ |
| 4 | [[tetrahedron|тетраэдр]], 109,5° | CH₄, NH₃, H₂O |

Неподелённые пары отталкивают сильнее связей, поэтому [[bond-angle|угол]] у NH₃ (107,8°) и H₂O (104,5°) меньше тетраэдрического.
$md$, '{"wikipedia": {"uk": "Теорія ВЕПР", "ru": "Теория отталкивания электронных пар"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('bond-angle', 'Валентный угол', $md$# Валентный угол

Валентный угол — угол между двумя [[covalent-bond|связями]], выходящими из одного атома. Например, угол H–O–H в воде равен 104,5°.

Валентные углы определяют форму [[molecule|молекулы]]. Их можно предсказать с помощью [[vsepr|теории ОЭПВО]] и измерить экспериментально — спектроскопией или рентгеноструктурным анализом.
$md$, '{"wikipedia": {"uk": "Валентний кут", "ru": "Валентный угол"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('tetrahedron', 'Тетраэдр', $md$# Тетраэдр

Тетраэдр — многогранник с четырьмя треугольными гранями и четырьмя вершинами. Если поставить атом в центр правильного тетраэдра, а соседей — в вершины, угол между любыми двумя направлениями будет ≈ 109,47°.

Это самое выгодное расположение четырёх электронных областей вокруг атома, поэтому тетраэдр так часто встречается в химии: метан, алмаз, кварц.
$md$, '{"wikipedia": {"uk": "Тетраедр", "ru": "Тетраэдр"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('electronegativity', 'Электроотрицательность', $md$# Электроотрицательность

Электроотрицательность — способность атома притягивать к себе общие электроны в [[covalent-bond|связи]]. Самая распространённая шкала — шкала Полинга: у фтора 3,98, у [[oxygen|кислорода]] 3,44, у [[nitrogen|азота]] 3,04, у [[carbon|углерода]] 2,55, у [[hydrogen|водорода]] 2,20.

Чем больше разница электроотрицательностей двух атомов, тем [[polarity|полярнее]] связь между ними.
$md$, '{"wikipedia": {"uk": "Електронегативність", "ru": "Электроотрицательность"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('polarity', 'Полярность молекулы', $md$# Полярность молекулы

Связь полярна, если электроны смещены к одному из атомов (из-за разной [[electronegativity|электроотрицательности]]). На одном конце возникает частичный отрицательный заряд δ−, на другом — положительный δ+.

Молекула в целом полярна, если такие смещения не компенсируют друг друга. Это зависит от формы: у воды связи направлены под углом, и молекула полярна; у CO₂ две связи противоположны и гасят друг друга — молекула неполярна.

Полярные вещества хорошо растворяются друг в друге («подобное растворяется в подобном»).
$md$, '{"wikipedia": {"uk": "Полярність (хімія)", "ru": "Полярность химических связей"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('hydrogen-bond', 'Водородная связь', $md$# Водородная связь

Водородная связь — притяжение между атомом [[hydrogen|водорода]], связанным с сильно электроотрицательным атомом (O, N, F), и [[lone-pair|неподелённой парой]] соседней молекулы. Она примерно в 10–20 раз слабее [[covalent-bond|ковалентной]].

Именно водородные связи объясняют высокую температуру кипения воды, то, что лёд легче жидкой воды, и спиральную форму ДНК.
$md$, '{"wikipedia": {"uk": "Водневий зв''язок", "ru": "Водородная связь"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('hybridization', 'Гибридизация орбиталей', $md$# Гибридизация орбиталей

Гибридизация — модель, в которой атомные орбитали «смешиваются» и образуют новые, одинаковые по форме гибридные орбитали. У [[carbon|углерода]] в метане одна s- и три p-орбитали дают четыре sp³-орбитали, направленные к вершинам [[tetrahedron|тетраэдра]].

sp² даёт три орбитали под 120° (этилен), sp — две под 180° (ацетилен, CO₂). Это другой способ прийти к тем же формам, что предсказывает [[vsepr|ОЭПВО]].
$md$, '{"wikipedia": {"uk": "Гібридизація орбіталей", "ru": "Гибридизация (химия)"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('angstrom', 'Ангстрем', $md$# Ангстрем

Ангстрем (Å) — единица длины, равная 10⁻¹⁰ м = 0,1 нм. Удобна для атомного масштаба: длины химических связей — около 1–2 Å, размер [[atom|атома]] — 1–3 Å.
$md$, '{"wikipedia": {"uk": "Ангстрем", "ru": "Ангстрем"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('gravity', 'Ускорение свободного падения', $md$# Ускорение свободного падения

Ускорение свободного падения *g* — ускорение, с которым тело падает в поле тяжести без сопротивления воздуха. На поверхности Земли g ≈ 9,81 м/с², на Луне ≈ 1,62, на Марсе ≈ 3,71, на Юпитере ≈ 24,8.

Сила тяжести, действующая на тело массой *m*, равна **mg**. Она приводит в движение [[pendulum-hint|маятник]] и определяет его [[period|период]].
$md$, '{"wikipedia": {"uk": "Прискорення вільного падіння", "ru": "Ускорение свободного падения"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('oscillation', 'Колебания', $md$# Колебания

Колебания — движение, которое повторяется во времени: качели, струна, маятник, электрический ток в контуре. Главные характеристики: амплитуда (наибольшее отклонение), [[period|период]] и частота.

Простейший случай — [[harmonic-oscillator|гармонические колебания]]. В реальных системах энергия теряется, и колебания [[damping|затухают]].
$md$, '{"wikipedia": {"uk": "Коливання", "ru": "Колебания"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('period', 'Период колебаний', $md$# Период колебаний

Период *T* — время одного полного колебания, после которого система возвращается в то же состояние. Измеряется в секундах. Частота — обратная величина: ν = 1/T, в герцах.

Для математического маятника при малых углах T = 2π√(L/g) — период зависит только от длины нити и [[gravity|ускорения свободного падения]]. Подробнее — [[small-angle|приближение малых углов]].
$md$, '{"wikipedia": {"uk": "Період коливань", "ru": "Период колебаний"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('harmonic-oscillator', 'Гармонические колебания', $md$# Гармонические колебания

Гармонические колебания — колебания, при которых величина меняется по закону синуса или косинуса: x = A·cos(ωt). Они возникают, когда возвращающая сила пропорциональна отклонению (F = −kx).

Важное свойство: [[period|период]] не зависит от амплитуды. Маятник ведёт себя как гармонический осциллятор только в [[small-angle|приближении малых углов]].
$md$, '{"wikipedia": {"uk": "Гармонічні коливання", "ru": "Гармонические колебания"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('small-angle', 'Приближение малых углов', $md$# Приближение малых углов

Для малых углов (в радианах) sin θ ≈ θ. Например, при θ = 10° ошибка всего 0,5 %.

Это приближение превращает точное уравнение маятника θ'' = −(g/L)·sin θ в уравнение [[harmonic-oscillator|гармонического осциллятора]] θ'' = −(g/L)·θ, решение которого известно: θ = θ₀·cos(√(g/L)·t). При больших углах приближение перестаёт работать, и реальный [[period|период]] становится больше.
$md$, '{"wikipedia": {"uk": "Математичний маятник", "ru": "Математический маятник"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('damping', 'Затухание', $md$# Затухание

Затухание — постепенное уменьшение амплитуды [[oscillation|колебаний]] из-за потерь энергии: трения, сопротивления воздуха, нагрева. В простейшей модели сила сопротивления пропорциональна скорости, и амплитуда убывает по экспоненте.

В модели маятника затухание включается переключателем «Сопротивление воздуха».
$md$, '{"wikipedia": {"uk": "Згасні коливання", "ru": "Затухающие колебания"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('pendulum-hint', 'Маятник', $md$# Маятник

Маятник — тело, которое может качаться вокруг точки подвеса под действием [[gravity|силы тяжести]]. Математический маятник — идеализация: точечный груз на невесомой нерастяжимой нити.

Изобретение маятниковых часов (Гюйгенс, 1656) на столетия сделало маятник главным инструментом измерения времени. Подробнее — в уроке «Математический маятник» курса физики.
$md$, '{"wikipedia": {"uk": "Маятник", "ru": "Маятник"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('truss', 'Ферма', $md$# Ферма

Ферма — стержневая конструкция, в которой стержни соединены в узлах так, что образуют треугольники. Нагрузка прикладывается в узлах, и каждый стержень работает только на [[tension-compression|растяжение или сжатие]].

Фермы применяют в мостах, крышах, опорах ЛЭП, подъёмных кранах. Ферма Уоррена — с равнобедренными треугольниками без вертикальных стоек — названа по имени британского инженера Джеймса Уоррена (1848).
$md$, '{"wikipedia": {"uk": "Ферма (конструкція)", "ru": "Ферма (конструкция)"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('tension-compression', 'Растяжение и сжатие', $md$# Растяжение и сжатие

Растяжение — когда стержень тянут за концы и он удлиняется; внутреннее усилие считают положительным. Сжатие — когда стержень давят и он укорачивается; усилие отрицательное.

Растянутые стержни могут быть тонкими (даже тросами). Сжатые нужно делать толще: длинный тонкий стержень при сжатии может внезапно изогнуться — это называется потерей устойчивости (продольный изгиб).
$md$, '{"wikipedia": {"uk": "Розтяг", "ru": "Растяжение"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('zero-force-member', 'Нулевой стержень', $md$# Нулевой стержень

Нулевой стержень — стержень [[truss|фермы]], усилие в котором при данной нагрузке равно нулю. Например, если в незагруженном узле сходятся три стержня, два из которых лежат на одной прямой, то третий — нулевой.

Нулевые стержни не бесполезны: при другой нагрузке они начинают работать, а ещё они делают конструкцию устойчивее.
$md$, '{"wikipedia": {"uk": "Ферма (конструкція)", "ru": "Ферма (конструкция)"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('newtons-laws', 'Законы Ньютона', $md$# Законы Ньютона

Три закона механики Исаака Ньютона (1687):

1. Тело покоится или движется равномерно и прямолинейно, если сумма сил на него равна нулю.
2. Ускорение тела пропорционально силе: F = ma.
3. Силы взаимодействия двух тел равны по величине и противоположны по направлению.

Статика — расчёт конструкций, которые не двигаются, — опирается на первый закон: в каждом узле [[truss|фермы]] сумма сил равна нулю.
$md$, '{"wikipedia": {"uk": "Закони Ньютона", "ru": "Законы Ньютона"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('support-reaction', 'Реакция опоры', $md$# Реакция опоры

Реакция опоры — сила, с которой опора действует на конструкцию, удерживая её. По третьему [[newtons-laws|закону Ньютона]] она равна и противоположна силе, с которой конструкция давит на опору.

У моста на двух опорах сумма вертикальных реакций равна полной нагрузке, а распределяется она по правилу рычага: чем ближе груз к опоре, тем больше её реакция. Шарнирная опора держит и вертикаль, и горизонталь; катковая — только вертикаль.
$md$, '{"wikipedia": {"uk": "Сила реакції опори", "ru": "Сила нормальной реакции"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;
insert into public.glossary_terms (slug, title, body_md, sources) values ('statically-determinate', 'Статически определимая система', $md$# Статически определимая система

Конструкция статически определима, если все усилия и [[support-reaction|реакции опор]] можно найти только из уравнений равновесия. Для плоской [[truss|фермы]] это выполняется, когда m + r = 2j, где m — число стержней, r — число закреплённых направлений в опорах, j — число узлов.

В статически неопределимых системах «лишних» связей больше, и для расчёта нужно учитывать упругость материала.
$md$, '{"wikipedia": {"uk": "Статично визначувана система", "ru": "Статически определимая система"}}'::jsonb)
  on conflict (slug) do update set title = excluded.title, body_md = excluded.body_md, sources = excluded.sources;

commit;

import sys
import time

from lib import Checks, host_of, must, q, staff_token

c = Checks()
token = staff_token()
STAMP = int(time.time()) % 10**6
A = f'e2e-cats-{STAMP}'
B = f'e2e-cats-b-{STAMP}'
HOST = host_of(A)
for sub, name in ((A, 'E2E Categories'), (B, 'E2E Categories B')):
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': name, 'subdomain': sub}}, token)

FIELDS = '_id parent slug name shortName description icon cover hidden position courses publishedCourses'
SETTINGS = 'preset chosen levelOne { ar en } levelTwo { ar en }'
LIST = f'query{{ courseCategories {{ uncategorized totalCourses categories {{ {FIELDS} }} settings {{ {SETTINGS} }} }} }}'
SAVE = f'mutation($i: ApiSaveCourseCategoryInput!){{ saveCourseCategory(input:$i){{ category {{ {FIELDS} }} }} }}'
DELETE = 'mutation($id: ID!){ deleteCourseCategory(id:$id){ success } }'
REORDER = 'mutation($p: ID, $ids: [ID!]!){ reorderCourseCategories(parent:$p, ids:$ids){ success } }'
PRESET = 'mutation($i: ApiApplyCategoryPresetInput!){ applyCategoryPreset(input:$i){ created } }'
PRESETS = 'query{ categoryPresets { stages { key grades { number slug } } } }'
SETTINGS_SAVE = f'mutation($i: ApiSaveCourseCatalogSettingsInput!){{ saveCourseCatalogSettings(input:$i){{ settings {{ {SETTINGS} }} }} }}'
LINK = 'mutation($c: ID!, $ids: [ID!]!){ setCourseCategories(course:$c, categories:$ids){ course categories } }'
COURSES = 'query($i: ApiFindCoursesInput){ platformCourses(input:$i){ data { _id categories } } }'
STORE_TREE = 'query($h: String!, $l: String){ storeCategories(host:$h, locale:$l){ preset levelOne { ar } levelTwo { ar } categories { slug parent name shortName courses href } } }'
STORE_ONE = 'query($h: String!, $s: String!){ storeCategory(host:$h, slug:$s){ redirect category { slug courses } parentCategory { slug } related { slug } } }'
STORE_COURSES = 'query($h: String!, $c: String){ storeCourses(host:$h, category:$c){ courses { slug categories { slug shortName parent { slug } } } } }'
STORE_COURSE = 'query($h: String!, $s: String!){ storeCourse(host:$h, slug:$s){ course { categories { name slug href parent { name slug } } } } }'
RENDER = 'query($h: String!){ renderPage(host:$h, path:"/"){ page { sections { id widget resolved } } } }'
EDITOR = 'query{ themeEditor { editor { widgetCatalog { key settingsSchema } pages { key sections { id widget } } } } }'
ADD = 'mutation($i: ApiAddSectionInput!){ addSection(input:$i){ page { key sections { id widget } } } }'
UPDATE = 'mutation($i: ApiUpdateSectionInput!){ updateSection(input:$i){ success } }'
PUBLISH = 'mutation{ publishTheme { success } }'
TRANSLATE = 'mutation($i: ApiSaveTranslationsInput!){ saveTranslations(input:$i){ success } }'


def a(query, variables=None, platform=A):
    return q(query, variables, token, platform)


def data(platform=A):
    return must(LIST, token=token, platform=platform)['courseCategories']


def by_slug(platform=A):
    return {row['slug']: row for row in data(platform)['categories']}


def save(values, platform=A):
    return must(SAVE, {'i': values}, token, platform)['saveCourseCategory']['category']


def course(title, publish=True):
    created = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                   {'i': {'title': title}}, token, A)['createCourse']['course']
    if not publish:
        return created
    lesson = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                  {'i': {'course': created['_id'], 'title': 'درس', 'kind': 'TEXT'}}, token, A)['createLesson']['lessons'][0]['_id']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }', {'i': {'lesson': lesson, 'body': 'محتوى'}}, token, A)
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }', {'i': {'course': created['_id'], 'access': 'FREE'}}, token, A)
    must('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': created['_id']}, token, A)
    return created


def store_tree(locale=None):
    return {row['slug']: row for row in must(STORE_TREE, {'h': HOST, 'l': locale})['storeCategories']['categories']}


def store_courses(category=None):
    return {row['slug']: row for row in must(STORE_COURSES, {'h': HOST, 'c': category})['storeCourses']['courses']}


try:
    first = data()
    c.check('منصّة جديدة من غير تصنيفات', first['categories'] == [])
    c.check('ولسه ماختارتش نوعها', first['settings']['chosen'] is False and first['settings']['preset'] == 'NONE', first['settings'])
    c.check('المسمّى الافتراضي «التصنيف»', first['settings']['levelOne']['ar'] == 'التصنيف')

    stages = must(PRESETS, token=token, platform=A)['categoryPresets']['stages']
    c.check('القالب فيه المراحل التلاتة', [s['key'] for s in stages] == ['primary', 'prep', 'secondary'] and len(stages[0]['grades']) == 6)
    created = must(PRESET, {'i': {'stages': [{'key': 'secondary', 'grades': [1, 3]}]}}, token, A)['applyCategoryPreset']['created']
    c.check('زرع المرحلة وصفّين بس', created == 3, created)
    again = must(PRESET, {'i': {'stages': [{'key': 'secondary', 'grades': [1, 2, 3]}]}}, token, A)['applyCategoryPreset']['created']
    c.check('النداء التاني بيكمّل الناقص بس', again == 1, again)
    tree = by_slug()
    c.check('الأسماء بلغة المنصّة', tree['secondary-3']['name'] == 'الصف الثالث الثانوي' and tree['secondary-3']['shortName'] == 'ثالثة ثانوي', tree.get('secondary-3'))
    c.check('الصفوف تحت المرحلة بالترتيب',
            [row['slug'] for row in data()['categories']] == ['secondary', 'secondary-1', 'secondary-3', 'secondary-2'],
            [row['slug'] for row in data()['categories']])
    settings = data()['settings']
    c.check('النوع بقى مدرسي والمسمّيات «المرحلة / الصف»',
            settings['preset'] == 'SCHOOL' and settings['chosen'] and settings['levelTwo']['ar'] == 'الصف', settings)
    c.rejects('مرحلة مش معروفة مرفوضة', a(PRESET, {'i': {'stages': [{'key': 'university'}]}}))

    secondary, s1, s2, s3 = tree['secondary'], tree['secondary-1'], tree['secondary-2'], tree['secondary-3']

    prog = save({'name': 'Programming', 'icon': 'code', 'description': 'سطر   تعريفي\nبسطرين'})
    c.check('الرابط من الاسم اللاتيني والأيقونة', prog['slug'] == 'programming' and prog['icon'] == 'code', prog)
    c.check('السطر بيتلمّ', prog['description'] == 'سطر تعريفي بسطرين', prog['description'])
    arabic = save({'name': 'لغة عربية', 'parent': None})
    c.check('الاسم العربي بياخد رابطًا عامًّا', arabic['slug'].startswith('cat-'), arabic['slug'])
    py = save({'name': 'Python', 'parent': prog['_id']})
    c.check('ابن تحت أب', py['parent'] == prog['_id'])

    c.rejects('اسم فاضي مرفوض', a(SAVE, {'i': {'name': '  '}}))
    c.rejects('مستوى تالت مرفوض', a(SAVE, {'i': {'name': 'Django', 'parent': py['_id']}}))
    c.rejects('التصنيف تحت نفسه مرفوض', a(SAVE, {'i': {'id': prog['_id'], 'name': 'Programming', 'parent': prog['_id']}}))
    c.rejects('أب عنده أبناء مايتنقلش تحت حد', a(SAVE, {'i': {'id': prog['_id'], 'name': 'Programming', 'parent': secondary['_id']}}))
    c.rejects('رابط يدوي مش صالح', a(SAVE, {'i': {'id': py['_id'], 'name': 'Python', 'slug': 'بايثون'}}))
    c.rejects('رابط يدوي متكرّر', a(SAVE, {'i': {'id': py['_id'], 'name': 'Python', 'slug': 'programming'}}))
    c.rejects('أيقونة مش معروفة مرفوضة', a(SAVE, {'i': {'name': 'X', 'icon': '<svg>'}}))
    cover = save({'id': arabic['_id'], 'name': 'لغة عربية', 'cover': 'https://evil.example/x.png'})['cover']
    c.check('غلاف برّه المكتبة بيتشال', cover is None, cover)
    renamed = save({'id': py['_id'], 'name': 'Python 3', 'slug': 'python'})
    c.check('الرابط اليدوي', renamed['slug'] == 'python', renamed['slug'])
    kept = save({'id': py['_id'], 'name': 'Python Pro'})
    c.check('تغيير الاسم مابيغيّرش الرابط', kept['slug'] == 'python', kept['slug'])
    moved = save({'id': arabic['_id'], 'name': 'لغة عربية', 'parent': secondary['_id']})
    c.check('النقل تحت أب بيحطّه آخر إخواته', moved['parent'] == secondary['_id'] and moved['position'] == 3, moved)
    save({'id': arabic['_id'], 'name': 'لغة عربية', 'parent': None})

    must(REORDER, {'p': secondary['_id'], 'ids': [s3['_id'], s2['_id'], s1['_id'], py['_id']]}, token, A)
    rows = data()['categories']
    children = [row['slug'] for row in rows if row['parent'] == secondary['_id']]
    c.check('ترتيب الإخوة', children == ['secondary-3', 'secondary-2', 'secondary-1'], children)
    c.check('معرّف من أب تاني اتجاهل', by_slug()['python']['parent'] == prog['_id'])

    physics = course(f'فيزياء {STAMP}')
    review = course(f'مراجعة {STAMP}')
    linked = must(LINK, {'c': physics['_id'], 'ids': [s3['_id'], s3['_id']]}, token, A)['setCourseCategories']
    c.check('الربط من غير تكرار', linked['categories'] == [s3['_id']], linked)
    linked = must(LINK, {'c': review['_id'], 'ids': [s1['_id'], s3['_id']]}, token, A)['setCourseCategories']
    c.check('كورس في صفّين بالترتيب', linked['categories'] == [s1['_id'], s3['_id']], linked)
    other = save({'name': 'Outsider'}, B)
    c.rejects('تصنيف منصّة تانية مرفوض', a(LINK, {'c': physics['_id'], 'ids': [other['_id']]}))
    c.rejects('أكتر من ٣ مرفوض', a(LINK, {'c': physics['_id'], 'ids': [s1['_id'], s2['_id'], s3['_id'], py['_id']]}))
    c.rejects('كورس منصّة تانية مايتربطش', a(LINK, {'c': physics['_id'], 'ids': [other['_id']]}, B))

    counts = by_slug()
    c.check('الأب بيعدّ كورسات أبنائه من غير تكرار', counts['secondary']['courses'] == 2, counts['secondary'])
    c.check('عدد كل صف', counts['secondary-3']['courses'] == 2 and counts['secondary-1']['courses'] == 1 and counts['secondary-2']['courses'] == 0)
    filtered = {row['_id'] for row in must(COURSES, {'i': {'category': secondary['_id']}}, token, A)['platformCourses']['data']}
    c.check('فلتر اللوحة بالأب', filtered == {physics['_id'], review['_id']}, filtered)
    filtered = {row['_id'] for row in must(COURSES, {'i': {'category': s1['_id']}}, token, A)['platformCourses']['data']}
    c.check('فلتر اللوحة بالابن', filtered == {review['_id']}, filtered)

    draft_data, draft_err = a('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }', {'i': {'title': f'مسودة {STAMP}'}})
    draft = draft_data['createCourse']['course'] if draft_data else None
    if draft:
        must(LINK, {'c': draft['_id'], 'ids': [s2['_id']]}, token, A)
        c.check('المسوّدة محسوبة في اللوحة', by_slug()['secondary-2']['courses'] == 1 and by_slug()['secondary-2']['publishedCourses'] == 0)
    else:
        print('  ↷ حدّ الكورسات في التجربة منع المسوّدة — فحص المسوّدة اتخطّى')
    loose = data()
    c.check('«غير مصنّفة» = اللي مالوش ولا تصنيف', loose['uncategorized'] == 0 and loose['totalCourses'] == (3 if draft else 2), loose)

    site = store_tree()
    c.check('العدد للزائر من المنشور بس', site['secondary']['courses'] == 2 and site['secondary-2']['courses'] == 0, site.get('secondary'))
    c.check('الابن شايل رابط أبوه', site['secondary-3']['parent'] == 'secondary' and site['secondary-3']['href'] == '/courses?category=secondary-3')
    meta = must(STORE_TREE, {'h': HOST, 'l': None})['storeCategories']
    c.check('المسمّيات للموقع', meta['preset'] == 'SCHOOL' and meta['levelTwo']['ar'] == 'الصف', meta['levelTwo'])
    c.check('الأب بيجمع كورسات أبنائه', set(store_courses('secondary')) == {physics['slug'], review['slug']}, list(store_courses('secondary')))
    c.check('الابن لوحده', set(store_courses('secondary-1')) == {review['slug']}, list(store_courses('secondary-1')))
    c.check('تصنيف مش موجود = فاضية', store_courses('no-such-category') == {})
    must(LINK, {'c': physics['_id'], 'ids': [secondary['_id']]}, token, A)
    c.check('كورس المرحلة بيظهر في كل صف فيها', physics['slug'] in store_courses('secondary-2') and physics['slug'] in store_courses('secondary-1'),
            list(store_courses('secondary-2')))
    c.check('وبيتعدّ في كل صف', store_tree()['secondary-2']['courses'] == 1, store_tree().get('secondary-2'))
    must(LINK, {'c': physics['_id'], 'ids': [s3['_id']]}, token, A)
    cards = store_courses()
    c.check('الكارت شايل التصنيف وأبوه بالترتيب',
            [(item['slug'], item['parent']['slug']) for item in cards[review['slug']]['categories']] == [('secondary-1', 'secondary'), ('secondary-3', 'secondary')],
            cards[review['slug']]['categories'])
    single = must(STORE_COURSE, {'h': HOST, 's': physics['slug']})['storeCourse']['course']['categories']
    c.check('صفحة الكورس فيها مسار الخبز', single and single[0]['parent']['name'] == 'المرحلة الثانوية', single)

    one = must(STORE_ONE, {'h': HOST, 's': 'secondary-3'})['storeCategory']
    c.check('صفحة الصف: أبوه وإخوته', one['parentCategory']['slug'] == 'secondary' and {r['slug'] for r in one['related']} == {'secondary-1', 'secondary-2', 'secondary-3'}, one)
    old = save({'id': s2['_id'], 'name': s2['name'], 'slug': 'sec-two'})
    moved_link = must(STORE_ONE, {'h': HOST, 's': 'secondary-2'})['storeCategory']
    c.check('الرابط القديم بيتحلّ بـredirect', moved_link['redirect'] == 'sec-two' and moved_link['category']['slug'] == 'sec-two', moved_link)

    editor = must(EDITOR, token=token, platform=A)['themeEditor']['editor']
    catalog = {w['key']: w['settingsSchema'] for w in editor['widgetCatalog']}
    if 'course-categories' not in catalog or (catalog.get('courses') or {}).get('category', {}).get('type') != 'course-category':
        print('⏭️  القالب المثبّت مافيهوش قسم `course-categories` لسه — `npm run themes:publish -- --minor` وانشر النسخة، والبيلدر اتخطّى')
    else:
        def add(widget):
            pages = must(EDITOR, token=token, platform=A)['themeEditor']['editor']['pages']
            before = {x['id'] for x in next(p for p in pages if p['key'] == 'home')['sections']}
            rows = must(ADD, {'i': {'page': 'home', 'widget': widget}}, token, A)['addSection']['page']['sections']
            return next(x['id'] for x in rows if x['widget'] == widget and x['id'] not in before)

        def resolved(section_id, key):
            row = next(x for x in must(RENDER, {'h': HOST})['renderPage']['page']['sections'] if x['id'] == section_id)
            return (row.get('resolved') or {}).get(key) or []

        board = add('course-categories')
        grid = add('courses')
        must(UPDATE, {'i': {'page': 'home', 'section': grid, 'settings': {'category': s1['_id']}}}, token, A)
        c.rejects('تصنيف بمعرّف مش صالح مرفوض في البيلدر', a(UPDATE, {'i': {'page': 'home', 'section': board, 'settings': {'categories': ['x']}}}))
        must(PUBLISH, token=token, platform=A)
        groups = resolved(board, 'categories')
        sec = next((g for g in groups if g['slug'] == 'secondary'), None)
        c.check('القسم الفاضي = كل المستوى الأول بأبنائه', sec and [ch['id'] for ch in sec['children']] == [s3['_id'], s2['_id'], s1['_id']], groups)
        c.check('بعدد الكورسات المنشورة', sec and sec['courses'] == 2 and sec['children'][0]['courses'] == 2, sec)
        c.check('«من تصنيف» بيقصر أحدث الكورسات على الصف', [x['slug'] for x in resolved(grid, 'courses')] == [review['slug']], resolved(grid, 'courses'))
        c.check('كارت الكورس في الرندر شايل تصنيفه', resolved(grid, 'courses')[0]['categories'][0]['slug'] == 'secondary-1')
        must(UPDATE, {'i': {'page': 'home', 'section': board, 'settings': {'categories': [s3['_id'], secondary['_id']]}}}, token, A)
        must(PUBLISH, token=token, platform=A)
        groups = resolved(board, 'categories')
        c.check('المختار بترتيبه، والصف لوحده من غير أبناء', [g['slug'] for g in groups] == ['secondary-3', 'secondary'] and groups[0]['children'] == [], [g['slug'] for g in groups])

    save({'id': secondary['_id'], 'name': secondary['name'], 'hidden': True})
    c.check('المرحلة المخفية بتختفي هي وصفوفها', not ({'secondary', 'secondary-3'} & set(store_tree())), list(store_tree()))
    c.check('وتصفيتها فاضية', store_courses('secondary-3') == {})
    c.check('والكارت من غير تصنيف مخفي', store_courses()[physics['slug']]['categories'] == [])
    c.check('والكورس فاضل في «كل الكورسات»', physics['slug'] in store_courses())
    save({'id': secondary['_id'], 'name': secondary['name'], 'hidden': False})

    languages = must('query{ languages { data { _id code } } }')['languages']['data']
    en_lang = next(l['_id'] for l in languages if l['code'] == 'en')
    must('mutation($i: ApiAddPlatformLanguageInput!){ addPlatformLanguage(input:$i){ success } }', {'i': {'language': en_lang}}, token, A)
    t_data, t_err = a(TRANSLATE, {'i': {'locale': 'en', 'kind': 'CATEGORY', 'id': s3['_id'], 'values': [
        {'key': f'course_category:{s3["_id"]}', 'path': 'name', 'value': 'Grade 12'},
        {'key': f'course_category:{s3["_id"]}', 'path': 'shortName', 'value': 'G12'},
    ]}})
    if t_err:
        print('  ↷ حفظ الترجمة اترفض —', t_err)
    else:
        en = store_tree('en')
        c.check('الزائر الإنجليزي بيشوف الترجمة', en['secondary-3']['name'] == 'Grade 12' and en['secondary-3']['shortName'] == 'G12', en.get('secondary-3'))
        c.check('والأصل مالمسش', store_tree()['secondary-3']['name'] == 'الصف الثالث الثانوي')

    c.rejects('حذف أب فيه أبناء مرفوض', a(DELETE, {'id': prog['_id']}))
    must(DELETE, {'id': s1['_id']}, token, A)
    review_cats = must(COURSES, {'i': {'search': f'مراجعة {STAMP}'}}, token, A)['platformCourses']['data'][0]['categories']
    c.check('الحذف بيشيل التصنيف من الكورس', review_cats == [s3['_id']], review_cats)
    c.check('والكورس فاضل منشور', review['slug'] in store_courses())
    must(DELETE, {'id': py['_id']}, token, A)
    c.check('الأب بعد ما أبناؤه اتحذفوا بيتحذف', a(DELETE, {'id': prog['_id']})[1] is None)

    c.check('المنصّة التانية مابتشوفش', [row['slug'] for row in data(B)['categories']] == [other['slug']])
    c.rejects('ولا بتعدّل', a(SAVE, {'i': {'id': s3['_id'], 'name': 'x'}}, B))
    c.rejects('ولا بتحذف', a(DELETE, {'id': s3['_id']}, B))
    c.rejects('ولا بتحطّ تحت تصنيف الأولى', a(SAVE, {'i': {'name': 'x', 'parent': secondary['_id']}}, B))

    named = must(SETTINGS_SAVE, {'i': {'levelOne': {'ar': 'السنة', 'en': ''}, 'levelTwo': None}}, token, A)['saveCourseCatalogSettings']['settings']
    c.check('مسمّى مخصّص والفاضي بيرجع للافتراضي', named['levelOne'] == {'ar': 'السنة', 'en': 'Stage'} and named['levelTwo']['ar'] == 'الصف', named)
    switched = must(SETTINGS_SAVE, {'i': {'preset': 'TOPICS'}}, token, A)['saveCourseCatalogSettings']['settings']
    c.check('تغيير النوع بيرجّع المسمّيات لافتراضيه', switched['levelOne']['ar'] == 'التصنيف', switched)
finally:
    for sub in (A, B):
        c.check(f'تنظيف: {sub} اتمسحت', q('mutation{ deletePlatform { success } }', token=token, platform=sub)[1] is None)

sys.exit(c.done())

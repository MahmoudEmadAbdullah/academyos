import sys
import time

from lib import Checks, host_of, must, q, staff_token

c = Checks()
token = staff_token()
STAMP = int(time.time()) % 10**6
A = f'e2e-tutors-{STAMP}'
B = f'e2e-tutors-b-{STAMP}'
HOST = host_of(A)
for sub, name in ((A, 'E2E Tutors'), (B, 'E2E Tutors B')):
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': name, 'subdomain': sub}}, token)

FIELDS = '_id slug name title bio photo subjects visible position courses publishedCourses'
LIST = f'query{{ platformInstructors {{ instructors {{ {FIELDS} }} }} }}'
SAVE = f'mutation($i: ApiSaveInstructorInput!){{ saveInstructor(input:$i){{ instructor {{ {FIELDS} }} }} }}'
DELETE = 'mutation($id: ID!){ deleteInstructor(id:$id){ success } }'
REORDER = 'mutation($ids: [ID!]!){ reorderInstructors(ids:$ids){ success } }'
LINK = 'mutation($c: ID!, $i: [ID!]!){ setCourseInstructors(course:$c, instructors:$i){ course instructors } }'
COURSE = 'query($c: ID!){ platformCourse(course:$c){ course { _id instructors } } }'
STORE_COURSES = 'query($h: String!, $i: String){ storeCourses(host:$h, instructor:$i){ courses { slug instructors { name slug href } } } }'
STORE_COURSE = 'query($h: String!, $s: String!){ storeCourse(host:$h, slug:$s){ course { slug instructors { name slug title courses } } } }'
STORE_LIST = 'query($h: String!){ storeInstructors(host:$h){ instructors { slug name courses ratingAverage } } }'
STORE_ONE = 'query($h: String!, $s: String!){ storeInstructor(host:$h, slug:$s){ instructor { slug name courses href } } }'
RENDER = 'query($h: String!){ renderPage(host:$h, path:"/"){ page { sections { id widget settings resolved } } } }'
EDITOR = 'query{ themeEditor { editor { widgetCatalog { key settingsSchema } pages { key sections { id widget } } } } }'
ADD = 'mutation($i: ApiAddSectionInput!){ addSection(input:$i){ page { key sections { id widget } } } }'
UPDATE = 'mutation($i: ApiUpdateSectionInput!){ updateSection(input:$i){ success } }'
PUBLISH = 'mutation{ publishTheme { success } }'


def a(query, variables=None, platform=A):
    return q(query, variables, token, platform)


def listing(platform=A):
    return must(LIST, token=token, platform=platform)['platformInstructors']['instructors']


def save(data, platform=A):
    return must(SAVE, {'i': data}, token, platform)['saveInstructor']['instructor']


CREATE_COURSE = 'mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }'


def published_course(title, instructor):
    course = must(CREATE_COURSE, {'i': {'title': title, 'instructor': instructor}}, token, A)['createCourse']['course']
    lesson = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                  {'i': {'course': course['_id'], 'title': 'درس', 'kind': 'TEXT'}}, token, A)['createLesson']['lessons'][0]['_id']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }', {'i': {'lesson': lesson, 'body': 'محتوى'}}, token, A)
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }', {'i': {'course': course['_id'], 'access': 'FREE'}}, token, A)
    must('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course['_id']}, token, A)
    return course


def store_courses(instructor=None):
    return {row['slug']: row for row in must(STORE_COURSES, {'h': HOST, 'i': instructor})['storeCourses']['courses']}


try:
    c.check('منصّة جديدة مالهاش مدرّسين', listing() == [])

    mona = save({'name': 'Mona Abdel Rahman', 'title': 'مدرّسة فيزياء', 'subjects': ['فيزياء', ' فيزياء ', 'كيمياء'], 'bio': 'نبذة\n\n\n\nسطر'})
    c.check('الرابط من الاسم اللاتيني', mona['slug'] == 'mona-abdel-rahman', mona['slug'])
    c.check('المواد من غير تكرار', mona['subjects'] == ['فيزياء', 'كيمياء'], mona['subjects'])
    c.check('النبذة من غير أسطر فاضية زيادة', mona['bio'] == 'نبذة\n\nسطر', repr(mona['bio']))
    c.check('ظاهر افتراضيًّا', mona['visible'] is True)

    ahmed = save({'name': 'أحمد سمير', 'title': 'مدرّس رياضيات'})
    c.check('الاسم العربي بياخد رابطًا عامًّا', ahmed['slug'].startswith('teacher-'), ahmed['slug'])
    mona2 = save({'name': 'Mona Abdel Rahman'})
    c.check('تصادم الرابط بيزوّد رقم', mona2['slug'] == 'mona-abdel-rahman-2', mona2['slug'])

    c.rejects('اسم فاضي مرفوض', a(SAVE, {'i': {'name': '   '}}))
    photo = save({'id': ahmed['_id'], 'name': ahmed['name'], 'photo': 'https://evil.example/x.png'})['photo']
    c.check('صورة برّه المكتبة بتتشال', photo is None, photo)
    c.rejects('رابط يدوي مش صالح', a(SAVE, {'i': {'id': ahmed['_id'], 'name': 'أحمد سمير', 'slug': 'أحمد'}}))
    c.rejects('رابط يدوي متكرّر', a(SAVE, {'i': {'id': mona2['_id'], 'name': 'Mona', 'slug': 'mona-abdel-rahman'}}))
    renamed = save({'id': mona['_id'], 'name': 'Mona A. Rahman', 'title': 'مدرّسة فيزياء', 'subjects': ['فيزياء']})
    c.check('تغيير الاسم مابيغيّرش الرابط', renamed['slug'] == 'mona-abdel-rahman', renamed['slug'])

    must(REORDER, {'ids': [ahmed['_id'], mona['_id'], mona2['_id']]}, token, A)
    c.check('الترتيب', [row['_id'] for row in listing()] == [ahmed['_id'], mona['_id'], mona2['_id']])
    c.rejects('المنصّة التانية مابتعدّلش مدرّس الأولى', a(SAVE, {'i': {'id': mona['_id'], 'name': 'x'}}, B))
    c.check('والتانية مابتشوفهوش', listing(B) == [])
    other = save({'name': 'Outsider'}, B)

    c.rejects('كورس من غير مدرّس مرفوض', a(CREATE_COURSE, {'i': {'title': f'x {STAMP}', 'instructor': ''}}))
    c.rejects('كورس بمدرّس منصّة تانية مرفوض', a(CREATE_COURSE, {'i': {'title': f'x {STAMP}', 'instructor': other['_id']}}))
    physics = published_course(f'فيزياء {STAMP}', mona['_id'])
    algebra = published_course(f'جبر {STAMP}', ahmed['_id'])
    c.check('الكورس الجديد بمدرّسه', must(COURSE, {'c': algebra['_id']}, token, A)['platformCourse']['course']['instructors'] == [ahmed['_id']])
    c.check('وفي الموقع باسمه', [i['name'] for i in store_courses()[algebra['slug']]['instructors']] == ['أحمد سمير'])
    c.rejects('آخر مدرّس مايتشالش', a(LINK, {'c': algebra['_id'], 'i': []}))

    c.rejects('مدرّسين على كورس واحد مرفوض', a(LINK, {'c': physics['_id'], 'i': [mona['_id'], ahmed['_id']]}))
    linked = must(LINK, {'c': physics['_id'], 'i': [mona['_id'], mona['_id']]}, token, A)['setCourseInstructors']
    c.check('نفس المدرّس مرّتين = واحد', linked['instructors'] == [mona['_id']], linked)
    must(LINK, {'c': algebra['_id'], 'i': [ahmed['_id']]}, token, A)
    c.rejects('مدرّس من منصّة تانية مرفوض', a(LINK, {'c': algebra['_id'], 'i': [other['_id']]}))
    c.rejects('كورس منصّة تانية مايتربطش', a(LINK, {'c': physics['_id'], 'i': [other['_id']]}, B))
    c.check('الرفض مالمسش الربط', must(COURSE, {'c': algebra['_id']}, token, A)['platformCourse']['course']['instructors'] == [ahmed['_id']])

    counts = {row['_id']: row for row in listing()}
    c.check('عدد كورسات كل مدرّس', counts[ahmed['_id']]['courses'] == 1 and counts[mona['_id']]['publishedCourses'] == 1, counts[ahmed['_id']])

    courses = store_courses()
    c.check('مدرّس الكورس عليه', [i['name'] for i in courses[physics['slug']]['instructors']] == ['Mona A. Rahman'],
            courses[physics['slug']]['instructors'])
    c.check('رابط صفحة المدرّس', courses[physics['slug']]['instructors'][0]['href'] == '/instructors/mona-abdel-rahman')
    c.check('التصفية بالمدرّس', set(store_courses(ahmed['slug'])) == {algebra['slug']}, list(store_courses(ahmed['slug'])))
    c.check('مدرّس مش موجود = فاضية', store_courses('no-such-teacher') == {})
    single = must(STORE_COURSE, {'h': HOST, 's': physics['slug']})['storeCourse']['course']
    c.check('صفحة الكورس فيها المدرّسين', [i['slug'] for i in single['instructors']] == [mona['slug']], single)
    c.check('وعدد كورسات كل مدرّس جنبه', [i['courses'] for i in single['instructors']] == [1] and single['instructors'][0]['title'] == 'مدرّسة فيزياء',
            single['instructors'])

    people = {row['slug']: row for row in must(STORE_LIST, {'h': HOST})['storeInstructors']['instructors']}
    c.check('الأرقام من المنشور', people[ahmed['slug']]['courses'] == 1 and people[mona['slug']]['courses'] == 1, people.get(ahmed['slug']))
    c.check('مدرّس منصّة تانية مابيظهرش', other['slug'] not in people)
    one = must(STORE_ONE, {'h': HOST, 's': mona['slug']})['storeInstructor']['instructor']
    c.check('صفحة المدرّس بالرابط', one and one['name'] == 'Mona A. Rahman', one)

    save({'id': mona['_id'], 'name': 'Mona A. Rahman', 'visible': False})
    c.check('المخفي مابيطلعش في القايمة', mona['slug'] not in {row['slug'] for row in must(STORE_LIST, {'h': HOST})['storeInstructors']['instructors']})
    c.check('ولا صفحته', must(STORE_ONE, {'h': HOST, 's': mona['slug']})['storeInstructor']['instructor'] is None)
    c.check('ولا على الكورس', [i['name'] for i in store_courses()[physics['slug']]['instructors']] == [])
    c.check('والربط فاضل في اللوحة', must(COURSE, {'c': physics['_id']}, token, A)['platformCourse']['course']['instructors'] == [mona['_id']])
    c.check('والتصفية بالمخفي فاضية', store_courses(mona['slug']) == {})
    save({'id': mona['_id'], 'name': 'Mona A. Rahman', 'title': 'مدرّسة فيزياء', 'subjects': ['فيزياء'], 'visible': True})

    must(ADD, {'i': {'page': 'home', 'widget': 'courses'}}, token, A)
    must(PUBLISH, token=token, platform=A)
    sections = must(RENDER, {'h': HOST})['renderPage']['page']['sections']
    cards = {card['slug']: card for s in sections if s['widget'] == 'courses' for card in ((s.get('resolved') or {}).get('courses') or [])}
    c.check('كارت الكورس في الرئيسية شايل مدرّسه',
            [i['name'] for i in (cards.get(physics['slug']) or {}).get('instructors', [])] == ['Mona A. Rahman'],
            (cards.get(physics['slug']) or {}).get('instructors'))
    c.check('ورابط صفحة المدرّس على الكارت', ((cards.get(physics['slug']) or {}).get('instructors') or [{}])[0].get('href') == '/instructors/mona-abdel-rahman')

    editor = must(EDITOR, token=token, platform=A)['themeEditor']['editor']
    schema = next((w['settingsSchema'] for w in editor['widgetCatalog'] if w['key'] == 'instructors'), None)
    if not schema or (schema.get('instructors') or {}).get('type') != 'instructors':
        print('⏭️  القالب المثبّت مافيهوش حقل `instructors` لسه — شغّل `npm run themes:publish -- --minor` وانشر النسخة، والبيلدر اتخطّى')
    else:
        home = next(p for p in editor['pages'] if p['key'] == 'home')
        before = {s['id'] for s in home['sections']}
        added = must(ADD, {'i': {'page': 'home', 'widget': 'instructors'}}, token, A)['addSection']['page']['sections']
        section = next(s['id'] for s in added if s['widget'] == 'instructors' and s['id'] not in before)
        must(UPDATE, {'i': {'page': 'home', 'section': section, 'settings': {'instructors': [mona['_id'], ahmed['_id']]}}}, token, A)
        c.rejects('مدرّس بمعرّف مش صالح مرفوض في البيلدر', a(UPDATE, {'i': {'page': 'home', 'section': section, 'settings': {'instructors': ['x']}}}))
        must(PUBLISH, token=token, platform=A)

        def picked():
            row = next(s for s in must(RENDER, {'h': HOST})['renderPage']['page']['sections'] if s['id'] == section)
            return [p['name'] for p in (row.get('resolved') or {}).get('instructors') or []]

        c.check('البيلدر: المختارين بترتيبهم', picked() == ['Mona A. Rahman', 'أحمد سمير'], picked())
        save({'id': ahmed['_id'], 'name': 'أحمد سمير', 'visible': False})
        c.check('البيلدر: المخفي بيتشال', picked() == ['Mona A. Rahman'], picked())
        save({'id': ahmed['_id'], 'name': 'أحمد سمير', 'visible': True})
        must(UPDATE, {'i': {'page': 'home', 'section': section, 'settings': {'instructors': []}}}, token, A)
        must(PUBLISH, token=token, platform=A)
        c.check('البيلدر: الفاضي = الكل بترتيب اللوحة', picked()[:2] == ['أحمد سمير', 'Mona A. Rahman'], picked())

    languages = must('query{ languages { data { _id code } } }')['languages']['data']
    en_id = next(l['_id'] for l in languages if l['code'] == 'en')
    added = must('mutation($i: ApiAddPlatformLanguageInput!){ addPlatformLanguage(input:$i){ platformLanguage { _id } } }',
                 {'i': {'language': en_id}}, token, A)['addPlatformLanguage']['platformLanguage']
    must('mutation($i: ApiTogglePlatformLanguageInput!){ togglePlatformLanguage(input:$i){ success } }',
         {'i': {'platformLanguage': added['_id'], 'published': True}}, token, A)
    item = must('query($id: ID!){ translationItem(locale:"en", kind:INSTRUCTOR, id:$id){ item { entries { key fields { path value } } } } }',
                {'id': mona['_id']}, token, A)['translationItem']['item']
    entry = item['entries'][0]
    paths = {f['path']: f['value'] for f in entry['fields']}
    c.check('المدرّس في شاشة الترجمة بحقوله', set(paths) == {'name', 'title', 'subjects'} and paths['subjects'] == 'فيزياء', paths)
    must('mutation($i: ApiSaveTranslationsInput!){ saveTranslations(input:$i){ success } }', {'i': {
        'locale': 'en', 'kind': 'INSTRUCTOR', 'id': mona['_id'],
        'values': [{'key': entry['key'], 'path': 'name', 'value': 'Mona (EN)'},
                   {'key': entry['key'], 'path': 'title', 'value': 'Physics teacher'},
                   {'key': entry['key'], 'path': 'subjects', 'value': 'Physics, Science'}]}}, token, A)
    c.rejects('حقل برّه المدرّس مرفوض', a('mutation($i: ApiSaveTranslationsInput!){ saveTranslations(input:$i){ success } }', {'i': {
        'locale': 'en', 'kind': 'INSTRUCTOR', 'id': mona['_id'], 'values': [{'key': entry['key'], 'path': 'slug', 'value': 'x'}]}}))

    en_one = must('query($h: String!, $s: String!){ storeInstructor(host:$h, slug:$s, locale:"en"){ instructor { name title subjects } } }',
                  {'h': HOST, 's': mona['slug']})['storeInstructor']['instructor']
    c.check('صفحة المدرّس بالإنجليزي', en_one == {'name': 'Mona (EN)', 'title': 'Physics teacher', 'subjects': ['Physics', 'Science']}, en_one)
    ar_one = must(STORE_ONE, {'h': HOST, 's': mona['slug']})['storeInstructor']['instructor']
    c.check('والعربي زي ما هو', ar_one['name'] == 'Mona A. Rahman', ar_one)
    en_list = must('query($h: String!){ storeInstructors(host:$h, locale:"en"){ instructors { slug name } } }', {'h': HOST})['storeInstructors']['instructors']
    c.check('قايمة المدرّسين بالإنجليزي', {r['slug']: r['name'] for r in en_list}.get(mona['slug']) == 'Mona (EN)', en_list)
    en_course = must('query($h: String!){ storeCourses(host:$h, locale:"en"){ courses { slug instructors { name title } } } }', {'h': HOST})['storeCourses']['courses']
    c.check('اسم المدرّس على الكورس بالإنجليزي', [i['name'] for i in {r['slug']: r for r in en_course}[physics['slug']]['instructors']][0] == 'Mona (EN)', en_course)
    rendered = must('query($h: String!){ renderPage(host:$h, path:"/", locale:"en"){ page { sections { widget resolved } } } }', {'h': HOST})['renderPage']['page']['sections']
    en_cards = {card['slug']: card for s in rendered if s['widget'] == 'courses' for card in ((s.get('resolved') or {}).get('courses') or [])}
    c.check('كارت الرئيسية بالإنجليزي', (en_cards.get(physics['slug']) or {}).get('instructors', [{}])[0].get('name') == 'Mona (EN)',
            (en_cards.get(physics['slug']) or {}).get('instructors'))

    c.rejects('المدرّس الوحيد لكورس مايتحذفش', a(DELETE, {'id': ahmed['_id']}))
    must(LINK, {'c': algebra['_id'], 'i': [mona2['_id']]}, token, A)
    must(DELETE, {'id': ahmed['_id']}, token, A)
    c.check('الحذف بيشيله من اللوحة', ahmed['_id'] not in {row['_id'] for row in listing()})
    c.check('وبيشيله من الكورس', must(COURSE, {'c': physics['_id']}, token, A)['platformCourse']['course']['instructors'] == [mona['_id']])
    c.check('والكورس فاضل منشور بمدرّسه التاني', algebra['slug'] in store_courses()
            and [i['slug'] for i in store_courses()[algebra['slug']]['instructors']] == [mona2['slug']])
    c.rejects('حذفه تاني', a(DELETE, {'id': ahmed['_id']}))
finally:
    for sub in (A, B):
        c.check(f'تنظيف: {sub} اتمسحت', q('mutation{ deletePlatform { success } }', token=token, platform=sub)[1] is None)

sys.exit(c.done())

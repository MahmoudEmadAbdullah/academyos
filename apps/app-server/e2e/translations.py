import json
import os
import sys
import time

import urllib.error

from lib import API as API_URL, Checks, e2e_platform, host_of, must, q, staff_token

token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)
c = Checks()
cleanup = {'course': None, 'language': None, 'published_before': None, 'saved': []}


def a(query, variables=None):
    return q(query, variables, token, A)


LANGS = 'query{ platformLanguages { data { _id locale isDefault published } } }'
OVERVIEW = """query($l: String!){ translationOverview(locale:$l){ from to totals { total done }
  items { kind id title total done missing } } }"""
ITEM = """query($l: String!, $k: ApiTranslationKind!, $id: ID!){ translationItem(locale:$l, kind:$k, id:$id){
  item { total done entries { key type label fields { path value translation state } } } } }"""
SAVE = """mutation($i: ApiSaveTranslationsInput!){ saveTranslations(input:$i){
  item { done entries { key fields { path translation state } } } } }"""
RENDER = """query($h: String!, $p: String!, $l: String){ renderPage(host:$h, path:$p, locale:$l){
  platform { locale defaultLocale locales direction } page { title sections { id settings blocks { id settings } } }
  groups { sections { resolved } } } }"""
STORE_COURSE = """query($h: String!, $s: String!, $l: String){ storeCourse(host:$h, slug:$s, locale:$l){
  course { title description } lessons { _id title } } }"""


def save(kind, item_id, values):
    cleanup['saved'].append((kind, item_id, [{'key': v['key'], 'path': v['path'], 'value': ''} for v in values]))
    return a(SAVE, {'i': {'locale': 'en', 'kind': kind, 'id': item_id, 'values': values}})


try:
    rows = must(LANGS, token=token, platform=A)['platformLanguages']['data']
    en = next((r for r in rows if r['locale'] == 'en'), None)
    if not en:
        languages = must('query{ languages { data { _id code } } }')['languages']['data']
        en_lang = next(l['_id'] for l in languages if l['code'] == 'en')
        en = must('mutation($i: ApiAddPlatformLanguageInput!){ addPlatformLanguage(input:$i){ platformLanguage { _id locale published } } }',
                  {'i': {'language': en_lang}}, token, A)['addPlatformLanguage']['platformLanguage']
        cleanup['language'] = en['_id']
        c.check('الإنجليزية بتتضاف مخفية', en['published'] is False, en)
    cleanup['published_before'] = en['published']
    if en['published']:
        must('mutation($i: ApiTogglePlatformLanguageInput!){ togglePlatformLanguage(input:$i){ success } }',
             {'i': {'platformLanguage': en['_id'], 'published': False}}, token, A)

    fr = must('query{ languages { data { _id code } } }')['languages']['data']
    other = next((l for l in fr if l['code'] not in ('ar', 'en')), None)
    if other:
        c.rejects('لغة تالتة مرفوضة', a('mutation($i: ApiAddPlatformLanguageInput!){ addPlatformLanguage(input:$i){ success } }',
                                       {'i': {'language': other['_id']}}))
    c.rejects('الترجمة للغة الأصلية مرفوضة', a(OVERVIEW, {'l': 'ar'}))
    c.rejects('لغة مش مدعومة مرفوضة', a(OVERVIEW, {'l': 'fr'}))

    stamp = str(int(time.time()))
    title = f'كورس الترجمة {stamp}'
    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': title, 'description': 'وصف عربي للكورس'}}, token, A)['createCourse']['course']
    cleanup['course'] = course['_id']
    out = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id title } } }',
               {'i': {'course': course['_id'], 'title': 'الدرس الأول', 'kind': 'TEXT'}}, token, A)['createLesson']
    lesson = next(l['_id'] for l in out['lessons'] if l['title'] == 'الدرس الأول')
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': lesson, 'body': 'نصّ الدرس بالعربية'}}, token, A)
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course['_id'], 'access': 'FREE'}}, token, A)
    must('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course['_id']}, token, A)

    overview, err = a(OVERVIEW, {'l': 'en'})
    c.check('النظرة العامّة بتشتغل', not err, err)
    items = overview['translationOverview']['items'] if overview else []
    mine = next((i for i in items if i['kind'] == 'COURSE' and i['id'] == course['_id']), None)
    c.check('الكورس الجديد ظاهر بحقوله ناقصة', mine and mine['total'] == 4 and mine['missing'] == 4, mine)

    item = must(ITEM, {'l': 'en', 'k': 'COURSE', 'id': course['_id']}, token, A)['translationItem']['item']
    course_key, lesson_key = f'course:{course["_id"]}', f'lesson:{lesson}'
    c.check('حقول الكورس والدرس من القاعدة',
            {e['key'] for e in item['entries']} == {course_key, lesson_key}, item['entries'])

    data, err = save('COURSE', course['_id'], [
        {'key': course_key, 'path': 'title', 'value': f'Translation course {stamp}'},
        {'key': course_key, 'path': 'description', 'value': 'English description'},
        {'key': lesson_key, 'path': 'title', 'value': 'First lesson'},
        {'key': lesson_key, 'path': 'body', 'value': 'Lesson text in English'},
    ])
    c.check('الحفظ بيرجّع العنصر كامل الترجمة', not err and data['saveTranslations']['item']['done'] == 4, err or data)

    c.rejects('مفتاح عنصر تاني مرفوض', a(SAVE, {'i': {'locale': 'en', 'kind': 'COURSE', 'id': course['_id'],
                                                   'values': [{'key': 'course:000000000000000000000000', 'path': 'title', 'value': 'x'}]}}))
    c.rejects('حقل مش نصّي مرفوض', a(SAVE, {'i': {'locale': 'en', 'kind': 'COURSE', 'id': course['_id'],
                                               'values': [{'key': course_key, 'path': 'cover', 'value': 'x'}]}}))
    c.rejects('كورس منصّة تانية = مش موجود', a(ITEM, {'l': 'en', 'k': 'COURSE', 'id': '000000000000000000000000'}))

    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course['_id'], 'title': title + ' (معدّل)'}}, token, A)
    item = must(ITEM, {'l': 'en', 'k': 'COURSE', 'id': course['_id']}, token, A)['translationItem']['item']
    states = {f['path']: f['state'] for e in item['entries'] if e['key'] == course_key for f in e['fields']}
    c.check('الأصل اتعدّل = الترجمة قديمة', states.get('title') == 'OUTDATED' and states.get('description') == 'DONE', states)

    store = must(STORE_COURSE, {'h': HOST, 's': course['slug'], 'l': 'en'})['storeCourse']
    c.check('storeCourse بالإنجليزية', store['course']['title'] == f'Translation course {stamp}'
            and store['lessons'][0]['title'] == 'First lesson', store)
    store = must(STORE_COURSE, {'h': HOST, 's': course['slug'], 'l': None})['storeCourse']
    c.check('storeCourse من غير لغة = الأصل', store['course']['title'].startswith('كورس الترجمة'), store['course'])

    page = must(RENDER, {'h': HOST, 'p': '/', 'l': 'en'})['renderPage']
    c.check('لغة مخفية = الصفحة بالأصلية', page['platform']['locale'] == 'ar' and page['platform']['locales'] == ['ar'],
            page['platform'])

    must('mutation($i: ApiTogglePlatformLanguageInput!){ togglePlatformLanguage(input:$i){ success } }',
         {'i': {'platformLanguage': en['_id'], 'published': True}}, token, A)
    page = must(RENDER, {'h': HOST, 'p': '/', 'l': 'en'})['renderPage']
    c.check('بعد النشر: الصفحة إنجليزي ومن الشمال',
            page['platform']['locale'] == 'en' and page['platform']['direction'] == 'ltr'
            and page['platform']['locales'] == ['ar', 'en'], page['platform'])
    ar_page = must(RENDER, {'h': HOST, 'p': '/', 'l': None})['renderPage']
    c.check('من غير لغة = الأصلية', ar_page['platform']['locale'] == 'ar', ar_page['platform'])
    blob = json.dumps(page, ensure_ascii=False)
    c.check('قاموس القالب شغّال على القوايم', '"Courses"' in blob or '"Home"' in blob, blob[:300])

    pages = [i for i in must(OVERVIEW, {'l': 'en'}, token, A)['translationOverview']['items'] if i['kind'] == 'PAGE']
    home = next((p for p in pages if p['id'] == 'home'), pages[0] if pages else None)
    if home:
        item = must(ITEM, {'l': 'en', 'k': 'PAGE', 'id': home['id']}, token, A)['translationItem']['item']
        section = next((e for e in item['entries'] if e['type'] == 'section'), None)
        field = section and section['fields'][0]
        if field:
            data, err = save('PAGE', home['id'], [{'key': section['key'], 'path': field['path'], 'value': f'Teacher text {stamp}'}])
            c.check('حفظ ترجمة قسم', not err, err)
            rendered = must(RENDER, {'h': HOST, 'p': '/' if home['id'] == 'home' else '/', 'l': 'en'})['renderPage']
            c.check('ترجمة القسم ظاهرة في العرض', f'Teacher text {stamp}' in json.dumps(rendered, ensure_ascii=False))
            ar_rendered = must(RENDER, {'h': HOST, 'p': '/', 'l': 'ar'})['renderPage']
            c.check('العربية مابتتأثّرش', f'Teacher text {stamp}' not in json.dumps(ar_rendered, ensure_ascii=False))

    import urllib.request
    def localized(locale):
        body = json.dumps({'query': '{ storeCourse(host:"%s", slug:"no-such-course-%s"){ course { title } } }' % (HOST, stamp)}).encode()
        req = urllib.request.Request(API_URL, body, {'content-type': 'application/json', 'x-locale': locale})
        try:
            data = json.loads(urllib.request.urlopen(req).read())
        except urllib.error.HTTPError as e:
            data = json.loads(e.read())
        return data['errors'][0]
    en_error, ar_error = localized('en'), localized('ar')
    c.check('الخطأ بالإنجليزي مع x-locale: en', en_error['message'] == 'The course does not exist', en_error)
    c.check('والعربي زي ما هو، ونفس الكود', ar_error['message'] == 'الكورس غير موجود'
            and en_error['extensions']['code'] == ar_error['extensions']['code'], ar_error)

    if os.environ.get('AI'):
        data, err = a('mutation($id: ID!){ draftTranslations(locale:"en", kind:COURSE, id:$id){ item { draft done } } }',
                      {'id': course['_id']})
        c.check('المسوّدة الآلية للناقص والقديم', not err and data['draftTranslations']['item']['draft'] >= 1, err or data)
finally:
    for kind, item_id, values in cleanup['saved']:
        q(SAVE, {'i': {'locale': 'en', 'kind': kind, 'id': item_id, 'values': values}}, token, A)
    if cleanup['course']:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': cleanup['course']}, token, A)
    if cleanup['language']:
        q('mutation($id: ID!){ removePlatformLanguage(id:$id){ success } }', {'id': cleanup['language']}, token, A)
    elif cleanup['published_before'] is not None:
        rows = must(LANGS, token=token, platform=A)['platformLanguages']['data']
        en_row = next((r for r in rows if r['locale'] == 'en'), None)
        if en_row:
            q('mutation($i: ApiTogglePlatformLanguageInput!){ togglePlatformLanguage(input:$i){ success } }',
              {'i': {'platformLanguage': en_row['_id'], 'published': cleanup['published_before']}}, token, A)

sys.exit(c.done())

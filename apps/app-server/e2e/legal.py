import sys
import time

from lib import Checks, host_of, must, q, staff_token

c = Checks()
token = staff_token()
STAMP = int(time.time()) % 10**6
A = f'e2e-legal-{STAMP}'
HOST = host_of(A)
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Legal', 'subdomain': A}}, token)

FIELDS = 'key published title headline lead sections { id title body } contentUpdatedAt'
PAGES = f'query{{ platformLegalPages {{ locale pages {{ key href page {{ {FIELDS} }} }} }} }}'
TEMPLATE = 'query($k: String!){ platformLegalTemplate(key:$k){ title headline lead sections { title body } } }'
SAVE = f'mutation($i: ApiSavePlatformLegalPageInput!){{ savePlatformLegalPage(input:$i){{ page {{ {FIELDS} }} }} }}'
PUBLISH = f'mutation($k: String!, $p: Boolean!){{ setPlatformLegalPagePublished(key:$k, published:$p){{ page {{ {FIELDS} }} }} }}'
STORE = 'query($h: String!, $k: String!, $l: String){ storeLegalPage(host:$h, key:$k, locale:$l){ page { key title headline sections { id title body } updatedAt } } }'
RENDER = 'query($h: String!){ renderPage(host:$h, path:"/"){ platform { legalPages { key title href } } } }'
ITEM = """query($k: ApiTranslationKind!, $id: ID!){ translationItem(locale:"en", kind:$k, id:$id){
  item { entries { key fields { path value } } } } }"""
SAVE_TR = 'mutation($i: ApiSaveTranslationsInput!){ saveTranslations(input:$i){ success } }'


def a(query, variables=None):
    return q(query, variables, token, A)


def pages():
    return {row['key']: row for row in must(PAGES, token=token, platform=A)['platformLegalPages']['pages']}


def store(key, locale=None):
    return must(STORE, {'h': HOST, 'k': key, 'l': locale})['storeLegalPage']['page']


def footer():
    return must(RENDER, {'h': HOST})['renderPage']['platform']['legalPages']


def as_input(page):
    return {'key': page['key'], 'title': page['title'], 'headline': page['headline'], 'lead': page['lead'],
            'sections': [{'id': s['id'], 'title': s['title'], 'body': s['body']} for s in page['sections']]}


try:
    listing = must(PAGES, token=token, platform=A)['platformLegalPages']
    c.check('الصفحتين بالترتيب ومساراتهم', [r['key'] for r in listing['pages']] == ['privacy', 'terms']
            and [r['href'] for r in listing['pages']] == ['/privacy', '/terms'], listing['pages'])
    locale = listing['locale']

    template = must(TEMPLATE, {'k': 'privacy'}, token, A)['platformLegalTemplate']
    c.check('النموذج فيه أقسام', len(template['sections']) >= 5, template)
    c.check('النموذج بلغة المنصّة', (template['title'] == 'سياسة الخصوصية') == (locale == 'ar'), template['title'])
    c.check('النموذج مابيتحفظش', pages()['privacy']['page'] is None)
    c.check('اسم المنصّة في النموذج', 'E2E Legal' in template['headline'], template['headline'])
    c.rejects('مفتاح مش معروف', a(TEMPLATE, {'k': 'cookies'}))

    good = {'key': 'privacy', 'title': template['title'], 'headline': f"{template['headline']} {STAMP}", 'lead': template['lead'],
            'sections': [{'title': s['title'], 'body': s['body']} for s in template['sections']]}
    c.rejects('من غير عنوان', a(SAVE, {'i': {**good, 'headline': '  '}}))
    c.rejects('من غير أقسام', a(SAVE, {'i': {**good, 'sections': []}}))
    c.rejects('قسم من غير نصّ', a(SAVE, {'i': {**good, 'sections': [{'title': 'x', 'body': ''}]}}))
    c.rejects('مفتاح مش معروف في الحفظ', a(SAVE, {'i': {**good, 'key': 'cookies'}}))
    c.rejects('نشر صفحة مش معروفة', a(PUBLISH, {'k': 'cookies', 'p': True}))

    c.rejects('النشر قبل الحفظ', a(PUBLISH, {'k': 'privacy', 'p': True}))
    saved = must(SAVE, {'i': good}, token, A)['savePlatformLegalPage']['page']
    c.check('الحفظ مابيغيّرش النشر', saved['published'] is False, saved)
    c.check('كل قسم بـid ثابت', all(s['id'].startswith('sec_') for s in saved['sections']), saved['sections'][:1])
    c.check('المقفولة مش للزائر', store('privacy') is None)
    c.check('ولا في الفوتر', all(link['key'] != 'privacy' for link in footer()), footer())

    must(PUBLISH, {'k': 'privacy', 'p': True}, token, A)
    shown = store('privacy')
    c.check('المنشورة للزائر بنصّها', shown and shown['headline'] == good['headline'] and len(shown['sections']) == len(good['sections']), shown)
    links = footer()
    c.check('رابطها في الفوتر', {'key': 'privacy', 'title': good['title'], 'href': '/privacy'} in links, links)

    time.sleep(1)
    again = must(SAVE, {'i': as_input(saved)}, token, A)['savePlatformLegalPage']['page']
    c.check('حفظ من غير تعديل مايحرّكش «آخر تحديث»', again['contentUpdatedAt'] == saved['contentUpdatedAt'], (again['contentUpdatedAt'], saved['contentUpdatedAt']))
    moved = as_input(saved)
    moved['sections'] = moved['sections'][::-1]
    moved['sections'][0]['body'] += f'\n\n- بند جديد {STAMP}'
    changed = must(SAVE, {'i': moved}, token, A)['savePlatformLegalPage']['page']
    c.check('النقل بيحفظ id القسم', [s['id'] for s in changed['sections']] == [s['id'] for s in moved['sections']])
    c.check('التعديل بيحرّك «آخر تحديث»', changed['contentUpdatedAt'] != saved['contentUpdatedAt'])
    c.check('والنشر فاضل زي ما هو', changed['published'] is True)

    if locale == 'ar':
        languages = must('query{ languages { data { _id code } } }')['languages']['data']
        en_id = next(l['_id'] for l in languages if l['code'] == 'en')
        must('mutation($i: ApiAddPlatformLanguageInput!){ addPlatformLanguage(input:$i){ success } }', {'i': {'language': en_id}}, token, A)

        item = must(ITEM, {'k': 'LEGAL', 'id': 'privacy'}, token, A)['translationItem']['item']
        entry = item['entries'][0]
        first = changed['sections'][0]
        paths = {f['path'] for f in entry['fields']}
        c.check('العنصر في شاشة الترجمة بمسارات الأقسام', {'title', 'headline', f"sections.{first['id']}.body"} <= paths, sorted(paths)[:6])

        values = [{'key': entry['key'], 'path': 'title', 'value': 'Privacy Policy'},
                  {'key': entry['key'], 'path': f"sections.{first['id']}.body", 'value': f'English body {STAMP}'}]
        must(SAVE_TR, {'i': {'locale': 'en', 'kind': 'LEGAL', 'id': 'privacy', 'values': values}}, token, A)
        english = store('privacy', 'en')
        c.check('الزائر الإنجليزي بياخد الترجمة', english['title'] == 'Privacy Policy' and english['sections'][0]['body'] == f'English body {STAMP}', english['sections'][0])
        c.check('والحقل اللي مالوش ترجمة بالأصل', english['headline'] == good['headline'], english['headline'])
        c.check('والعربي زي ما هو', store('privacy')['title'] == good['title'])

    must(PUBLISH, {'k': 'privacy', 'p': False}, token, A)
    c.check('القفل بيخفيها من الزائر', store('privacy') is None)
    c.check('ومن الفوتر', all(link['key'] != 'privacy' for link in footer()))
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=token, platform=A)[1] is None)

sys.exit(c.done())

import sys
import time

from lib import Checks, e2e_platform, host_of, must, q, staff_token

c = Checks()
token = staff_token()
A = e2e_platform(token)
B = 'e2e-courses-b'
HOST = host_of(A)
created = {'menus': [], 'courses': [], 'offers': [], 'sections': []}


def a(query, variables=None, platform=A):
    return q(query, variables, token, platform)


EDITOR = 'query{ themeEditor { editor { groupsOrder widgetCatalog { key zones blockSchemas settingsSchema maxInstances } pages { key kind state allowAdd sections { id widget settings } } } } }'
RENDER = """query($h: String!, $p: String!){ renderPage(host:$h, path:$p){
  groupsOrder
  groups { key sections { id widget settings resolved } }
  page { sections { id widget settings resolved } } } }"""
ADD = 'mutation($i: ApiAddSectionInput!){ addSection(input:$i){ page { key sections { id widget } } } }'
UPDATE = 'mutation($i: ApiUpdateSectionInput!){ updateSection(input:$i){ success } }'
REMOVE = 'mutation($i: ApiRemoveSectionInput!){ removeSection(input:$i){ success } }'
PUBLISH = 'mutation{ publishTheme { success publishedPages } }'
SAVE_MENU = 'mutation($i: ApiSaveMenuInput!){ saveMenu(input:$i){ menu { _id handle items { id title type value children { id } } } } }'


def editor():
    return must(EDITOR, token=token, platform=A)['themeEditor']['editor']


def page(key):
    return next(p for p in editor()['pages'] if p['key'] == key)


def render(path='/'):
    return must(RENDER, {'h': HOST, 'p': path})['renderPage']


header_backup = None
header_before = None
try:
    ed = editor()
    header_before = [s['widget'] for p in ed['pages'] if p['key'] == 'header-group' for s in p['sections']]
    c.check('groupsOrder = هيدر ← الصفحة ← فوتر', ed['groupsOrder'] == ['header-group', 'main', 'footer-group'], ed['groupsOrder'])
    kinds = {p['key']: p['kind'] for p in ed['pages']}
    c.check('الهيدر والفوتر صفحات group', kinds.get('header-group') == 'group' and kinds.get('footer-group') == 'group', kinds)
    zones = {w['key']: w['zones'] for w in ed['widgetCatalog']}
    c.check('الهيدر الرئيسي منطقته header بس', zones.get('site-header') == ['header'], zones.get('site-header'))
    c.check('الواجهة منطقتها main', zones.get('hero') == ['main'], zones.get('hero'))

    c.rejects('فوتر مايتحطّش في الرئيسية', a(ADD, {'i': {'page': 'home', 'widget': 'site-footer'}}))
    c.rejects('واجهة الترحيب مايتحطّش في الهيدر', a(ADD, {'i': {'page': 'header-group', 'widget': 'hero'}}))
    c.rejects('هيدر رئيسي تاني مرفوض (مرّة واحدة)', a(ADD, {'i': {'page': 'header-group', 'widget': 'site-header'}}))
    data, err = a(ADD, {'i': {'page': 'header-group', 'widget': 'announcement-bar', 'position': 0}})
    c.check('شريط الإعلانات بيتحطّ في الهيدر', not err, err)
    if data:
        bar = next(s for s in data['addSection']['page']['sections'] if s['widget'] == 'announcement-bar')
        created['sections'].append(('header-group', bar['id']))

    rendered = render('/')
    keys = [g['key'] for g in rendered['groups']]
    c.check('الرندر بيرجّع المجموعتين', keys == ['header-group', 'footer-group'], keys)
    c.rejects('الهيدر مالوش مسار (/@header)', q(RENDER, {'h': HOST, 'p': '@header'}))

    menus = must('query{ platformMenus { menus { _id handle } } }', token=token, platform=A)['platformMenus']['menus']
    handles = {m['handle'] for m in menus}
    c.check('القوائم الافتراضية اتعملت', {'main-menu', 'footer-menu', 'account-menu'} <= handles, handles)

    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': f'Builder E2E {int(time.time())}'}}, token, A)['createCourse']['course']
    created['courses'].append(course['_id'])
    out = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
               {'i': {'course': course['_id'], 'title': 'درس', 'kind': 'TEXT'}}, token, A)['createLesson']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': out['lessons'][0]['_id'], 'body': 'محتوى'}}, token, A)
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course['_id'], 'access': 'PAID'}}, token, A)
    must('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course['_id']}, token, A)

    handle = f'e2e-{int(time.time()) % 100000}'
    items = [
        {'title': 'الرئيسية', 'type': 'HOME'},
        {'title': 'كورسنا', 'type': 'COURSE', 'value': course['_id']},
        {'title': 'عن المنصة', 'type': 'PAGE', 'value': 'about', 'children': [{'title': 'خارجي', 'type': 'URL', 'value': 'https://example.com', 'newTab': True}]},
        {'title': 'صفحة مش موجودة', 'type': 'PAGE', 'value': 'nope'},
    ]
    menu = must(SAVE_MENU, {'i': {'title': 'قائمة الاختبار', 'handle': handle, 'items': items}}, token, A)['saveMenu']['menu']
    created['menus'].append(menu['_id'])
    c.check('القائمة اتحفظت بأبنائها', len(menu['items']) == 4 and len(menu['items'][2]['children']) == 1, menu['items'])
    c.check('البنود ليها ids ثابتة', all(i['id'].startswith('mi_') for i in menu['items']), menu['items'])

    c.rejects('رابط javascript: مرفوض',
              a(SAVE_MENU, {'i': {'title': 'x', 'handle': handle + '-x', 'items': [{'title': 'x', 'type': 'URL', 'value': 'javascript:alert(1)'}]}}))
    c.rejects('معرّف مكرّر مرفوض', a(SAVE_MENU, {'i': {'title': 'x', 'handle': handle, 'items': []}}))
    c.rejects('معرّف بحروف عربي مرفوض', a(SAVE_MENU, {'i': {'title': 'x', 'handle': 'قائمة', 'items': []}}))
    c.rejects('كورس منصّة تانية مرفوض',
              a(SAVE_MENU, {'i': {'title': 'x', 'handle': 'steal', 'items': [{'title': 'x', 'type': 'COURSE', 'value': course['_id']}]}}, B))
    c.rejects('منصّة تانية ماتشوفش القائمة', a('query($m: ID!){ platformMenu(menu:$m){ success } }', {'m': menu['_id']}, B))

    header = next(s for s in page('header-group')['sections'] if s['widget'] == 'site-header')
    header_backup = dict(header['settings'])
    must(UPDATE, {'i': {'page': 'header-group', 'section': header['id'], 'settings': {**header['settings'], 'menu': handle}}}, token, A)

    offer = must('mutation($i: ApiSaveOfferInput!){ saveOffer(input:$i){ offer { _id } } }',
                 {'i': {'title': 'شهري', 'scope': 'COURSE', 'course': course['_id'], 'priceMinor': 19900, 'durationDays': 30}}, token, A)['saveOffer']['offer']
    created['offers'].append(offer['_id'])
    data = must(ADD, {'i': {'page': 'home', 'widget': 'courses', 'position': 0}}, token, A)
    courses_section = next(s for s in data['addSection']['page']['sections'] if s['widget'] == 'courses' and s['id'] not in {x['id'] for x in page('home')['sections'][1:]})
    created['sections'].append(('home', courses_section['id']))
    must(UPDATE, {'i': {'page': 'home', 'section': courses_section['id'], 'settings': {'source': 'auto', 'courses': [course['_id']]}}}, token, A)
    c.rejects('id كورس مش صالح مرفوض',
              a(UPDATE, {'i': {'page': 'home', 'section': courses_section['id'], 'settings': {'courses': ['not-an-id']}}}))
    c.rejects('قائمة بمعرّف مش صالح مرفوضة',
              a(UPDATE, {'i': {'page': 'header-group', 'section': header['id'], 'settings': {**header['settings'], 'menu': 'A B'}}}))

    must(PUBLISH, token=token, platform=A)
    rendered = render('/')

    head = next(s for g in rendered['groups'] if g['key'] == 'header-group' for s in g['sections'] if s['widget'] == 'site-header')
    links = (head['resolved'] or {}).get('menu', {}).get('items', [])
    hrefs = [i['href'] for i in links]
    c.check('القائمة اتحلّت في الرندر', hrefs[:3] == ['/', f"/courses/{course['slug']}", '/about'], hrefs)
    c.check('صفحة مش موجودة اتشالت بصمت', len(links) == 3, [i['title'] for i in links])
    c.check('الأبناء بروابطهم و newTab', links[2]['children'][0]['href'] == 'https://example.com' and links[2]['children'][0]['newTab'], links[2])
    c.check('الإعدادات نفسها فيها الـhandle مش القائمة', head['settings']['menu'] == handle, head['settings'])

    foot = next(s for g in rendered['groups'] if g['key'] == 'footer-group' for s in g['sections'])
    foot_page = next(s for s in page('footer-group')['sections'] if s['widget'] == 'site-footer')
    data, err = a(UPDATE, {'i': {'page': 'footer-group', 'section': foot_page['id'], 'settings': {**foot_page['settings'], 'showPayments': False}}})
    c.check('مفتاح طرق الدفع بيتحفظ (true/false مش نص)', not err, err)
    q(UPDATE, {'i': {'page': 'footer-group', 'section': foot_page['id'], 'settings': foot_page['settings']}}, token, A)
    c.check('الفوتر بقائمتيه الافتراضيتين', bool(foot['resolved']['menu1']['items']) and bool(foot['resolved']['menu2']['items']), foot['resolved'].keys())

    sec = next(s for s in rendered['page']['sections'] if s['id'] == courses_section['id'])
    cards = (sec['resolved'] or {}).get('courses', [])
    c.check('حقل الكورسات اتحلّ لكارت', len(cards) == 1 and cards[0]['id'] == course['_id'], cards)
    c.check('الكارت فيه أرخص سعر', cards and cards[0]['price'] and cards[0]['price']['amountMinor'] == 19900, cards and cards[0]['price'])
    c.check('الكارت فيه رابط الكورس', cards and cards[0]['href'] == f"/courses/{course['slug']}", cards)

    must('mutation($c: ID!){ publishCourse(course:$c, publish:false){ success } }', {'c': course['_id']}, token, A)
    rendered = render('/')
    head = next(s for g in rendered['groups'] if g['key'] == 'header-group' for s in g['sections'] if s['widget'] == 'site-header')
    c.check('كورس مسوّدة اتشال من القائمة', all('/courses/' not in i['href'] for i in head['resolved']['menu']['items']), head['resolved']['menu'])
    sec = next(s for s in rendered['page']['sections'] if s['id'] == courses_section['id'])
    c.check('ومن حقل الكورسات', all(card['id'] != course['_id'] for card in sec['resolved']['courses']), sec['resolved'])

    LIST = 'query($i: ApiFindCoursesInput){ platformCourses(input:$i){ data { _id } pagination { totalItems } } }'
    all_ids = [x['_id'] for x in must(LIST, {'i': {'limit': 100}}, token, A)['platformCourses']['data']]
    data = must(LIST, {'i': {'limit': 5, 'search': 'zzz-no-match-zzz', 'selected': [course['_id']]}}, token, A)['platformCourses']
    c.check('المختار أول الصفحة حتى لو البحث مايطابقوش', [x['_id'] for x in data['data']] == [course['_id']], data)
    data = must(LIST, {'i': {'limit': 100, 'selected': [course['_id']]}}, token, A)['platformCourses']['data']
    ids = [x['_id'] for x in data]
    c.check('ومابيتكرّرش في الباقي', ids.count(course['_id']) == 1 and ids[0] == course['_id'], ids[:5])
    c.check('ونفس العدد الكلّي', len(ids) == len(all_ids), (len(ids), len(all_ids)))
    page2 = must(LIST, {'i': {'limit': 1, 'page': 2, 'selected': [course['_id']]}}, token, A)['platformCourses']['data']
    c.check('الصفحة التانية مافيهاش المختار', all(x['_id'] != course['_id'] for x in page2), page2)

finally:
    for page_key, section_id in created['sections']:
        q(REMOVE, {'i': {'page': page_key, 'section': section_id}}, token, A)
    if header_backup is not None:
        header = next((s for s in page('header-group')['sections'] if s['widget'] == 'site-header'), None)
        if header:
            q(UPDATE, {'i': {'page': 'header-group', 'section': header['id'], 'settings': header_backup}}, token, A)
    for offer_id in created['offers']:
        q('mutation($o: ID!){ deleteOffer(offer:$o){ success } }', {'o': offer_id}, token, A)
    for course_id in created['courses']:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)
    for menu_id in created['menus']:
        q('mutation($m: ID!){ deleteMenu(menu:$m){ success } }', {'m': menu_id}, token, A)
    q(PUBLISH, token=token, platform=A)
    left = [s['widget'] for s in page('header-group')['sections']]
    c.check('التنضيف: الهيدر رجع زي ما كان', header_before is None or left == header_before, (left, header_before))

sys.exit(c.done())

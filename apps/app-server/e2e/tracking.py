import json
import secrets
import time
import urllib.request

from lib import API, Checks, e2e_platform, host_of, must, staff_token

ANALYTICS = """query{ platformAnalytics(period: LAST_7_DAYS){ data {
                 totals { counts { type count } }
                 sources { source count }
                 breakdowns { dimension rows { key count } } } } }"""
TRACK = 'mutation($i: ApiTrackEventsInput!){ trackEvents(input:$i){ success message } }'

WATCHED = ['session_started', 'page_viewed', 'course_viewed', 'preview_played', 'order_paid', 'enrollment_granted']


def new_id():
    return secrets.token_urlsafe(16)


def track(host, events, ip, visitor=None, session=None, agent='Mozilla/5.0 (X11; Linux x86_64) e2e', geo=None, **extra):
    body = {'query': TRACK, 'variables': {'i': {
        'host': host, 'visitor': visitor or new_id(), 'session': session or new_id(), 'events': events, **extra}}}
    req = urllib.request.Request(API, json.dumps(body).encode(), {
        'content-type': 'application/json', 'x-forwarded-for': ip, 'user-agent': agent, **(geo or {})})
    return json.loads(urllib.request.urlopen(req).read())


def event(kind, **extra):
    return {'id': new_id(), 'type': kind, 'path': '/', **extra}


def snapshot(token, platform):
    data = must(ANALYTICS, None, token, platform)['platformAnalytics']['data']
    counts = {row['type']: row['count'] for row in data['totals']['counts']}
    sources = {row['source']: row['count'] for row in data['sources']}
    return counts, sources


def delta(token, platform, before):
    counts, sources = snapshot(token, platform)
    return ({key: counts.get(key, 0) - before[0].get(key, 0) for key in WATCHED},
            {key: value - before[1].get(key, 0) for key, value in sources.items() if value - before[1].get(key, 0)})


def settle(token, platform, before, expected, timeout=20):
    deadline = time.time() + timeout
    seen = ({}, {})
    while time.time() < deadline:
        seen = delta(token, platform, before)
        if all(seen[0][key] >= value for key, value in expected.items()):
            break
        time.sleep(0.5)
    return seen


c = Checks()
token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)
B = 'e2e-courses-b'
RUN = secrets.randbelow(200) + 20

before = snapshot(token, A)
before_b = snapshot(token, B)

batch = [event('session_started'), event('page_viewed'),
         event('course_viewed', path='/courses/demo?ref=secret', entity={'kind': 'course', 'id': 'demo'})]
visitor, session = new_id(), new_id()
res = track(HOST, batch, f'10.{RUN}.0.1', visitor, session,
            referrer='https://www.google.com/search?q=private', utm={'source': 'Facebook', 'campaign': 'launch'})
c.check('الرد نجاح', res['data']['trackEvents']['success'] is True, res)

counts, sources = settle(token, A, before, {'session_started': 1, 'page_viewed': 1, 'course_viewed': 1})
c.check('الزيارة اتعدّت مرّة', counts['session_started'] == 1, counts)
c.check('الصفحة اتعدّت مرّة', counts['page_viewed'] == 1, counts)
c.check('مشاهدة الكورس اتعدّت مرّة', counts['course_viewed'] == 1, counts)
c.check('المصدر من الحملة مش الإحالة، ومتنضّف', sources == {'facebook': 1}, sources)

track(HOST, batch, f'10.{RUN}.0.1', visitor, session, utm={'source': 'Facebook'})
time.sleep(3)
counts, sources = delta(token, A, before)
c.check('الدفعة المكرّرة ماتعدّتش', counts['page_viewed'] == 1 and counts['session_started'] == 1, counts)
c.check('ولا مصدرها', sources == {'facebook': 1}, sources)

track(HOST, [event('session_started')], f'10.{RUN}.0.2', referrer='https://www.google.com/search?q=private')
track(HOST, [event('session_started')], f'10.{RUN}.0.2', referrer=f'https://{HOST}/courses')
track(HOST, [event('session_started')], f'10.{RUN}.0.2')
counts, sources = settle(token, A, before, {'session_started': 4})
c.check('إحالة خارجية بدومينها من غير www', sources.get('google.com') == 1, sources)
c.check('إحالة من نفس المنصّة + بلا إحالة = مباشر', sources.get('direct') == 2, sources)

mark = delta(token, A, before)[0]
visitor, session = new_id(), new_id()
cv = lambda slug: event('course_viewed', entity={'kind': 'course', 'id': slug})
track(HOST, [cv('alpha'), event('page_viewed')], f'10.{RUN}.0.8', visitor, session)
track(HOST, [cv('alpha'), event('page_viewed')], f'10.{RUN}.0.8', visitor, session)
track(HOST, [cv('beta')], f'10.{RUN}.0.8', visitor, session)
track(HOST, [cv('alpha')], f'10.{RUN}.0.8', visitor, new_id())
counts = settle(token, A, before, {'course_viewed': mark['course_viewed'] + 3, 'page_viewed': mark['page_viewed'] + 2})[0]
time.sleep(2)
counts = delta(token, A, before)[0]
c.check('نفس الكورس مرتين في الجلسة ← مشاهدة واحدة؛ كورس تاني وجلسة تانية بيتعدّوا',
        counts['course_viewed'] == mark['course_viewed'] + 3, (counts, mark))
c.check('الصفحة نفسها بتتعدّ كل مرّة', counts['page_viewed'] == mark['page_viewed'] + 2, (counts, mark))

play = lambda slug: event('preview_played', entity={'kind': 'course', 'id': slug})
track(HOST, [play('alpha'), play('alpha'), play('beta')], f'10.{RUN}.0.9', visitor, session)
counts = settle(token, A, before, {'preview_played': 2})[0]
time.sleep(2)
counts = delta(token, A, before)[0]
c.check('تشغيل نفس الفيديو التعريفي مرتين ← مرّة؛ كورس تاني بيتعدّ', counts['preview_played'] == 2, counts)

mark = delta(token, A, before)[0]
lesson = {'kind': 'lesson', 'id': 'lessonabc'}
track(HOST, [event('lesson_viewed', entity=lesson), event('lesson_viewed', entity=lesson),
             event('video_milestone', entity=lesson, value=50), event('video_milestone', entity=lesson, value=50),
             event('video_milestone', entity=lesson, value=33), event('video_milestone', value=50),
             event('payment_method_selected', entity={'kind': 'payment_method', 'id': 'wallet'}),
             event('search_performed', term='بايثون'), event('page_viewed')], f'10.{RUN}.0.9', visitor, session)
counts = settle(token, A, before, {'page_viewed': mark['page_viewed'] + 1})[0]
c.check('فتح الدرس والمحطّات والبحث: اتقبلوا ومازوّدوش عدّادًا غير بتاع الصفحة',
        counts['page_viewed'] == mark['page_viewed'] + 1 and counts['course_viewed'] == mark['course_viewed'], (counts, mark))

def breakdown():
    data = must(ANALYTICS, None, token, A)['platformAnalytics']['data']
    return {row['dimension']: {item['key']: item['count'] for item in row['rows']} for row in data['breakdowns']}

IPHONE = ('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 '
          '(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
EDGE = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) '
        'Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0')
CITY = 'Tanta-' + secrets.token_hex(3)
was = breakdown()
track(HOST, [event('session_started')], f'10.{RUN}.0.10', agent=IPHONE, geo={'cf-ipcountry': 'eg', 'cf-ipcity': CITY})
track(HOST, [event('session_started')], f'10.{RUN}.0.10', agent=EDGE, geo={'cf-ipcountry': 'not-a-code'})
now = was
deadline = time.time() + 20
while time.time() < deadline:
    now = breakdown()
    if now.get('city', {}).get(CITY) and now.get('browser', {}).get('Edge', 0) > was.get('browser', {}).get('Edge', 0):
        break
    time.sleep(0.5)
grew = lambda dim, key: now.get(dim, {}).get(key, 0) - was.get(dim, {}).get(key, 0)
c.check('آيفون: موبايل + Safari + iOS', grew('device', 'mobile') == 1 and grew('browser', 'Safari') == 1 and grew('os', 'iOS') == 1, now)
c.check('Edge مش Chrome (نصّه فيه الاتنين)', grew('browser', 'Edge') == 1 and grew('browser', 'Chrome') == 0, now.get('browser'))
c.check('كمبيوتر + Windows', grew('device', 'desktop') == 1 and grew('os', 'Windows') == 1, now)
c.check('الدولة من هيدر الـCDN بحروف كبيرة', grew('country', 'EG') == 1, now.get('country'))
c.check('المدينة اتسجّلت', now.get('city', {}).get(CITY) == 1, now.get('city'))
c.check('كود دولة بايظ مااتسجّلش', not any('NOT' in key.upper() for key in now.get('country', {})), now.get('country'))

mark = delta(token, A, before)[0]
track(HOST, [event('order_paid'), event('enrollment_granted'), event('student_registered'),
             {'id': new_id(), 'type': 'page_viewed'}], f'10.{RUN}.0.3')
counts = settle(token, A, before, {'page_viewed': mark['page_viewed'] + 1})[0]
c.check('المسموح في نفس الدفعة اتعدّ', counts['page_viewed'] == mark['page_viewed'] + 1, counts)
time.sleep(2)
counts = delta(token, A, before)[0]
c.check('دفع مزيّف من المتصفّح مااتعدّش', counts['order_paid'] == 0, counts)
c.check('التحاق مزيّف مااتعدّش', counts['enrollment_granted'] == 0, counts)

mark = delta(token, A, before)[0]
silent = [
    ('معرّف زائر قصير', track(HOST, [event('page_viewed')], f'10.{RUN}.0.4', visitor='short')),
    ('معرّف فيه رموز', track(HOST, [event('page_viewed')], f'10.{RUN}.0.4', visitor='a' * 20 + '$.{}')),
    ('بوت', track(HOST, [event('page_viewed')], f'10.{RUN}.0.4', agent='Googlebot/2.1')),
    ('معرّف حدث بايظ', track(HOST, [{'id': 'x', 'type': 'page_viewed'}], f'10.{RUN}.0.4')),
    ('منصّة مش موجودة', track('no-such-platform-e2e.example.com', [event('page_viewed')], f'10.{RUN}.0.4')),
]
for name, res in silent:
    c.check(f'{name}: نفس الرد', res.get('data', {}).get('trackEvents', {}).get('success') is True and 'errors' not in res, res)
time.sleep(3)
counts = delta(token, A, before)[0]
c.check('ولا واحد منهم اتعدّ', counts['page_viewed'] == mark['page_viewed'], (counts, mark))

mark = delta(token, A, before)[0]
track(HOST, [event('page_viewed') for _ in range(30)], f'10.{RUN}.0.5')
counts = settle(token, A, before, {'page_viewed': mark['page_viewed'] + 20})[0]
time.sleep(2)
counts = delta(token, A, before)[0]
c.check('٣٠ في دفعة ← ٢٠ بس', counts['page_viewed'] == mark['page_viewed'] + 20, (counts, mark))

if int(time.time()) % 60 > 45:
    time.sleep(16)
mark = delta(token, A, before)[0]
for _ in range(8):
    track(HOST, [event('page_viewed') for _ in range(20)], f'10.{RUN}.0.6')
counts = settle(token, A, before, {'page_viewed': mark['page_viewed'] + 120})[0]
time.sleep(3)
counts = delta(token, A, before)[0]
c.check('١٦٠ من IP واحد ← ١٢٠ بس', counts['page_viewed'] == mark['page_viewed'] + 120, (counts, mark))

track(HOST, [event('page_viewed')], f'10.{RUN}.0.7')
counts = settle(token, A, before, {'page_viewed': mark['page_viewed'] + 121})[0]
c.check('IP تاني مش متأثّر بالحدّ', counts['page_viewed'] == mark['page_viewed'] + 121, (counts, mark))

counts_b, sources_b = delta(token, B, before_b)
c.check('منصّة تانية ماشافتش حاجة', not any(counts_b.values()) and not sources_b, (counts_b, sources_b))

raise SystemExit(c.done())

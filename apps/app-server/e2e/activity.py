import json
import secrets
import time
import urllib.request

from lib import API, Checks, e2e_platform, host_of, must, q, staff_token, student_token

EVENTS = """query($i: ApiFindPlatformEventsInput){ platformEvents(input:$i){
              data { _id recordType type actor { kind id name } entity { kind id }
                     occurredAt path source device value term ok repeat }
              pagination { page limit totalItems hasNext } } }"""
TRACK = 'mutation($i: ApiTrackEventsInput!){ trackEvents(input:$i){ success } }'


def new_id():
    return secrets.token_urlsafe(16)


def track(host, events, visitor, session, token=None, **extra):
    headers = {'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 (X11) e2e',
               'x-forwarded-for': f'10.{secrets.randbelow(200) + 20}.9.9'}
    if token:
        headers['authorization'] = f'Bearer {token}'
    body = {'query': TRACK, 'variables': {'i': {'host': host, 'visitor': visitor, 'session': session, 'events': events, **extra}}}
    urllib.request.urlopen(urllib.request.Request(API, json.dumps(body).encode(), headers)).read()


def page(token, platform, **filters):
    return must(EVENTS, {'i': {'limit': 60, **filters}}, token, platform)['platformEvents']


c = Checks()
token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)
B = 'e2e-courses-b'

SLUG = 'activity-' + secrets.token_hex(4)
view = lambda: {'id': new_id(), 'type': 'course_viewed', 'path': f'/courses/{SLUG}?invite=SECRET',
                'entity': {'kind': 'course', 'id': SLUG}}
visitor, session = new_id(), new_id()
track(HOST, [{'id': new_id(), 'type': 'session_started', 'path': '/'}, view()], visitor, session, utm={'source': SLUG})
time.sleep(1)
track(HOST, [view()], visitor, session)

student = student_token(HOST)
lesson = 'lesson' + secrets.token_hex(4)
track(HOST, [{'id': new_id(), 'type': 'lesson_viewed', 'path': f'/courses/{SLUG}/{lesson}', 'entity': {'kind': 'lesson', 'id': lesson}}],
      new_id(), new_id(), token=student)

mine = []
deadline = time.time() + 20
while time.time() < deadline:
    rows = page(token, A, recordType='STOREFRONT')['data']
    mine = [row for row in rows if (row['entity'] or {}).get('id') in (SLUG, lesson) or row['source'] == SLUG]
    if len(mine) >= 4:
        break
    time.sleep(0.5)

views = [row for row in mine if row['type'] == 'course_viewed']
c.check('الفتحتين لنفس الكورس اتسجّلوا', len(views) == 2, mine)
c.check('واحدة بس متعلّمة «تكرار»', sorted(row['repeat'] for row in views) == [False, True], views)
c.check('المسار من غير الاستعلام', all(row['path'] == f'/courses/{SLUG}' for row in views), views)
c.check('الزائر من غير معرّف ولا اسم',
        all(row['actor']['kind'] == 'VISITOR' and row['actor']['id'] is None and row['actor']['name'] is None for row in views), views)
visit = next((row for row in mine if row['type'] == 'session_started'), None)
c.check('الزيارة بمصدرها وجهازها', visit and visit['source'] == SLUG and visit['device'] == 'desktop', visit)

opened = next((row for row in mine if row['type'] == 'lesson_viewed'), None)
c.check('فتح الدرس منسوب للطالب', opened and opened['actor']['kind'] == 'STUDENT' and opened['actor']['id'], opened)
c.check('والطالب ظاهر باسمه', opened and opened['actor']['name'], opened)

everything = page(token, A)
times = [row['occurredAt'] for row in everything['data']]
c.check('الأحدث أولًا', times == sorted(times, reverse=True), times[:4])
for kind in ('BUSINESS', 'STOREFRONT', 'OPERATION'):
    rows = page(token, A, recordType=kind)['data']
    c.check(f'فلتر {kind} بيرجّع نوعه بس', all(row['recordType'] == kind for row in rows), {row['recordType'] for row in rows})

small = must(EVENTS, {'i': {'limit': 2}}, token, A)['platformEvents']
c.check('الترقيم: صفحة من ٢ وفيه بعدها', len(small['data']) == 2 and small['pagination']['hasNext'], small['pagination'])
second = must(EVENTS, {'i': {'limit': 2, 'page': 2}}, token, A)['platformEvents']
c.check('الصفحة التانية غير الأولى', not ({row['_id'] for row in small['data']} & {row['_id'] for row in second['data']}))

by_actor = page(token, A, actor=opened['actor']['id'])['data'] if opened else []
c.check('فلتر بطالب بعينه', by_actor and all(row['actor'] and row['actor']['id'] == opened['actor']['id'] for row in by_actor),
        by_actor[:2])

other = page(token, B)['data']
c.check('منصّة تانية ماشافتش حركة الأولى', not ({row['_id'] for row in mine} & {row['_id'] for row in other}))
c.check('ولا طالبها', not any((row['actor'] or {}).get('id') == (opened or {}).get('actor', {}).get('id') for row in other))
c.rejects('الطالب مايقراش السجل', q(EVENTS, {'i': {}}, student, A))
c.rejects('من غير توكن مرفوض', q(EVENTS, {'i': {}}, None, A))
c.rejects('من غير منصّة مرفوض', q(EVENTS, {'i': {}}, token))
huge, err = q(EVENTS, {'i': {'limit': 5000}}, token, A)
c.check('حدّ الصفحة له سقف (١٠٠)', err is not None or len(huge['platformEvents']['data']) <= 100,
        err or len(huge['platformEvents']['data']))

raise SystemExit(c.done())

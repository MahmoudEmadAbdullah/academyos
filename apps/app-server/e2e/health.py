import json
import urllib.error
import urllib.request

from lib import API, Checks, e2e_platform, host_of, must, q, staff_token, student_token

ADMIN_API = API.rsplit('/graphql', 1)[0] + '/admin/graphql'

HEALTH = """query{ platformHealth { data { stage since evaluatedAt metrics {
              coursesPublished studentsTotal enrollmentsTotal enrollments30 enrollmentsPrev30 enrollments90
              lessonsCompleted30 activeLearners30 visits30 ageDays revenue30Minor } } } }"""
STAGES = {'SETUP', 'STALLED', 'READY', 'FIRST_STUDENTS', 'ACTIVE', 'STABLE', 'DECLINING', 'DORMANT'}


def expected(m, activity30_known=None):
    if m['enrollmentsTotal'] == 0:
        if m['coursesPublished'] > 0:
            return {'READY'}
        return {'SETUP'} if m['ageDays'] < 14 else {'STALLED'}
    out = set()
    if m['enrollments30'] + m['lessonsCompleted30'] == 0:
        out.add('DORMANT')
    if m['enrollmentsPrev30'] >= 10 and m['enrollments30'] < m['enrollmentsPrev30'] * 0.5:
        out.add('DECLINING')
    elif m['enrollments30'] < 10:
        out.add('FIRST_STUDENTS')
    else:
        out.add('STABLE' if m['enrollments90'] >= 40 else 'ACTIVE')
    return out


def admin(query, token=None):
    headers = {'content-type': 'application/json'}
    if token:
        headers['authorization'] = f'Bearer {token}'
    req = urllib.request.Request(ADMIN_API, json.dumps({'query': query}).encode(), headers)
    try:
        body = json.loads(urllib.request.urlopen(req).read())
    except urllib.error.HTTPError as e:
        body = json.loads(e.read())
    errors = body.get('errors')
    return body.get('data'), (errors[0]['message'] if errors else None)


c = Checks()
token = staff_token()
A = e2e_platform(token)
B = 'e2e-courses-b'

health = must(HEALTH, None, token, A)['platformHealth']['data']
c.check('المرحلة راجعة', health and health['stage'] in STAGES, health)
m = health['metrics']
c.check('الأرقام راجعة ومش سالبة', m and all(v >= 0 for k, v in m.items() if k != 'revenue30Minor'), m)
c.check('المرحلة مطابقة للقواعد على أرقامها', health['stage'] in expected(m), (health['stage'], expected(m), m))
c.check('`since` مش بعد آخر تقييم', health['since'] <= health['evaluatedAt'], health)
c.check('النوافذ متّسقة: ٣٠ ⊆ ٩٠ ⊆ الكل',
        m['enrollments30'] <= m['enrollments90'] <= m['enrollmentsTotal'], m)
if m['enrollmentsTotal'] > 0:
    c.check('منصّة ليها طلاب مش «بتتجهّز»', health['stage'] not in ('SETUP', 'STALLED', 'READY'), health['stage'])

other = must(HEALTH, None, token, B)['platformHealth']['data']
c.check('المنصّة التانية ليها تقييمها هي', other['stage'] in expected(other['metrics']), other)
c.check('أرقامها مش أرقام الأولى', other['metrics']['enrollmentsTotal'] != m['enrollmentsTotal'] or m['enrollmentsTotal'] == 0,
        other['metrics'])

c.rejects('الطالب مايقراش المرحلة', q(HEALTH, None, student_token(host_of(A)), A))
c.rejects('من غير توكن مرفوض', q(HEALTH, None, None, A))
c.rejects('من غير منصّة مرفوض', q(HEALTH, None, token))

LIST = 'query{ platformsHealth { data { stage platform { subdomain } } } }'
c.rejects('قايمة كل المنصّات: موظّف منصّة مرفوض', admin(LIST, token))
c.rejects('قايمة كل المنصّات: من غير توكن مرفوض', admin(LIST))
c.rejects('إعادة التقييم: موظّف منصّة مرفوض',
          admin('mutation{ recomputePlatformHealth(platform: "6abd6ae118f86d8e73063096"){ evaluated } }', token))
data, err = q(LIST, None, token, A)
c.check('القايمة مش موجودة في بوابة المنصّات أصلًا', err is not None and 'platformsHealth' in err, (data, err))

raise SystemExit(c.done())

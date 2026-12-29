import sys
import time

from lib import Checks, e2e_platform, host_of, must, q, staff_token, student_id, student_token

c = Checks()
token = staff_token()
A = e2e_platform(token)
B = 'e2e-courses-b'
HOST = host_of(A)
LOCAL = f'0109{int(time.time()) % 10**7:07d}'
TAIL = LOCAL[1:]

TRACE = """query($i: ApiTraceLeakInput!){ traceLeak(input:$i){ message digits truncated
             suspects { platformAccount name email phone status match watchedLesson
                        devices { name ip lastUsedAt active } views { title } } } }"""


def trace(digits, platform=A, lesson=None):
    return q(TRACE, {'i': {'digits': digits, **({'lesson': lesson} if lesson else {})}}, token, platform)


student = student_token(HOST, phone=LOCAL, email='e2e-leak@example.com')
sid = student_id(HOST, student)

data, err = trace(LOCAL)
row = next((x for x in (data or {}).get('traceLeak', {}).get('suspects', []) if x['platformAccount'] == sid), None)
c.check('الرقم المحلي زي ما المدرّس يكتبه ← الطالب، مطابقة كاملة', bool(row) and row['match'] == 'exact', err or data)
c.check('الاسم والبريد والرقم الدولي راجعين', bool(row) and row['email'] == 'e2e-leak@example.com' and row['phone'].endswith(TAIL), row)
c.check('جلسته ظاهرة في الأجهزة ومفتوحة', bool(row) and len(row['devices']) >= 1 and row['devices'][0]['active'], row and row['devices'])
c.check('من غير درس محدّد: مفيش حكم «شاف / ماشافش»', bool(row) and row['watchedLesson'] is None, row)

data, err = trace(f'+20 {TAIL[:3]} {TAIL[3:6]} {TAIL[6:]}')
c.check('بالصيغة الدولية وبمسافات', not err and any(x['platformAccount'] == sid and x['match'] == 'exact' for x in data['traceLeak']['suspects']), err)

data, err = trace(TAIL[-6:])
c.check('آخر ستّ أرقام (لقطة مقصوصة) ← مطابقة كاملة', not err and any(x['platformAccount'] == sid and x['match'] == 'exact' for x in data['traceLeak']['suspects']), err)

data, err = trace(TAIL[2:8])
c.check('جزء من النص ← مطابقة جزئية', not err and any(x['platformAccount'] == sid and x['match'] == 'partial' for x in data['traceLeak']['suspects']), err or data)

wrong = TAIL[:5] + str((int(TAIL[5]) + 1) % 10) + TAIL[6:]
data, err = trace(wrong)
c.check('رقم واحد اتقرا غلط ← مطابقة تقريبية', not err and any(x['platformAccount'] == sid and x['match'] == 'fuzzy' for x in data['traceLeak']['suspects']), err or data)

two = wrong[:2] + str((int(wrong[2]) + 1) % 10) + wrong[3:]
data, err = trace(two)
c.check('رقمان غلط ← مش هو', not err and all(x['platformAccount'] != sid for x in data['traceLeak']['suspects']), err or data)

c.rejects('أقل من أربع أرقام مرفوض', trace('015'))
c.rejects('حروف من غير أرقام مرفوضة', trace('abcdef'))

data, err = trace(LOCAL, lesson='0' * 24)
row = next((x for x in (data or {}).get('traceLeak', {}).get('suspects', []) if x['platformAccount'] == sid), None)
c.check('درس محدّد ماشافهوش ← «لم يشاهده»', bool(row) and row['watchedLesson'] is False, err or row)

data, err = trace(LOCAL, platform=B)
c.check('منصّة تانية ماتلاقيش طالب المنصّة دي', not err and all(x['platformAccount'] != sid for x in data['traceLeak']['suspects']), err or data)
c.rejects('طالب مايقدرش يستعمل الكاشف', q(TRACE, {'i': {'digits': LOCAL}}, student, A))
c.rejects('ومن غير جلسة مرفوض', q(TRACE, {'i': {'digits': LOCAL}}, None, A))

sys.exit(c.done())

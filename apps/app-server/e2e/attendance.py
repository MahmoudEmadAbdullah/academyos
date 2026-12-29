import datetime
import json
import os
import sys
import time

from lib import Checks, must, q, staff_token, student_token

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.teachers-seed.json')
if not os.path.exists(STATE):
    sys.exit('شغّل teachers_seed.py setup الأول')
seed = json.load(open(STATE, encoding='utf-8'))

c = Checks()
owner = staff_token()
A = seed['platform']
HOST = seed['host']
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)

now = datetime.datetime.now(datetime.timezone.utc)
iso = lambda dt: dt.isoformat().replace('+00:00', 'Z')
TAG = f'حضور e2e {int(time.time())}'
created = []

SAVE = 'mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }'
LIST = 'query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }'
CODE = 'query($s: ID!){ attendanceCode(session:$s){ url svg expiresAt refreshSec } }'
SHEET = """query($s: ID!){ sessionAttendance(session:$s){ opened closed counts { present late absent excused unmarked }
  rows { student name status state expected edited source } } }"""
PREVIEW = 'query($h: String!, $c: String!){ attendancePreview(host:$h, code:$c){ attendance { title status already rejection } } }'
CHECKIN = 'mutation($h: String!, $c: String!){ checkInAttendance(host:$h, code:$c){ success attendance { status lateMinutes already rejection } } }'
ONLINE = 'mutation($h: String!, $s: ID!){ checkInOnlineSession(host:$h, session:$s){ success attendance { status already rejection } } }'
SET = 'mutation($s: ID!, $st: [ID!]!, $v: ApiAttendanceStatus!, $r: String!){ setAttendance(session:$s, students:$st, status:$v, reason:$r){ count } }'


def session(suffix, starts, minutes=60, mode='IN_PERSON', group='phy3-a'):
    title = f'{TAG} {suffix}'
    fields = {'title': title, 'course': seed['courses']['phy3']['_id'], 'group': seed['groups'][group],
              'startsAt': iso(starts), 'durationMin': minutes, 'mode': mode, 'remind': False}
    fields['url' if mode == 'ONLINE' else 'place'] = 'https://meet.example.com/e2e' if mode == 'ONLINE' else 'قاعة الاختبار'
    am(SAVE, {'i': fields})
    rows = am(LIST, {'f': iso(starts - datetime.timedelta(hours=1)), 't': iso(starts + datetime.timedelta(hours=1))})['classSessions']['sessions']
    sid = next(row['_id'] for row in rows if row['title'] == title)
    created.append(sid)
    return sid


def code_of(url):
    return url.rsplit('/attend/', 1)[1]


student = lambda key: student_token(HOST, phone=None, email=seed['students'][key]['email'])
account = lambda key: seed['students'][key]['account']

try:
    live = session('حضوري', now + datetime.timedelta(minutes=5))
    later = session('بعدين', now + datetime.timedelta(hours=3))
    online = session('أونلاين', now + datetime.timedelta(minutes=5), mode='ONLINE')

    issued = am(CODE, {'s': live})['attendanceCode']
    c.check('الكود: رابط /attend وصورة SVG من السيرفر', '/attend/' in issued['url'] and issued['svg'].lstrip().startswith('<svg')
            and issued['refreshSec'] == 20, issued['url'])
    _, err = a(CODE, {'s': later})
    c.check('الكود قبل فتح التسجيل مايتطلعش', err and 'ربع ساعة' in err, err)
    code = code_of(issued['url'])

    s1, s2, s3 = student('s1'), student('s2'), student('s3')
    preview = must(PREVIEW, {'h': HOST, 'c': code}, s1)['attendancePreview']['attendance']
    sheet = am(SHEET, {'s': live})['sessionAttendance']
    mine = next((row for row in sheet['rows'] if row['student'] == account('s1')), None)
    c.check('المعاينة بتقول «حاضر» ومابتكتبش', preview['status'] == 'PRESENT' and not preview['rejection'] and mine and mine['status'] is None
            and mine['state'] in ('pending', 'not_started'), (preview, mine))
    names = {row['student'] for row in sheet['rows']}
    c.check('الكشف = أعضاء المجموعة لحظة الحصّة (من غير الموقوف ولا مجموعة تانية)', {account('s1'), account('s2')} <= names
            and account('s3') not in names and account('s5') not in names, [row['name'] for row in sheet['rows']])

    first = must(CHECKIN, {'h': HOST, 'c': code}, s1)['checkInAttendance']
    second = must(CHECKIN, {'h': HOST, 'c': code}, s1)['checkInAttendance']
    c.check('التسجيل: حاضر', first['success'] and first['attendance']['status'] == 'PRESENT' and not first['attendance']['already'], first)
    c.check('المسح التاني بيرجّع الأول', second['attendance']['already'] and second['attendance']['status'] == 'PRESENT', second)
    other = must(CHECKIN, {'h': HOST, 'c': code}, s3)['checkInAttendance']['attendance']
    c.check('كود حصّة مش ليك (مجموعة تانية) مرفوض', other['rejection'] == 'NOT_YOURS' and other['status'] is None, other)
    forged = code[:-2] + ('aa' if not code.endswith('aa') else 'bb')
    c.check('كود متلاعب فيه مرفوض', must(CHECKIN, {'h': HOST, 'c': forged}, s2)['checkInAttendance']['attendance']['rejection'] == 'INVALID')
    c.check('كلام عشوائي مرفوض', must(CHECKIN, {'h': HOST, 'c': 'hello'}, s2)['checkInAttendance']['attendance']['rejection'] == 'INVALID')

    o = must(ONLINE, {'h': HOST, 's': online}, s2)['checkInOnlineSession']['attendance']
    c.check('الأونلاين: زرار الحضور بيسجّل', o['status'] == 'PRESENT' and not o['rejection'], o)
    c.check('الحضوري مالوش زرار أونلاين', must(ONLINE, {'h': HOST, 's': live}, s2)['checkInOnlineSession']['attendance']['rejection'] == 'NOT_ONLINE')
    c.check('حصّة أونلاين مش ليك مرفوضة', must(ONLINE, {'h': HOST, 's': online}, s3)['checkInOnlineSession']['attendance']['rejection'] == 'NOT_YOURS')
    mine = must('query($h: String!, $f: DateTime!, $t: DateTime!){ mySchedule(host:$h, from:$f, to:$t){ items { id attendance } } }',
                {'h': HOST, 'f': iso(now - datetime.timedelta(hours=1)), 't': iso(now + datetime.timedelta(hours=1))}, s2)['mySchedule']['items']
    c.check('«جدولي» بيرجّع حالة الحضور', any(row['id'] == online and row['attendance'] == 'present' for row in mine), mine)

    c.rejects('التعديل من غير سبب مرفوض', a(SET, {'s': live, 'st': [account('s5')], 'v': 'EXCUSED', 'r': '  '}))
    c.rejects('طالب برّه الكشف مرفوض', a(SET, {'s': live, 'st': [account('s3')], 'v': 'PRESENT', 'r': 'خطأ'}))
    c.rejects('الموقوف مش في الكشف', a(SET, {'s': live, 'st': [account('s5')], 'v': 'PRESENT', 'r': 'خطأ'}))
    am(SET, {'s': live, 'st': [account('s2')], 'v': 'EXCUSED', 'r': 'مريض — اتصل وليّ الأمر'})
    am(SET, {'s': live, 'st': [account('s1')], 'v': 'LATE', 'r': 'دخل بعد الشرح'})
    sheet = am(SHEET, {'s': live})['sessionAttendance']
    rows = {row['student']: row for row in sheet['rows']}
    c.check('التعديل اليدوي بيتسجّل (بعذر · من حاضر لمتأخّر)', rows[account('s2')]['status'] == 'EXCUSED' and rows[account('s2')]['edited']
            and rows[account('s1')]['status'] == 'LATE' and rows[account('s1')]['source'] == 'QR', rows)
    c.check('العدّادات', sheet['counts']['late'] == 1 and sheet['counts']['excused'] == 1 and sheet['opened'] and not sheet['closed'], sheet['counts'])
    overview = am('query($f: DateTime!, $t: DateTime!){ attendanceOverview(from:$f, to:$t){ rows { session { _id } present late excused } } }',
                  {'f': iso(now - datetime.timedelta(days=1)), 't': iso(now + datetime.timedelta(days=1))})['attendanceOverview']['rows']
    row = next((row for row in overview if row['session']['_id'] == live), None)
    c.check('«الحضور والغياب» فيه الحصّة بعدّاداتها', row and row['late'] == 1 and row['excused'] == 1, row)
    c.check('حصّة ماتاخدش فيها حضور مش في الملخّص', not any(row['session']['_id'] == later for row in overview))

    if os.environ.get('CLOSE') == '1':
        short = session('قصيرة', now - datetime.timedelta(minutes=9), minutes=15)
        sc = code_of(am(CODE, {'s': short})['attendanceCode']['url'])
        must(CHECKIN, {'h': HOST, 'c': sc}, s1)
        ends = now + datetime.timedelta(minutes=6)
        print(f'… مستنّي الحصّة تخلص ({ends:%H:%M} UTC) والمهمّة تقفلها')
        deadline = time.time() + 11 * 60
        sheet = None
        while time.time() < deadline:
            sheet = am(SHEET, {'s': short})['sessionAttendance']
            if sheet['closed']:
                break
            time.sleep(20)
        rows = {row['student']: row for row in (sheet or {}).get('rows', [])}
        c.check('القفل: الغياب للي ماسجّلش بس', sheet and sheet['closed'] and rows[account('s1')]['status'] == 'PRESENT'
                and rows[account('s2')]['status'] == 'ABSENT' and rows[account('s2')]['source'] == 'AUTO', sheet and sheet['counts'])
        late_try = must(CHECKIN, {'h': HOST, 'c': sc}, s2)['checkInAttendance']['attendance']
        c.check('بعد النهاية التسجيل مقفول', late_try['rejection'] in ('CLOSED', 'EXPIRED') or late_try['status'] == 'ABSENT', late_try)
    else:
        print('— القفل التلقائي اتخطّى (CLOSE=1 لتشغيله)')
finally:
    for sid in created:
        a('mutation($id: ID!){ deleteClassSession(id:$id){ count } }', {'id': sid})

sys.exit(c.done())

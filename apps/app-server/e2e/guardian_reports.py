import datetime
import json
import os
import secrets
import sys
import time

from lib import Checks, CONTEXT, must, otp_code, q, staff_token, student_token

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.teachers-seed.json')
if not os.path.exists(STATE):
    sys.exit('شغّل teachers_seed.py setup الأول')
seed = json.load(open(STATE, encoding='utf-8'))

c = Checks()
owner = staff_token()
A = seed['platform']
HOST = seed['host']
RUN = secrets.token_hex(3)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)
now = datetime.datetime.now(datetime.timezone.utc)
iso = lambda dt: dt.isoformat().replace('+00:00', 'Z')
TAG = f'تقرير e2e {RUN}'
S1 = seed['students']['s1']['account']
created = {'sessions': [], 'link': None, 'settings': None}

SETTINGS = 'query{ guardianSettings{ data { dailyReport dailyReportTime } } }'
SAVE_SETTINGS = 'mutation($i: ApiSaveGuardianSettingsInput!){ saveGuardianSettings(input:$i){ data { dailyReport dailyReportTime } } }'
PREVIEW = 'query($s: ID!){ guardianReportPreview(student:$s){ empty report { attendance { title status } } } }'
LOG = 'query{ guardianReportsLog{ total rows { _id day email emailStatus openedAt } } }'
REPORTS = 'query($h: String!){ guardianReports(host:$h){ emailMuted reports { _id day children opened } } }'
REPORT = 'query($h: String!, $r: ID!){ guardianReport(host:$h, report:$r){ report { day children { name attendance { title status } } } } }'
SAVE = 'mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }'
LIST = 'query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }'
SET = 'mutation($s: ID!, $st: [ID!]!, $v: ApiAttendanceStatus!, $r: String!){ setAttendance(session:$s, students:$st, status:$v, reason:$r){ count } }'


def session(suffix, starts, minutes):
    title = f'{TAG} {suffix}'
    am(SAVE, {'i': {'title': title, 'course': seed['courses']['phy3']['_id'], 'group': seed['groups']['phy3-a'], 'startsAt': iso(starts),
                    'durationMin': minutes, 'mode': 'IN_PERSON', 'place': 'قاعة الاختبار', 'remind': False}})
    rows = am(LIST, {'f': iso(starts - datetime.timedelta(hours=1)), 't': iso(starts + datetime.timedelta(hours=1))})['classSessions']['sessions']
    sid = next(row['_id'] for row in rows if row['title'] == title)
    created['sessions'].append(sid)
    return title, sid


def guardian(email):
    otp = must('mutation($i: ApiStartStudentAuthInput!){ startGuardianAuth(input:$i){ otpId } }', {'i': {'host': HOST, 'email': email}})['startGuardianAuth']['otpId']
    return must('mutation($i: ApiCompleteStudentAuthInput!){ completeGuardianAuth(input:$i){ tokens { accessToken } } }',
                {'i': {'host': HOST, 'otpId': otp, 'code': otp_code(otp), 'context': CONTEXT}})['completeGuardianAuth']['tokens']['accessToken']


def cairo_today():
    return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=2)).strftime('%Y-%m-%d')


try:
    created['settings'] = am(SETTINGS)['guardianSettings']['data']

    c.rejects('وقت التقرير برّه نافذة المساء مرفوض', a(SAVE_SETTINGS, {'i': {'dailyReportTime': '23:00'}}))
    saved = am(SAVE_SETTINGS, {'i': {'dailyReportTime': '18:00'}})['saveGuardianSettings']['data']
    c.check('الوقت في النافذة بيتحفظ', saved['dailyReportTime'] == '18:00', saved)

    closed_title, closed = session('خلصت', now - datetime.timedelta(minutes=9), 15)
    open_title, still_open = session('شغّالة', now - datetime.timedelta(minutes=9), 120)
    am(SET, {'s': closed, 'st': [S1], 'v': 'PRESENT', 'r': 'اختبار التقرير'})
    am(SET, {'s': still_open, 'st': [S1], 'v': 'ABSENT', 'r': 'اختبار التقرير'})

    rows = []
    deadline = time.time() + 12 * 60
    while time.time() < deadline:
        rows = am(PREVIEW, {'s': S1})['guardianReportPreview']['report']['attendance']
        if any(row['title'] == closed_title for row in rows):
            break
        time.sleep(10)
    c.check('المعاينة: الحصّة اللي اتقفلت بحالتها', any(row['title'] == closed_title and row['status'] == 'PRESENT' for row in rows), rows)
    c.check('المعاينة: الحصّة المفتوحة مش «غياب»', not any(row['title'] == open_title for row in rows), rows)

    email = f'e2e-guardian-report-{RUN}@example.com'
    am('mutation($i: ApiAddGuardianLinkInput!){ addGuardianLink(input:$i){ success } }', {'i': {'student': S1, 'email': email}})
    created['link'] = next(row['_id'] for row in am('query($st: ID){ guardianLinks(student:$st){ links { _id email status } } }', {'st': S1})['guardianLinks']['links']
                           if row['email'] == email and row['status'] == 'APPROVED')
    g = guardian(email)
    mine = must(REPORTS, {'h': HOST}, g)['guardianReports']
    c.check('وليّ أمر جديد: مفيش تقارير والبريد شغّال', mine['reports'] == [] and mine['emailMuted'] is False, mine)
    c.rejects('تقرير مش بتاعه «غير موجود»', q(REPORT, {'h': HOST, 'r': '0' * 24}, g))
    s1 = student_token(HOST, phone=None, email=seed['students']['s1']['email'])
    c.rejects('جلسة الطالب مابتفتحش تقارير وليّ الأمر', q(REPORTS, {'h': HOST}, s1))
    must('mutation($h: String!, $m: Boolean!){ setGuardianReportEmail(host:$h, muted:$m){ success } }', {'h': HOST, 'm': True}, g)
    c.check('قفل البريد بيتحفظ', must(REPORTS, {'h': HOST}, g)['guardianReports']['emailMuted'] is True)
    must('mutation($h: String!, $m: Boolean!){ setGuardianReportEmail(host:$h, muted:$m){ success } }', {'h': HOST, 'm': False}, g)

    today = cairo_today()
    built_today = any(row['day'] == today for row in am(LOG)['guardianReportsLog']['rows'])
    if built_today:
        print('  ⤳ تقارير المنصّة اتبنت النهارده — الجزء الحيّ بيتخطّى (مرّة في اليوم لكل منصّة)')
    else:
        am(SAVE_SETTINGS, {'i': {'dailyReport': True}})
        report_id = None
        deadline = time.time() + 12 * 60
        while time.time() < deadline and not report_id:
            reports = must(REPORTS, {'h': HOST}, g)['guardianReports']['reports']
            report_id = reports[0]['_id'] if reports else None
            if not report_id:
                time.sleep(20)
        if not report_id:
            print('  ⤳ المهمّة مابنتش تقرير في ١٢ دقيقة — ممكن تكون اتحجزت قبل ما الحصّة تتقفل، أو وقت المنصّة لسه ماجاش')
        c.check('المهمّة بنت التقرير من غير باب يدوي', bool(report_id))
        if report_id:
            report = must(REPORT, {'h': HOST, 'r': report_id}, g)['guardianReport']['report']
            rows = [row for child in report['children'] for row in child['attendance']]
            c.check('التقرير: الحصّة المقفولة فيه والمفتوحة لأ',
                    any(row['title'] == closed_title for row in rows) and not any(row['title'] == open_title for row in rows), rows)
            log = next(row for row in am(LOG)['guardianReportsLog']['rows'] if row['_id'] == report_id)
            c.check('السجلّ: اتبعت بالبريد واتفتح', log['emailStatus'] == 'SENT' and log['openedAt'], log)
finally:
    owner = staff_token()
    if created['settings']:
        a(SAVE_SETTINGS, {'i': {'dailyReport': created['settings']['dailyReport'], 'dailyReportTime': created['settings']['dailyReportTime']}})
    for sid in created['sessions']:
        a('mutation($id: ID!){ deleteClassSession(id:$id){ count } }', {'id': sid})
    if created['link']:
        a('mutation($l: ID!){ revokeGuardianLink(link:$l, reason:"تنظيف الاختبار"){ success } }', {'l': created['link']})

sys.exit(c.done())

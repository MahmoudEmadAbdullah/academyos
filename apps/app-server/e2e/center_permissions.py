import datetime
import json
import os
import random
import secrets
import sys

from lib import CONTEXT, STAFF_PASSWORD, Checks, must, otp_code, q, staff_token, student_token

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.teachers-seed.json')
if not os.path.exists(STATE):
    sys.exit('شغّل teachers_seed.py setup الأول')
seed = json.load(open(STATE, encoding='utf-8'))

c = Checks()
owner = staff_token()
A = seed['platform']
HOST = seed['host']
RUN = secrets.token_hex(3)
TAG = f'صلاحيات e2e {RUN}'
MANAGEMENT_ONLY = 'هذه الصفحة متاحة لإدارة المنصّة فقط.'
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)
now = datetime.datetime.now(datetime.timezone.utc)
iso = lambda dt: dt.isoformat().replace('+00:00', 'Z')
created = {'sessions': [], 'link': None, 'features': False}

SAVE_ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }'
ADD = 'mutation($i: ApiAddTeacherInput!){ addTeacher(input:$i){ code } }'
ACTIVATE = 'mutation($i: ApiActivateStaffCodeInput!){ activateStaffCode(input:$i){ tokens { accessToken } } }'
MEMBERS = 'query{ teamMembers { members { _id owner } } }'
REMOVE = 'mutation($m: ID!){ removeTeamMember(member:$m){ success } }'
ROLES = 'query{ teamRoles { roles { _id title system } } }'
DEL_ROLE = 'mutation($r: ID!){ deleteTeamRole(role:$r){ success } }'
SAVE = 'mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }'
LIST = 'query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }'
CODE = 'query($s: ID!){ attendanceCode(session:$s){ url } }'
SHEET = 'query($s: ID!){ sessionAttendance(session:$s){ opened } }'
DESK = 'query{ todayDesk{ sessions { _id title attendance } tasks { attendanceMissing toGrade resultsReady guardianRequests } } }'
FEATURE = 'mutation($f: ApiCenterFeature!, $e: Boolean!){ setCenterFeature(feature:$f, enabled:$e){ success } }'
ROLE_BASE = ['PLATFORM_COURSES_READ', 'PLATFORM_SCHEDULE_READ', 'PLATFORM_SCHEDULE_WRITE', 'PLATFORM_STUDENTS_READ', 'PLATFORM_GUARDIAN_REPORTS']


def cleanup():
    for row in (a(MEMBERS)[0] or {}).get('teamMembers', {}).get('members', []):
        if not row['owner']:
            a(REMOVE, {'m': row['_id']})
    for row in (a(ROLES)[0] or {}).get('teamRoles', {}).get('roles', []):
        if not row['system'] and row['title'].startswith('e2e'):
            a(DEL_ROLE, {'r': row['_id']})


def session(suffix, course, group, mode='IN_PERSON', token=None):
    title = f'{TAG} {suffix}'
    fields = {'title': title, 'course': seed['courses'][course]['_id'], 'group': seed['groups'][group], 'startsAt': iso(now + datetime.timedelta(minutes=5)),
              'durationMin': 60, 'mode': mode, 'remind': False}
    fields['url' if mode == 'ONLINE' else 'place'] = 'https://meet.example.com/e2e' if mode == 'ONLINE' else 'قاعة الاختبار'
    must(SAVE, {'i': fields}, token or owner, A)
    rows = am(LIST, {'f': iso(now - datetime.timedelta(hours=1)), 't': iso(now + datetime.timedelta(hours=2))})['classSessions']['sessions']
    sid = next(row['_id'] for row in rows if row['title'] == title)
    created['sessions'].append(sid)
    return sid


def guardian(email):
    otp = must('mutation($i: ApiStartStudentAuthInput!){ startGuardianAuth(input:$i){ otpId } }', {'i': {'host': HOST, 'email': email}})['startGuardianAuth']['otpId']
    return must('mutation($i: ApiCompleteStudentAuthInput!){ completeGuardianAuth(input:$i){ tokens { accessToken } } }',
                {'i': {'host': HOST, 'otpId': otp, 'code': otp_code(otp), 'context': CONTEXT}})['completeGuardianAuth']['tokens']['accessToken']


def rendered_guardians():
    data, _ = q('query($h: String!, $p: String!){ renderPage(host:$h, path:$p){ platform { guardians } } }', {'h': HOST, 'p': '/'})
    return data['renderPage']['platform']['guardians'] if data else None


cleanup()
try:
    role = am(SAVE_ROLE, {'i': {'title': f'e2e جدول بس {RUN}', 'actions': ROLE_BASE}})['saveTeamRole']['role']['_id']
    phone = '0109' + ''.join(random.choice('0123456789') for _ in range(7))
    code = am(ADD, {'i': {'name': 'أ. صلاحيات', 'identifier': phone, 'role': role, 'instructor': seed['instructors']['phy3'],
                          'courses': [seed['courses']['phy3']['_id']]}})['addTeacher']['code']
    teacher = must(ACTIVATE, {'i': {'code': code, 'identifier': phone, 'fullname': 'أ. صلاحيات', 'password': STAFF_PASSWORD,
                                    'gender': 'MALE', 'dateOfBirth': '1990-05-01', 'context': CONTEXT}})['activateStaffCode']['tokens']['accessToken']
    t = lambda query, variables=None: q(query, variables, teacher, A)

    mine = session('فيزياء', 'phy3', 'phy3-a', token=teacher)
    c.check('بالجدول: المدرّس بيضيف حصّة لكورسه', bool(mine))
    c.rejects('من غير `attendance.edit`: كود الحضور مرفوض', t(CODE, {'s': mine}))
    c.rejects('من غير `attendance.read`: الكشف مرفوض', t(SHEET, {'s': mine}))
    c.rejects('من غير `schedule.manage`: نشر قالب مرفوض', t('mutation($t: ID!){ publishScheduleTemplate(id:$t){ success } }', {'t': '0' * 24}))

    am(SAVE_ROLE, {'i': {'role': role, 'title': f'e2e جدول بس {RUN}', 'actions': ROLE_BASE + ['PLATFORM_ATTENDANCE_EDIT']}})
    data, err = t(CODE, {'s': mine})
    c.check('بـ`attendance.edit`: الكود اتفتح', not err and data['attendanceCode']['url'], err)
    data, err = t(SHEET, {'s': mine})
    c.check('والكشف (القراءة ضمنية مع التعديل)', not err, err)
    math = session('رياضيات', 'math3', 'math3-a')
    _, err = t(CODE, {'s': math})
    c.check('كود حصّة كورس زميل «غير موجود»', err and 'غير موجود' in err, err)

    for name, query in [('طلبات الربط', 'query{ guardianLinks{ pending } }'), ('سجلّ التقارير', 'query{ guardianReportsLog{ total } }'), ('حصص اليوم', DESK)]:
        _, err = t(query)
        c.check(f'المدرّس المقيّد: {name} للإدارة بس', err == MANAGEMENT_ONLY, err)

    desk = am(DESK)['todayDesk']
    c.check('حصص اليوم: حصّة النهارده ظاهرة بحالة حضورها', any(row['_id'] == mine and row['attendance'] in ('none', 'open') for row in desk['sessions']), desk['sessions'][:3])
    c.check('والمهام أرقام للمالك (مش null)', all(value is not None for value in desk['tasks'].values()), desk['tasks'])
    s1 = student_token(HOST, phone=None, email=seed['students']['s1']['email'])
    c.rejects('جلسة الطالب مابتفتحش حصص اليوم', q(DESK, None, s1, A))

    online = session('أونلاين', 'phy3', 'phy3-a', mode='ONLINE')
    created['features'] = True
    am(FEATURE, {'f': 'ATTENDANCE', 'e': False})
    _, err = a(CODE, {'s': mine})
    c.check('الحضور مقفول: كود الشاشة مرفوض', err and 'متوقّف' in err, err)
    data = must('mutation($h: String!, $s: ID!){ checkInOnlineSession(host:$h, session:$s){ attendance { rejection } } }', {'h': HOST, 's': online}, s1)
    c.check('والطالب بياخد سبب «متوقّف» من غير ما يتكتب حاجة', data['checkInOnlineSession']['attendance']['rejection'] == 'DISABLED', data)
    c.check('والكشف فاضل للمالك', not a(SHEET, {'s': mine})[1])
    am(FEATURE, {'f': 'ATTENDANCE', 'e': True})
    c.check('التشغيل بيرجّع الكود', not a(CODE, {'s': mine})[1])

    email = f'e2e-guardian-feature-{RUN}@example.com'
    am('mutation($i: ApiAddGuardianLinkInput!){ addGuardianLink(input:$i){ success } }', {'i': {'student': seed['students']['s1']['account'], 'email': email}})
    created['link'] = next(row['_id'] for row in am('query($st: ID){ guardianLinks(student:$st){ links { _id email status } } }',
                                                    {'st': seed['students']['s1']['account']})['guardianLinks']['links']
                           if row['email'] == email and row['status'] == 'APPROVED')
    g = guardian(email)
    c.rejects('جلسة وليّ الأمر مابتفتحش حصص اليوم', q(DESK, None, g, A))
    am(FEATURE, {'f': 'GUARDIANS', 'e': False})
    c.check('أولياء الأمور مقفول: الصفحة بتقول للموقع (`guardians` = false)', rendered_guardians() is False, rendered_guardians())
    c.rejects('والدخول مرفوض', q('mutation($i: ApiStartStudentAuthInput!){ startGuardianAuth(input:$i){ otpId } }', {'i': {'host': HOST, 'email': email}}))
    c.rejects('والجلسة اللي في إيده مابتفتحش «أبنائي»', q('query($h: String!){ guardianHome(host:$h){ email } }', {'h': HOST}, g))
    am(FEATURE, {'f': 'GUARDIANS', 'e': True})
    home = must('query($h: String!){ guardianHome(host:$h){ children { name } } }', {'h': HOST}, g)['guardianHome']
    c.check('التشغيل بيرجّع الابن من غير ما الربط يتعاد', [row['name'] for row in home['children']] == ['e2e-center-s1'], home)
    c.check('والموقع بيرجّع اختيار «وليّ أمر»', rendered_guardians() is True)
finally:
    owner = staff_token()
    if created['features']:
        a(FEATURE, {'f': 'ATTENDANCE', 'e': True})
        a(FEATURE, {'f': 'GUARDIANS', 'e': True})
    for sid in created['sessions']:
        a('mutation($id: ID!){ deleteClassSession(id:$id){ count } }', {'id': sid})
    if created['link']:
        a('mutation($l: ID!){ revokeGuardianLink(link:$l, reason:"تنظيف الاختبار"){ success } }', {'l': created['link']})
    cleanup()

sys.exit(c.done())

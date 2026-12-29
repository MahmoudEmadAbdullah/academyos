import datetime
import json
import os
import random
import sys

from lib import CONTEXT, STAFF_PASSWORD, Checks, host_of, must, q, staff_token, student_token

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.teachers-seed.json')
if not os.path.exists(STATE):
    sys.exit('شغّل teachers_seed.py setup الأول')
seed = json.load(open(STATE, encoding='utf-8'))

c = Checks()
owner = staff_token()
A = seed['platform']
B = f"{A}-b"
TEACHER_PHONE = '0109' + ''.join(random.choice('0123456789') for _ in range(7))
MANAGEMENT_ONLY = 'هذه الصفحة متاحة لإدارة المنصّة فقط.'

SAVE_ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }'
ADD = """mutation($i: ApiAddTeacherInput!){ addTeacher(input:$i){
  code invitation { _id kind instructor identifier status } } }"""
ACTIVATE = """mutation($i: ApiActivateStaffCodeInput!){ activateStaffCode(input:$i){
  tokens { accessToken } user { _id } } }"""
ACCEPT = 'mutation($i: ApiStaffCodeInput!){ acceptStaffCode(input:$i){ platform } }'
LOGIN = 'mutation($i: ApiLoginInput!){ login(input:$i){ tokens { accessToken } } }'
MEMBERS = 'query{ teamMembers { members { _id owner } } }'
REMOVE = 'mutation($m: ID!){ removeTeamMember(member:$m){ success } }'
ROLES = 'query{ teamRoles { roles { _id title system } } }'
DEL_ROLE = 'mutation($r: ID!){ deleteTeamRole(role:$r){ success } }'

TEACHER_ACTIONS = [
    'PLATFORM_COURSES_READ', 'PLATFORM_COURSES_WRITE', 'PLATFORM_STUDENTS_READ', 'PLATFORM_EXAMS_READ',
    'PLATFORM_EXAMS_WRITE', 'PLATFORM_EXAMS_GRADE', 'PLATFORM_SCHEDULE_READ', 'PLATFORM_SCHEDULE_WRITE',
    'PLATFORM_REVIEWS_READ', 'PLATFORM_REVIEWS_MODERATE', 'PLATFORM_PAYMENTS_READ', 'PLATFORM_MEDIA_READ',
    'PLATFORM_MEDIA_WRITE',
]


def activation(code, phone=TEACHER_PHONE):
    return {'i': {'code': code, 'identifier': phone, 'fullname': 'أ. كريم حسن', 'password': STAFF_PASSWORD,
                  'gender': 'MALE', 'dateOfBirth': '1990-05-01', 'context': CONTEXT}}


def teacher_role(platform):
    return must(SAVE_ROLE, {'i': {'title': 'e2e مدرّس', 'actions': TEACHER_ACTIONS}}, owner, platform)['saveTeamRole']['role']['_id']


def cleanup(platform):
    for row in (q(MEMBERS, None, owner, platform)[0] or {}).get('teamMembers', {}).get('members', []):
        if not row['owner']:
            q(REMOVE, {'m': row['_id']}, owner, platform)
    for row in (q(ROLES, None, owner, platform)[0] or {}).get('teamRoles', {}).get('roles', []):
        if not row['system'] and row['title'].startswith('e2e'):
            q(DEL_ROLE, {'r': row['_id']}, owner, platform)


cleanup(A)
created_b = False
try:
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'سنتر تاني', 'subdomain': B}}, owner)
    created_b = True
    role = teacher_role(A)
    physics = seed['courses']['phy3']['_id']
    added = must(ADD, {'i': {'name': 'أ. كريم حسن', 'identifier': TEACHER_PHONE, 'role': role,
                             'instructor': seed['instructors']['phy3'], 'courses': [physics]}}, owner, A)['addTeacher']
    code = added['code']
    c.check('الكود ٨ حروف من غير الملتبسة', len(code) == 8 and not set(code) & set('01OIL'), code)
    c.check('الدعوة كود ومربوطة بملف المدرّس',
            added['invitation']['kind'] == 'CODE' and added['invitation']['instructor'] == seed['instructors']['phy3'], added)
    c.rejects('نفس الرقم مرّتين وهو معلّق مرفوض', q(ADD, {'i': {'name': 'x', 'identifier': TEACHER_PHONE, 'role': role,
                                                               'instructor': seed['instructors']['phy3'], 'courses': []}}, owner, A))

    wrong_code = q(ACTIVATE, activation('ZZZZZZZZ'))
    wrong_phone = q(ACTIVATE, activation(code, '0109' + '0' * 7))
    c.check('كود غلط ورقم غلط نفس الردّ', wrong_code[1] and wrong_code[1] == wrong_phone[1], (wrong_code[1], wrong_phone[1]))
    messy = code.lower()[:4] + '-' + code.lower()[4:]
    data, err = q(ACTIVATE, activation(messy))
    c.check('التفعيل بالكود (حروف صغيرة وشرطة) بيعمل حساب وجلسة', not err and data['activateStaffCode']['tokens']['accessToken'], err)
    teacher = data['activateStaffCode']['tokens']['accessToken'] if data else None
    c.rejects('الكود مرّة واحدة', q(ACTIVATE, activation(code)))

    shell, err = q('query{ platform { platform { _id } } }', None, teacher, A)
    c.check('قشرة اللوحة مفتوحة للمدرّس', not err, err)
    c.rejects('الفريق مقفول على المدرّس', q('query{ teamMembers { members { _id } } }', None, teacher, A))
    _, err = q('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id } } }', {'i': {'title': 'x', 'instructor': next(iter(seed['instructors'].values()))}}, teacher, A)
    c.check('إنشاء كورس للإدارة بس حتى بصلاحية الكورسات', err == MANAGEMENT_ONLY, err)

    t = lambda query, variables=None: q(query, variables, teacher, A)
    math = seed['courses']['math3']['_id']
    courses = t('query{ platformCourses(input:{limit:50}){ data { _id } } }')[0]['platformCourses']['data']
    c.check('قايمة الكورسات = كورسه بس', [row['_id'] for row in courses] == [physics], courses)
    _, err = t('query($c: ID!){ platformCourse(course:$c){ course { _id } } }', {'c': math})
    c.check('كورس زميل بالـid المباشر «غير موجود»', err == 'الكورس غير موجود', err)
    c.rejects('درس في كورس زميل مرفوض', t('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                                          {'i': {'course': math, 'title': 'دخيل', 'kind': 'TEXT'}}))
    _, err = t('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
               {'i': {'lesson': seed['courses']['math3']['lessons'][0], 'body': 'دخيل'}})
    c.check('تعديل درس زميل «غير موجود»', err == 'الدرس غير موجود', err)
    data, err = t('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
                  {'i': {'lesson': seed['courses']['phy3']['lessons'][0], 'body': 'محتوى الدرس 1 — مراجعة المدرّس'}})
    c.check('بيعدّل درسه', not err, err)
    c.rejects('تغيير مجاني/مدفوع للإدارة بس', t('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
                                               {'i': {'course': physics, 'access': 'FREE'}}))

    sid = {key: row['account'] for key, row in seed['students'].items()}
    rows = t('query{ platformStudents(input:{limit:100}){ data { _id } } }')[0]['platformStudents']['data']
    c.check('الطلاب = اللي ليهم وصول لكورسه (من غير s6)',
            {row['_id'] for row in rows} == {sid[k] for k in ('s1', 's2', 's3', 's4', 's5')}, sorted(row['_id'] for row in rows))
    summary = t('query{ platformStudentsSummary { summary { total } } }')[0]['platformStudentsSummary']['summary']
    c.check('الأعداد بنفس القايمة', summary['total'] == 5, summary)
    access = t('query($s: ID!){ studentAccess(student:$s){ groups { name } grants { course { _id } } } }', {'s': sid['s1']})[0]['studentAccess']
    c.check('وصول s1: مجموعة الفيزياء وتصريحها بس (من غير الرياضيات)',
            [g['name'] for g in access['groups']] == ['فيزياء ٣ — مجموعة أ']
            and all((g.get('course') or {}).get('_id') == physics for g in access['grants']), access)
    _, err = t('query($p: ID!){ studentGuardian(platformAccount:$p){ data { phone } } }', {'p': sid['s6']})
    c.check('ولي أمر طالب مش من طلابه «غير موجود»', err == 'الطالب غير موجود', err)
    groups = t('query{ studentGroups { groups { name } } }')[0]['studentGroups']['groups']
    c.check('المجموعات = مجموعات كورسه', sorted(g['name'] for g in groups) == ['فيزياء ٣ — مجموعة أ', 'فيزياء ٣ — مجموعة ب'], groups)
    c.rejects('مجموعة الرياضيات «غير موجودة»', t('query($g: ID!){ studentGroup(group:$g){ group { name } } }', {'g': seed['groups']['math3-a']}))

    _, err = t("""mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }""",
               {'i': {'title': 'حصّة عامّة', 'startsAt': (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=7)).isoformat(), 'durationMin': 60, 'mode': 'ONLINE',
                      'url': 'https://meet.example.com/x'}})
    c.check('حصّة من غير كورس للإدارة بس', err == 'يُرجى اختيار الكورس', err)

    SAVE_EXAM = 'mutation($i: ApiSaveExamInput!){ saveExam(input:$i){ id } }'
    SAVE_BANK = 'mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }'
    _, err = t(SAVE_EXAM, {'i': {'title': 'امتحان للكل', 'audience': 'ALL'}})
    c.check('امتحان «كل الطلاب» للإدارة بس', err == 'يُرجى اختيار الكورس', err)
    data, err = t(SAVE_EXAM, {'i': {'title': 'امتحان الفيزياء', 'audience': 'COURSE', 'course': physics}})
    mine_exam = data['saveExam']['id'] if data else None
    c.check('بيعمل امتحانًا لكورسه', not err, err)
    math_exam = must(SAVE_EXAM, {'i': {'title': 'امتحان الرياضيات', 'audience': 'COURSE', 'course': math}}, owner, A)['saveExam']['id']
    listed = [row['_id'] for row in t('query{ exams { data { _id } } }')[0]['exams']['data']]
    c.check('قايمة الامتحانات = امتحاناته بس', listed == [mine_exam], listed)
    _, err = t('query($e: ID!){ examStats(exam:$e){ success } }', {'e': math_exam})
    c.check('امتحان زميل «غير موجود»', err == 'الامتحان غير موجود', err)
    _, err = t(SAVE_BANK, {'i': {'name': 'بنك عامّ'}})
    c.check('بنك من غير كورس للإدارة بس', err == 'يُرجى اختيار الكورس', err)
    c.check('بيعمل بنكًا لكورسه', not t(SAVE_BANK, {'i': {'name': 'بنك الفيزياء', 'course': physics}})[1])
    must(SAVE_BANK, {'i': {'name': 'بنك المنصّة'}}, owner, A)
    banks = [row['name'] for row in t('query{ questionBanks { data { name } } }')[0]['questionBanks']['data']]
    c.check('البنوك = بنوك كورسه بس', banks == ['بنك الفيزياء'], banks)
    _, err = t('query{ platformOrders { data { _id } } }')
    c.check('طلباته مفتوحة له (بنطاقه)', not err, err)
    _, err = t('query{ platformMedia { data { _id } } }')
    c.check('مكتبة الوسائط مفتوحة له (ملفاته بس)', not err, err)

    ADD_STUDENT = 'mutation($i: ApiAddStudentInput!){ addStudent(input:$i){ message student } }'
    fresh = f"e2e-center-new-{random.randint(0, 10**9)}@example.com"
    data, err = q(ADD_STUDENT, {'i': {'name': 'طالب جديد', 'email': fresh, 'phone': '01011112222', 'course': physics,
                                      'group': seed['groups']['phy3-a']}}, owner, A)
    c.check('الإدارة بتسجّل طالبًا جديدًا بكورسه ومجموعته', not err, err)
    other_email = f"e2e-center-other-{random.randint(0, 10**9)}@example.com"
    student_token(host_of(B), phone=None, email=other_email)
    elsewhere = q(ADD_STUDENT, {'i': {'name': 'طالب من سنتر تاني', 'email': other_email}}, owner, A)
    c.check('بريد له حساب في منصّة تانية = نفس الردّ بالظبط',
            not elsewhere[1] and data and elsewhere[0]['addStudent']['message'] == data['addStudent']['message'], elsewhere)
    _, err = q(ADD_STUDENT, {'i': {'name': 'مكرّر', 'email': fresh}}, owner, A)
    c.check('مسجّل في نفس المنصّة = «مسجّل بالفعل»', err == 'هذا الطالب مسجّل في المنصّة بالفعل', err)
    c.rejects('المدرّس المقيّد مايسجّلش طلاب', t(ADD_STUDENT, {'i': {'name': 'x', 'email': 'x' + fresh}}))
    rows = t('query{ platformStudents(input:{limit:100}){ data { _id } } }')[0]['platformStudents']['data']
    c.check('الطالب الجديد ظهر عند مدرّس كورسه', data and data['addStudent']['student'] in {row['_id'] for row in rows}, len(rows))

    role_b = teacher_role(B)
    other = must(ADD, {'i': {'name': 'أ. كريم حسن', 'identifier': TEACHER_PHONE, 'role': role_b, 'courses': []}}, owner, B)['addTeacher']
    _, err = q(ACTIVATE, activation(other['code']))
    c.check('حساب موجود: التفعيل مابيعملش حساب ولا بيغيّر كلمة السرّ', err and 'تسجيل الدخول' in err, err)

    countries = must('query{ countries { data { _id code } } }')['countries']['data']
    egypt = next(x['_id'] for x in countries if (x.get('code') or '').upper() == 'EG')
    login = must(LOGIN, {'i': {'type': 'PHONE', 'identifier': TEACHER_PHONE, 'country': egypt,
                               'password': STAFF_PASSWORD, 'context': CONTEXT}})['login']['tokens']['accessToken']
    c.check('المدرّس بيدخل برقمه وكلمة سرّه', bool(login))
    c.rejects('حساب تاني مايقبلش كود مش لرقمه', q(ACCEPT, {'i': {'code': other['code'], 'identifier': TEACHER_PHONE}}, owner))
    data, err = q(ACCEPT, {'i': {'code': other['code'], 'identifier': TEACHER_PHONE}}, login)
    c.check('بيقبل الكود بحسابه الموجود', not err and data['acceptStaffCode']['platform'] == B, err)
    mine = must('query{ myPlatforms { data { subdomain } } }', token=login)['myPlatforms']['data']
    subs = {row['subdomain'] for row in mine}
    c.check('حساب واحد بعضويتين', {A, B} <= subs, subs)
    cleanup(A)
    role = teacher_role(A)
    math_phone = '0109' + ''.join(random.choice('0123456789') for _ in range(7))
    math_code = must(ADD, {'i': {'name': 'أ. هبة سعيد', 'identifier': math_phone, 'role': role,
                                 'instructor': seed['instructors']['math3'], 'courses': [math]}}, owner, A)['addTeacher']['code']
    math_teacher = must(ACTIVATE, activation(math_code, math_phone))['activateStaffCode']['tokens']['accessToken']
    rows = q('query{ platformStudents(input:{limit:100}){ data { _id } } }', None, math_teacher, A)[0]['platformStudents']['data']
    c.check('مدرّس الرياضيات بيشوف s1 بس', [row['_id'] for row in rows] == [sid['s1']], rows)
    progress = q('query($s: ID!){ platformStudentProgress(student:$s){ courses { course } } }', {'s': sid['s1']}, math_teacher, A)
    c.check('تقدّم s1 عنده من غير كورس الفيزياء', not progress[1] and all(row['course'] == math for row in progress[0]['platformStudentProgress']['courses']), progress)

finally:
    cleanup(A)
    seeded = {row['account'] for row in seed['students'].values()}
    for row in (q('query{ exams { data { _id title } } }', None, owner, A)[0] or {}).get('exams', {}).get('data', []):
        q('mutation($e: ID!){ deleteExam(exam:$e){ success } }', {'e': row['_id']}, owner, A)
    for row in (q('query{ questionBanks { data { _id } } }', None, owner, A)[0] or {}).get('questionBanks', {}).get('data', []):
        q('mutation($b: ID!){ deleteQuestionBank(bank:$b){ success } }', {'b': row['_id']}, owner, A)
    for row in (q('query{ platformStudents(input:{limit:100}){ data { _id } } }', None, owner, A)[0] or {}).get('platformStudents', {}).get('data', []):
        if row['_id'] in seeded:
            continue
        grants = (q('query($s: ID!){ studentAccess(student:$s){ grants { _id } } }', {'s': row['_id']}, owner, A)[0] or {}).get('studentAccess', {}).get('grants', [])
        for grant in grants:
            q('mutation($e: ID!){ revokeAccess(entitlement:$e){ success } }', {'e': grant['_id']}, owner, A)
        for group in seed['groups'].values():
            q('mutation($i: ApiSetGroupMembersInput!){ setGroupMembers(input:$i){ affected } }',
              {'i': {'group': group, 'students': [row['_id']], 'member': False}}, owner, A)
    if created_b:
        q('mutation{ deletePlatform { success } }', None, owner, B)

sys.exit(c.done())

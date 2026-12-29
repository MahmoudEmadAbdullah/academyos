import datetime
import secrets
import urllib.parse
import sys
import uuid

from lib import Checks, email_staff, must, q, staff_token

c = Checks()
owner = staff_token()
RUN = secrets.token_hex(3)
A = f'e2e-unpaid-{RUN}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'سنتر المتابعة', 'subdomain': A}}, owner)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)

UNPAID = ('query($i: ApiTuitionUnpaidInput){ tuitionUnpaid(input:$i){ month currency summary { students dueMinor decisions expectedMinor collectedMinor } '
          'courses { course { name } students dueMinor } rows { student name state dueMinor arrearsMinor hasEmail hasWhatsapp guardianReachable lastEmailAt lastWhatsappAt '
          'items { charge course { name } group { name } kind remainingMinor decision } } } }')
REMIND = 'mutation($i: ApiRemindTuitionInput!){ remindTuition(input:$i){ sent results { student status reason whatsappUrl } } }'
ROSTER = 'query($s: ID!){ sessionAttendance(session:$s){ tuitionCurrency rows { student tuition { state dueMinor months } } } }'
COLLECT = 'mutation($i: ApiCollectTuitionInput!){ collectTuition(input:$i){ payment { _id } } }'


def session(title, starts, course, group):
    am('mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }',
       {'i': {'title': title, 'course': course, 'group': group, 'startsAt': starts.isoformat(), 'durationMin': 60, 'mode': 'IN_PERSON', 'place': 'قاعة', 'remind': False}})
    rows = am('query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }',
              {'f': (starts - datetime.timedelta(minutes=1)).isoformat(), 't': (starts + datetime.timedelta(minutes=1)).isoformat()})['classSessions']['sessions']
    return next(row['_id'] for row in rows if row['title'] == title)


def unpaid(**filters):
    return am(UNPAID, {'i': filters or None})['tuitionUnpaid']


def row_of(data, student):
    return next((row for row in data['rows'] if row['student'] == student), None)


try:
    currencies = am('query{ currencies { data { _id currencyCode } } }')['currencies']['data']
    am('mutation($i: ApiUpdatePlatformInput!){ updatePlatform(input:$i){ success } }',
       {'i': {'currency': next(row['_id'] for row in currencies if row['currencyCode'].upper() == 'EGP')}})
    create = 'mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id } } }'
    phy = am(create, {'i': {'title': f'فيزياء {RUN}'}})['createCourse']['course']['_id']
    chem = am(create, {'i': {'title': f'كيمياء {RUN}'}})['createCourse']['course']['_id']
    am('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': f'السبت {RUN}'}})
    group = next(g['_id'] for g in am('query{ studentGroups { groups { _id name } } }')['studentGroups']['groups'] if g['name'] == f'السبت {RUN}')
    add = 'mutation($i: ApiAddStudentInput!){ addStudent(input:$i){ student } }'
    s1 = am(add, {'i': {'name': 'أحمد الدافع', 'email': f'e2e-unp-1-{RUN}@example.com', 'group': group}})['addStudent']['student']
    s2 = am(add, {'i': {'name': 'بسمة الجزء', 'email': f'e2e-unp-2-{RUN}@example.com', 'group': group}})['addStudent']['student']
    s3 = am(add, {'i': {'name': 'كريم المتأخّر', 'email': f'e2e-unp-3-{RUN}@example.com', 'group': group}})['addStudent']['student']
    price = 'mutation($i: ApiTuitionPriceInput!){ saveTuitionPrice(input:$i){ success } }'
    am(price, {'i': {'course': phy, 'kind': 'MONTHLY', 'amountMinor': 10000}})
    am(price, {'i': {'course': chem, 'kind': 'SESSION', 'amountMinor': 3000}})
    now = datetime.datetime.now(datetime.timezone.utc)
    phy_session = session('فيزياء', now + datetime.timedelta(minutes=30), phy, group)
    chem_session = session('كيمياء', now + datetime.timedelta(minutes=5), chem, group)

    data = unpaid()
    ids = {row['student'] for row in data['rows']}
    c.check('كل أعضاء المجموعة في القايمة من غير ما الاستقبال يفتحهم', ids == {s1, s2, s3}, [row['name'] for row in data['rows']])
    mid = datetime.date.today().day > 1
    if mid:
        c.check('انضمّوا النهارده = مستنّي قرار', all(row['state'] == 'DECISION' and row['dueMinor'] == 0 for row in data['rows']) and data['summary']['decisions'] == 3, data['rows'][0])
        for row in data['rows']:
            am('mutation($c: ID!){ setTuitionDiscount(charge:$c, discountMinor:0){ success } }', {'c': row['items'][0]['charge']})
        data = unpaid()
    c.check('بعد القرار: الكل مادفعش بالسعر', all(row['state'] == 'UNPAID' and row['dueMinor'] == 10000 for row in data['rows']), [(r['name'], r['state'], r['dueMinor']) for r in data['rows']])
    charge1 = row_of(data, s1)['items'][0]['charge']
    charge2 = row_of(data, s2)['items'][0]['charge']
    am(COLLECT, {'i': {'student': s1, 'allocations': [{'charge': charge1, 'amountMinor': 10000}], 'idempotencyKey': str(uuid.uuid4())}})
    am(COLLECT, {'i': {'student': s2, 'allocations': [{'charge': charge2, 'amountMinor': 4000}], 'idempotencyKey': str(uuid.uuid4())}})
    data = unpaid()
    c.check('دفع الكل = برّه القايمة', row_of(data, s1) is None)
    c.check('دفع جزء بالباقي', row_of(data, s2)['state'] == 'PARTIAL' and row_of(data, s2)['dueMinor'] == 6000, row_of(data, s2))
    c.check('الأرقام: طالبين و١٦٠ جنيه، والمحصّل من المطلوب', data['summary']['students'] == 2 and data['summary']['dueMinor'] == 16000
            and data['summary']['expectedMinor'] == 30000 and data['summary']['collectedMinor'] == 14000, data['summary'])
    c.check('شرائط الكورسات', data['courses'][0]['course']['name'] == f'فيزياء {RUN}' and data['courses'][0]['students'] == 2, data['courses'])

    am('mutation($s: ID!, $st: [ID!]!, $v: ApiAttendanceStatus!){ setAttendance(session:$s, students:$st, status:$v){ count } }',
       {'s': chem_session, 'st': [s3], 'v': 'PRESENT'})
    data = unpaid()
    kinds = sorted(item['kind'] for item in row_of(data, s3)['items'])
    c.check('الحضور في حصّة بسعر الحصّة بيظهر على طول', kinds == ['MONTHLY', 'SESSION'] and row_of(data, s3)['dueMinor'] == 13000, row_of(data, s3))
    only = unpaid(course=chem)
    c.check('فلتر الكورس', [row['student'] for row in only['rows']] == [s3] and only['rows'][0]['dueMinor'] == 3000, only['rows'])

    roster = am(ROSTER, {'s': phy_session})['sessionAttendance']
    flags = {row['student']: row['tuition'] for row in roster['rows']}
    c.check('كشف الحصّة: اللي دفع من غير علامة', flags.get(s1) is None, flags)
    c.check('كشف الحصّة: جزء ومادفعش بمبالغهم والعملة', flags.get(s2) and flags[s2]['state'] == 'PARTIAL' and flags[s2]['dueMinor'] == 6000
            and flags.get(s3) and flags[s3]['state'] == 'UNPAID' and flags[s3]['dueMinor'] == 10000 and roster['tuitionCurrency'] == 'EGP', (flags, roster['tuitionCurrency']))
    chem_flags = {row['student']: row['tuition'] for row in am(ROSTER, {'s': chem_session})['sessionAttendance']['rows']}
    c.check('كشف حصّة الكيمياء: الحصّة على الحاضر بس', chem_flags.get(s3) and chem_flags[s3]['dueMinor'] == 3000 and chem_flags.get(s2) is None, chem_flags)

    am('mutation($i: ApiSaveStudentGuardianInput!){ saveStudentGuardian(input:$i){ success } }',
       {'i': {'platformAccount': s2, 'name': 'وليّ أمر بسمة', 'phone': '01012345678', 'email': f'e2e-parent-{RUN}@example.com', 'consent': True}})
    row = row_of(unpaid(), s2)
    c.check('القايمة بتقول فيه بريد وواتساب', row['guardianReachable'] and row['hasEmail'] and row['hasWhatsapp'], row)
    sent = am(REMIND, {'i': {'students': [s2, s3], 'channel': 'EMAIL'}})['remindTuition']
    result = {r['student']: r for r in sent['results']}
    c.check('بريد لوليّ الأمر، ومن غير وليّ أمر بيتخطّى بسببه', sent['sent'] == 1 and result[s2]['status'] == 'sent' and result[s3]['reason'] == 'no_guardian', sent)
    again = am(REMIND, {'i': {'students': [s2], 'channel': 'EMAIL'}})['remindTuition']
    c.check('بريد تاني خلال ٣ أيام = سقف', again['sent'] == 0 and again['results'][0]['reason'] == 'cooldown', again)
    wa = am(REMIND, {'i': {'students': [s2], 'channel': 'WHATSAPP'}})['remindTuition']['results'][0]
    c.check('واتساب: رابط المحادثة بالرقم والمبلغ', wa['status'] == 'sent' and wa['whatsappUrl'].startswith('https://wa.me/201012345678?text=') and '٦٠' in urllib.parse.unquote(wa['whatsappUrl']), urllib.parse.unquote(wa['whatsappUrl'])[:200])
    many = a(REMIND, {'i': {'students': [s2, s3], 'channel': 'WHATSAPP'}})
    c.check('واتساب لطالب واحد بس', many[1] is not None)
    row = row_of(unpaid(), s2)
    c.check('القايمة بتقول آخر تذكير', row['lastEmailAt'] and row['lastWhatsappAt'], row)

    SAVE_ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }'
    role = am(SAVE_ROLE, {'i': {'title': 'e2e حضور', 'actions': ['PLATFORM_ATTENDANCE_READ']}})['saveTeamRole']['role']
    mail = 'e2e-unpaid-staff@example.com'
    staff = email_staff(mail, 'E2E Attendance')
    link = am('mutation($i: ApiInviteMemberInput!){ inviteTeamMember(input:$i){ link } }', {'i': {'identifier': mail, 'role': role['_id']}})['inviteTeamMember']['link']
    must('mutation($i: ApiInvitationRefInput!){ acceptTeamInvitation(input:$i){ platform } }', {'i': {'token': link.rsplit('/invite/', 1)[1]}}, staff)
    seen = q(ROSTER, {'s': phy_session}, staff, A)
    c.check('الحضور من غير صلاحية الرسوم = من غير علامة', seen[1] is None and all(r['tuition'] is None for r in seen[0]['sessionAttendance']['rows'])
            and seen[0]['sessionAttendance']['tuitionCurrency'] is None, seen)
    c.check('ومن غير القايمة', q(UNPAID, None, staff, A)[1] is not None)
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=owner, platform=A)[1] is None)

sys.exit(c.done())

import datetime
import secrets
import sys
import uuid

from lib import Checks, email_staff, must, q, staff_token

c = Checks()
owner = staff_token()
RUN = secrets.token_hex(3)
A = f'e2e-report-{RUN}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'سنتر التقرير', 'subdomain': A}}, owner)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)

REPORT = ('query($i: ApiTuitionReportInput){ tuitionReport(input:$i){ from to months currency '
          'totals { collectedMinor receipts previousMinor change reversedMinor reversed discountMinor discounts expectedMinor paidOfExpectedMinor rate arrearsMinor arrearsStudents } '
          'daily { day collectedMinor receipts } '
          'courses { course { name } collectedMinor expectedMinor paidMinor rate owing } '
          'groups { course { name } group { name } collectedMinor expectedMinor rate owing } '
          'collectors { name collectedMinor receipts reversed reversedMinor } '
          'discounts { student course group amountMinor reason by } arrears { month dueMinor students } } }')
COLLECT = 'mutation($i: ApiCollectTuitionInput!){ collectTuition(input:$i){ payment { _id } } }'
UNPAID = 'query{ tuitionUnpaid { rows { student items { charge kind decision } } } }'


def collect(student, charge, amount):
    return am(COLLECT, {'i': {'student': student, 'allocations': [{'charge': charge, 'amountMinor': amount}], 'idempotencyKey': str(uuid.uuid4())}})['collectTuition']['payment']['_id']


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
    s1, s2, s3 = (am(add, {'i': {'name': name, 'email': f'e2e-rep-{i}-{RUN}@example.com', 'group': group}})['addStudent']['student']
                  for i, name in enumerate(['أحمد', 'بسمة', 'كريم']))
    price = 'mutation($i: ApiTuitionPriceInput!){ saveTuitionPrice(input:$i){ success } }'
    am(price, {'i': {'course': phy, 'kind': 'MONTHLY', 'amountMinor': 10000}})
    am(price, {'i': {'course': chem, 'kind': 'SESSION', 'amountMinor': 3000}})
    now = datetime.datetime.now(datetime.timezone.utc)
    save = 'mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }'
    am(save, {'i': {'title': 'فيزياء', 'course': phy, 'group': group, 'startsAt': (now + datetime.timedelta(minutes=30)).isoformat(),
                    'durationMin': 60, 'mode': 'IN_PERSON', 'place': 'قاعة', 'remind': False}})
    starts = now + datetime.timedelta(minutes=5)
    am(save, {'i': {'title': 'كيمياء', 'course': chem, 'group': group, 'startsAt': starts.isoformat(), 'durationMin': 60, 'mode': 'IN_PERSON', 'place': 'قاعة', 'remind': False}})
    chem_session = next(row['_id'] for row in am('query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }',
                                                    {'f': (starts - datetime.timedelta(minutes=1)).isoformat(), 't': (starts + datetime.timedelta(minutes=1)).isoformat()})['classSessions']['sessions']
                        if row['title'] == 'كيمياء')
    am('mutation($s: ID!, $st: [ID!]!, $v: ApiAttendanceStatus!){ setAttendance(session:$s, students:$st, status:$v){ count } }', {'s': chem_session, 'st': [s3], 'v': 'PRESENT'})

    charges = {row['student']: {item['kind']: item['charge'] for item in row['items']} for row in am(UNPAID)['tuitionUnpaid']['rows']}
    discount = 'mutation($c: ID!, $d: Int!, $r: String){ setTuitionDiscount(charge:$c, discountMinor:$d, reason:$r){ success } }'
    am(discount, {'c': charges[s1]['MONTHLY'], 'd': 0, 'r': None})
    am(discount, {'c': charges[s2]['MONTHLY'], 'd': 0, 'r': None})
    am(discount, {'c': charges[s3]['MONTHLY'], 'd': 2000, 'r': 'أخوات'})
    collect(s1, charges[s1]['MONTHLY'], 10000)
    collect(s2, charges[s2]['MONTHLY'], 4000)
    collect(s3, charges[s3]['SESSION'], 3000)
    wrong = collect(s3, charges[s3]['MONTHLY'], 1000)
    am('mutation($p: ID!, $r: String!){ reverseTuitionPayment(payment:$p, reason:$r){ success } }', {'p': wrong, 'r': 'خطأ'})

    r = am(REPORT)['tuitionReport']
    t = r['totals']
    c.check('الفترة من أول الشهر للنهارده وشهرها', r['from'].endswith('-01') and r['months'] == [r['to'][:7]] and r['currency'] == 'EGP', (r['from'], r['to'], r['months']))
    c.check('المحصّل ١٧٠ في ٣ إيصالات، والملغى برّه', t['collectedMinor'] == 17000 and t['receipts'] == 3 and t['reversed'] == 1 and t['reversedMinor'] == 1000, t)
    c.check('المطلوب ٣١٠ بعد الخصم والنسبة منه', t['expectedMinor'] == 31000 and t['paidOfExpectedMinor'] == 17000 and abs(t['rate'] - 17000 / 31000) < 1e-6, t)
    c.check('الخصم بعدده ومبلغه', t['discounts'] == 1 and t['discountMinor'] == 2000, t)
    c.check('مفيش فترة سابقة ولا متأخّرات', t['previousMinor'] == 0 and t['change'] is None and t['arrearsMinor'] == 0 and not r['arrears'], t)
    today = [d for d in r['daily'] if d['collectedMinor']]
    c.check('اليوم في السلسلة', len(today) == 1 and today[0]['collectedMinor'] == 17000 and today[0]['receipts'] == 3 and today[0]['day'] == r['to'], today)
    courses = {row['course']['name']: row for row in r['courses']}
    p, k = courses[f'فيزياء {RUN}'], courses[f'كيمياء {RUN}']
    c.check('الفيزياء: دخل ١٤٠ من ٢٨٠ وطالبين لسه عليهم', p['collectedMinor'] == 14000 and p['expectedMinor'] == 28000 and p['owing'] == 2 and abs(p['rate'] - 0.5) < 1e-6, p)
    c.check('الكيمياء: الحصّة اتدفعت كلها', k['collectedMinor'] == 3000 and k['expectedMinor'] == 3000 and k['owing'] == 0 and k['rate'] == 1, k)
    c.check('المجموعات: الأقلّ تحصيلًا أول', r['groups'][0]['course']['name'] == f'فيزياء {RUN}' and r['groups'][0]['group']['name'] == f'السبت {RUN}', r['groups'])
    c.check('الموظّف: حصّل ١٧٠ وإيصال ملغى', len(r['collectors']) == 1 and r['collectors'][0]['collectedMinor'] == 17000 and r['collectors'][0]['receipts'] == 3
            and r['collectors'][0]['reversed'] == 1, r['collectors'])
    d = r['discounts'][0]
    c.check('الخصم بالطالب والكورس والسبب ومين', d['student'] == 'كريم' and d['reason'] == 'أخوات' and d['amountMinor'] == 2000 and d['by'] and d['group'] == f'السبت {RUN}', d)

    past = am(REPORT, {'i': {'from': '2020-01-01', 'to': '2020-01-31'}})['tuitionReport']
    c.check('فترة قديمة = صفر', past['totals']['collectedMinor'] == 0 and past['totals']['rate'] is None and past['months'] == ['2020-01'], past['totals'])

    SAVE_ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }'
    role = am(SAVE_ROLE, {'i': {'title': 'e2e استقبال', 'actions': ['PLATFORM_TUITION_COLLECT']}})['saveTeamRole']['role']
    mail = 'e2e-report-clerk@example.com'
    clerk = email_staff(mail, 'E2E Report Clerk')
    link = am('mutation($i: ApiInviteMemberInput!){ inviteTeamMember(input:$i){ link } }', {'i': {'identifier': mail, 'role': role['_id']}})['inviteTeamMember']['link']
    must('mutation($i: ApiInvitationRefInput!){ acceptTeamInvitation(input:$i){ platform } }', {'i': {'token': link.rsplit('/invite/', 1)[1]}}, clerk)
    c.check('«التحصيل» لوحدها مابتفتحش التقرير', q(REPORT, None, clerk, A)[1] is not None)
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=owner, platform=A)[1] is None)

sys.exit(c.done())

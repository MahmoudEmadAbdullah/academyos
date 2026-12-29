import datetime
import secrets
import sys

from lib import Checks, email_staff, must, q, staff_token

c = Checks()
owner = staff_token()
RUN = secrets.token_hex(3)
A = f'e2e-tuition-{RUN}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Tuition', 'subdomain': A}}, owner)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)

CHARGE = '_id kind month amountMinor discountMinor paidMinor remainingMinor state joinedOn course { name } group { name }'
STUDENT = 'query($s: ID!){ tuitionStudent(student:$s){ currency month dueMinor charges { ' + CHARGE + ' } payments { _id receiptNo amountMinor reversedAt lines { label amountMinor } } } }'
PRICE = 'mutation($i: ApiTuitionPriceInput!){ saveTuitionPrice(input:$i){ price { _id kind amountMinor course { name } group { name } } } }'
COLLECT = 'mutation($i: ApiCollectTuitionInput!){ collectTuition(input:$i){ payment { _id receiptNo amountMinor lines { label amountMinor } } } }'
DISCOUNT = 'mutation($c: ID!, $d: Int!, $r: String){ setTuitionDiscount(charge:$c, discountMinor:$d, reason:$r){ success } }'
REVERSE = 'mutation($p: ID!, $r: String!){ reverseTuitionPayment(payment:$p, reason:$r){ success } }'
SET = 'mutation($s: ID!, $st: [ID!]!, $v: ApiAttendanceStatus!){ setAttendance(session:$s, students:$st, status:$v){ count } }'


def err_text(result):
    return str(result[1] or '')


def session(title, starts, course, group):
    am('mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }',
       {'i': {'title': title, 'course': course, 'group': group, 'startsAt': starts.isoformat(), 'durationMin': 60, 'mode': 'IN_PERSON', 'place': 'قاعة ١', 'remind': False}})
    rows = am('query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }',
              {'f': (starts - datetime.timedelta(minutes=1)).isoformat(), 't': (starts + datetime.timedelta(minutes=1)).isoformat()})['classSessions']['sessions']
    return next(row['_id'] for row in rows if row['title'] == title)


def student(sid):
    return am(STUDENT, {'s': sid})['tuitionStudent']


try:
    currencies = am('query{ currencies { data { _id currencyCode } } }')['currencies']['data']
    egp = next(row['_id'] for row in currencies if row['currencyCode'].upper() == 'EGP')
    am('mutation($i: ApiUpdatePlatformInput!){ updatePlatform(input:$i){ success } }', {'i': {'currency': egp}})

    create = 'mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id } } }'
    phy = am(create, {'i': {'title': f'فيزياء {RUN}'}})['createCourse']['course']['_id']
    chem = am(create, {'i': {'title': f'كيمياء {RUN}'}})['createCourse']['course']['_id']
    am('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': f'السبت {RUN}'}})
    group = next(g['_id'] for g in am('query{ studentGroups { groups { _id name } } }')['studentGroups']['groups'] if g['name'] == f'السبت {RUN}')
    s1 = am('mutation($i: ApiAddStudentInput!){ addStudent(input:$i){ student } }', {'i': {'name': 'أحمد الرسوم', 'email': f'e2e-fee-1-{RUN}@example.com', 'group': group}})['addStudent']['student']
    s2 = am('mutation($i: ApiAddStudentInput!){ addStudent(input:$i){ student } }', {'i': {'name': 'بسمة الرسوم', 'email': f'e2e-fee-2-{RUN}@example.com', 'group': group}})['addStudent']['student']

    zero = a(PRICE, {'i': {'course': phy, 'kind': 'MONTHLY', 'amountMinor': 0}})
    c.check('سعر صفر مرفوض', zero[1] is not None)
    am(PRICE, {'i': {'course': phy, 'kind': 'MONTHLY', 'amountMinor': 5000}})
    price = am(PRICE, {'i': {'course': phy, 'kind': 'MONTHLY', 'amountMinor': 10000}})['saveTuitionPrice']['price']
    listed = am('query{ tuitionPrices { currency prices { _id amountMinor } } }')['tuitionPrices']
    c.check('الحفظ upsert — سعر واحد للكورس بآخر قيمة', len(listed['prices']) == 1 and listed['prices'][0]['amountMinor'] == 10000 and listed['currency'], listed)

    now = datetime.datetime.now(datetime.timezone.utc)
    session('فيزياء السبت', now + datetime.timedelta(minutes=20), phy, group)
    view = student(s1)
    monthly = [ch for ch in view['charges'] if ch['kind'] == 'MONTHLY']
    c.check('مطلوب شهري واحد بالسعر للكورس والمجموعة', len(monthly) == 1 and monthly[0]['amountMinor'] == 10000 and monthly[0]['group']['name'] == f'السبت {RUN}', view['charges'])
    charge = monthly[0]
    mid = datetime.date.today().day > 1
    if mid:
        c.check('انضمّ النهارده = مستنّي قرار الإدارة', charge['state'] == 'decision' and charge['joinedOn'], charge)
        blocked = a(COLLECT, {'i': {'student': s1, 'allocations': [{'charge': charge['_id'], 'amountMinor': 1000}], 'idempotencyKey': f'k0-{RUN}'}})
        c.check('التحصيل قبل القرار مرفوض', 'الإدارة' in err_text(blocked), err_text(blocked)[:80])
        am(DISCOUNT, {'c': charge['_id'], 'd': 0, 'r': None})
        charge = next(ch for ch in student(s1)['charges'] if ch['_id'] == charge['_id'])
        c.check('قرار «كامل» بيفتحه', charge['state'] == 'due' and charge['remainingMinor'] == 10000, charge)

    first = am(COLLECT, {'i': {'student': s1, 'allocations': [{'charge': charge['_id'], 'amountMinor': 4000}], 'idempotencyKey': f'k1-{RUN}'}})['collectTuition']['payment']
    again = am(COLLECT, {'i': {'student': s1, 'allocations': [{'charge': charge['_id'], 'amountMinor': 4000}], 'idempotencyKey': f'k1-{RUN}'}})['collectTuition']['payment']
    c.check('نفس المفتاح = نفس الإيصال', first['_id'] == again['_id'] and first['receiptNo'] == 1, (first, again))
    c.check('سطر الإيصال بالكورس والمجموعة', first['lines'][0]['amountMinor'] == 4000 and f'فيزياء {RUN}' in first['lines'][0]['label'], first)
    over = a(COLLECT, {'i': {'student': s1, 'allocations': [{'charge': charge['_id'], 'amountMinor': 7000}], 'idempotencyKey': f'k2-{RUN}'}})
    c.check('أكتر من الباقي مرفوض', over[1] is not None, err_text(over)[:80])
    other = a(COLLECT, {'i': {'student': s2, 'allocations': [{'charge': charge['_id'], 'amountMinor': 1000}], 'idempotencyKey': f'k3-{RUN}'}})
    c.check('مطلوب طالب تاني بإيصال طالب مرفوض', other[1] is not None)
    second = am(COLLECT, {'i': {'student': s1, 'allocations': [{'charge': charge['_id'], 'amountMinor': 6000}], 'idempotencyKey': f'k4-{RUN}'}})['collectTuition']['payment']
    view = student(s1)
    charge = next(ch for ch in view['charges'] if ch['_id'] == charge['_id'])
    c.check('الباقي اتقفل وإيصال مسلسل', charge['state'] == 'paid' and second['receiptNo'] == 2 and view['dueMinor'] == 0, (charge, second))

    below = a(DISCOUNT, {'c': charge['_id'], 'd': 2000, 'r': 'أخوات'})
    c.check('خصم تحت المدفوع مرفوض', 'دُفع' in err_text(below), err_text(below)[:80])
    no_reason = a(REVERSE, {'p': second['_id'], 'r': ' '})
    c.check('إلغاء إيصال من غير سبب مرفوض', no_reason[1] is not None)
    am(REVERSE, {'p': second['_id'], 'r': 'خطأ في المبلغ'})
    view = student(s1)
    charge = next(ch for ch in view['charges'] if ch['_id'] == charge['_id'])
    rev = next(p for p in view['payments'] if p['_id'] == second['_id'])
    c.check('الإلغاء رجّع المطلوب والإيصال فاضل ظاهر', charge['state'] == 'partial' and charge['remainingMinor'] == 6000 and rev['reversedAt'], (charge, rev))
    twice = a(REVERSE, {'p': second['_id'], 'r': 'تاني'})
    c.check('الإيصال الملغى مايتلغاش تاني', twice[1] is not None)
    c.check('فتح الطالب تاني مابيكرّرش الشهري', len([ch for ch in student(s1)['charges'] if ch['kind'] == 'MONTHLY']) == 1)

    discounted = am(DISCOUNT, {'c': charge['_id'], 'd': 2000, 'r': 'أخوات'})
    charge = next(ch for ch in student(s1)['charges'] if ch['_id'] == charge['_id'])
    c.check('خصم بسبب بينزّل الباقي', charge['discountMinor'] == 2000 and charge['remainingMinor'] == 4000, charge)

    am(PRICE, {'i': {'course': chem, 'kind': 'SESSION', 'amountMinor': 3000}})
    live = session('كيمياء الآن', datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=10), chem, group)
    am(SET, {'s': live, 'st': [s1], 'v': 'PRESENT'})
    am(SET, {'s': live, 'st': [s2], 'v': 'ABSENT'})
    per1 = [ch for ch in student(s1)['charges'] if ch['kind'] == 'SESSION']
    per2 = [ch for ch in student(s2)['charges'] if ch['kind'] == 'SESSION']
    c.check('الحاضر عليه الحصّة والغائب لأ', len(per1) == 1 and per1[0]['amountMinor'] == 3000 and not per2, (per1, per2))

    SEARCH = 'query($s: String!){ tuitionSearch(search:$s){ students { _id name code } } }'
    by_name = am(SEARCH, {'s': 'بسمة'})['tuitionSearch']['students']
    c.check('البحث بالاسم', [row['_id'] for row in by_name] == [s2], by_name)
    code1 = am('query($s: ID!){ tuitionStudent(student:$s){ student { code } } }', {'s': s1})['tuitionStudent']['student']['code']
    by_code = am(SEARCH, {'s': code1})['tuitionSearch']['students'] if code1 else []
    c.check('البحث برقم الطالب بالظبط', code1 and [row['_id'] for row in by_code] == [s1], (code1, by_code))

    SAVE_ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }'
    role = am(SAVE_ROLE, {'i': {'title': 'e2e استقبال', 'actions': ['PLATFORM_TUITION_COLLECT']}})['saveTeamRole']['role']
    clerk_email = 'e2e-tuition-clerk@example.com'
    clerk = email_staff(clerk_email, 'E2E Clerk')
    link = am('mutation($i: ApiInviteMemberInput!){ inviteTeamMember(input:$i){ link } }', {'i': {'identifier': clerk_email, 'role': role['_id']}})['inviteTeamMember']['link']
    must('mutation($i: ApiInvitationRefInput!){ acceptTeamInvitation(input:$i){ platform } }', {'i': {'token': link.rsplit('/invite/', 1)[1]}}, clerk)
    k = lambda query, variables=None: q(query, variables, clerk, A)
    c.check('الاستقبال: البحث وبطاقة الطالب', k(SEARCH, {'s': 'أحمد'})[1] is None and k(STUDENT, {'s': s1})[1] is None, (k(SEARCH, {'s': 'أحمد'})[1], k(STUDENT, {'s': s1})[1]))
    c.check('الاستقبال مابيخصمش', k(DISCOUNT, {'c': charge['_id'], 'd': 1000, 'r': 'x'})[1] is not None)
    c.check('الاستقبال مابيلغيش إيصال', k(REVERSE, {'p': first['_id'], 'r': 'x'})[1] is not None)
    c.check('الاستقبال مابيشوفش الأسعار', k('query{ tuitionPrices { prices { _id } } }')[1] is not None)
    am(SAVE_ROLE, {'i': {'role': role['_id'], 'title': 'e2e استقبال', 'actions': ['PLATFORM_TUITION_MANAGE']}})
    courses_r = k('query{ platformCourses(input:{ limit: 100 }){ data { _id } } }')
    groups_r = k('query{ studentGroups { groups { _id } } }')
    c.check('التسعير بيقرا الكورسات والمجموعات', courses_r[1] is None and groups_r[1] is None, (courses_r[1], groups_r[1]))
    c.check('التسعير بيجيب التحصيل معاه', k(STUDENT, {'s': s1})[1] is None)
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=owner, platform=A)[1] is None)

sys.exit(c.done())

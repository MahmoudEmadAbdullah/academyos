import datetime
import secrets
import sys
import uuid

from lib import Checks, email_staff, must, q, staff_token

c = Checks()
owner = staff_token()
RUN = secrets.token_hex(3)
A = f'e2e-cash-{RUN}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Cash', 'subdomain': A}}, owner)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)

STUDENT = 'query($s: ID!){ tuitionStudent(student:$s){ charges { _id state remainingMinor } payments { _id closed reversedAt } } }'
COLLECT = 'mutation($i: ApiCollectTuitionInput!){ collectTuition(input:$i){ payment { _id receiptNo } } }'
REVERSE = 'mutation($p: ID!, $r: String!){ reverseTuitionPayment(payment:$p, reason:$r){ success } }'
DRAWER = 'query{ tuitionCashDrawer { currency receipts reversed expectedMinor payments { _id receiptNo studentName } } }'
CLOSE = ('mutation($i: ApiCloseTuitionCashInput!){ closeTuitionCash(input:$i){ close { _id closeNo status receipts reversed expectedMinor '
         'countedMinor diffMinor note collector actionable denominations { valueMinor count } } payments { _id } } }')
CLOSES = ('query($i: ApiTuitionCashClosesInput){ tuitionCashCloses(input:$i){ manager overview { pending monthDiffMinor } '
          'openDrawers { collector name receipts expectedMinor } closes { _id closeNo status collector diffMinor actionable } } }')
DETAIL = 'query($id: ID!){ tuitionCashClose(id:$id){ close { status receipts } payments { _id } studentNames } }'
CONFIRM = 'mutation($id: ID!, $n: String){ confirmTuitionCashClose(id:$id, note:$n){ close { status confirmedBy } } }'
REOPEN = 'mutation($id: ID!, $r: String!){ reopenTuitionCashClose(id:$id, reason:$r){ success } }'


def err(result):
    return str(result[1] or '')


def close(run, counted, seen, note=None, key=None, denominations=None):
    data, error = run(CLOSE, {'i': {'countedMinor': counted, 'expectedSeenMinor': seen, 'note': note, 'denominations': denominations,
                                    'idempotencyKey': key or str(uuid.uuid4())}})
    return (data or {}).get('closeTuitionCash'), error


def collect(run, student, charge, amount):
    return run(COLLECT, {'i': {'student': student, 'allocations': [{'charge': charge, 'amountMinor': amount}], 'idempotencyKey': str(uuid.uuid4())}})


try:
    currencies = am('query{ currencies { data { _id currencyCode } } }')['currencies']['data']
    am('mutation($i: ApiUpdatePlatformInput!){ updatePlatform(input:$i){ success } }',
       {'i': {'currency': next(row['_id'] for row in currencies if row['currencyCode'].upper() == 'EGP')}})
    course = am('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id } } }', {'i': {'title': f'فيزياء {RUN}'}})['createCourse']['course']['_id']
    am('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': f'السبت {RUN}'}})
    group = next(g['_id'] for g in am('query{ studentGroups { groups { _id name } } }')['studentGroups']['groups'] if g['name'] == f'السبت {RUN}')
    student = am('mutation($i: ApiAddStudentInput!){ addStudent(input:$i){ student } }', {'i': {'name': 'طالب الخزنة', 'email': f'e2e-cash-{RUN}@example.com', 'group': group}})['addStudent']['student']
    am('mutation($i: ApiTuitionPriceInput!){ saveTuitionPrice(input:$i){ success } }', {'i': {'course': course, 'kind': 'MONTHLY', 'amountMinor': 10000}})
    starts = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=30)
    am('mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }',
       {'i': {'title': 'حصّة', 'course': course, 'group': group, 'startsAt': starts.isoformat(), 'durationMin': 60, 'mode': 'IN_PERSON', 'place': 'قاعة', 'remind': False}})
    charge = am(STUDENT, {'s': student})['tuitionStudent']['charges'][0]
    if charge['state'] == 'decision':
        am('mutation($c: ID!){ setTuitionDiscount(charge:$c, discountMinor:0){ success } }', {'c': charge['_id']})
    charge = charge['_id']

    p1 = collect(a, student, charge, 4000)[0]['collectTuition']['payment']
    p2 = collect(a, student, charge, 3000)[0]['collectTuition']['payment']
    p3 = collect(a, student, charge, 1000)[0]['collectTuition']['payment']
    am(REVERSE, {'p': p3['_id'], 'r': 'خطأ'})
    drawer = am(DRAWER)['tuitionCashDrawer']
    c.check('الدرج: ٣ إيصالات وواحد ملغى والمتوقّع من غير الملغى', drawer['receipts'] == 3 and drawer['reversed'] == 1 and drawer['expectedMinor'] == 7000, drawer)
    c.check('اسم الطالب في الدرج', drawer['payments'][0]['studentName'] == 'طالب الخزنة')

    stale, error = close(a, 7000, 6000, note='x')
    c.check('المتوقّع اتغيّر = مرفوض', 'TUITION_DRAWER_CHANGED' in error or 'تغيّرت' in error, error[:90])
    c.check('والإيصالات فاضلة في الدرج', am(DRAWER)['tuitionCashDrawer']['receipts'] == 3)
    _, error = close(a, 6500, 7000)
    c.check('الفرق من غير سبب مرفوض', 'سبب' in error, error[:90])
    _, error = close(a, 7000, 7000, denominations=[{'valueMinor': 5000, 'count': 1}])
    c.check('الفئات لازم مجموعها = المعدود', 'الفئات' in error, error[:90])
    key = str(uuid.uuid4())
    first, error = close(a, 6500, 7000, note='عجز خمسة جنيه', key=key, denominations=[{'valueMinor': 5000, 'count': 1}, {'valueMinor': 1000, 'count': 1}, {'valueMinor': 500, 'count': 1}])
    first = first['close'] if first else None
    c.check('التقفيلة رقم ١ بالعجز والفئات', first and first['closeNo'] == 1 and first['diffMinor'] == -500 and first['receipts'] == 3
            and first['status'] == 'SUBMITTED' and len(first['denominations']) == 3, (first, error))
    again, _ = close(a, 6500, 7000, note='عجز خمسة جنيه', key=key)
    c.check('نفس المفتاح = نفس التقفيلة', again and again['close']['_id'] == first['_id'])
    c.check('الدرج فضي', am(DRAWER)['tuitionCashDrawer']['receipts'] == 0)
    _, error = close(a, 0, 0)
    c.check('الدرج الفاضي مالوش تقفيل', 'لا توجد إيصالات' in error, error[:90])
    paid = am(STUDENT, {'s': student})['tuitionStudent']['payments']
    c.check('الإيصال بيقول إنه مقفول', all(row['closed'] for row in paid), paid)
    blocked = a(REVERSE, {'p': p1['_id'], 'r': 'غلط'})
    c.check('الإيصال المقفول مابيتلغاش', 'تقفيلة' in err(blocked), err(blocked)[:90])

    c.check('إعادة الفتح من غير سبب مرفوضة', a(REOPEN, {'id': first['_id'], 'r': ' '})[1] is not None)
    am(REOPEN, {'id': first['_id'], 'r': 'إيصال لازم يتلغي'})
    c.check('الإيصالات رجعت للدرج', am(DRAWER)['tuitionCashDrawer']['receipts'] == 3)
    detail = am(DETAIL, {'id': first['_id']})['tuitionCashClose']
    c.check('التقفيلة فاضلة في السجلّ بإيصالاتها', detail['close']['status'] == 'REOPENED' and len(detail['payments']) == 3 and detail['studentNames'][0] == 'طالب الخزنة', detail)
    am(REVERSE, {'p': p2['_id'], 'r': 'تحصيل مكرّر'})
    second, error = close(a, 4000, 4000)
    second = second['close'] if second else None
    c.check('التقفيل تاني رقمه ٢ (مفيش فجوة بعد الرفض)', second and second['closeNo'] == 2 and second['diffMinor'] == 0 and second['reversed'] == 2, (second, error))
    c.check('المالك يقدر يأكّد تقفيلته', second['actionable'])

    SAVE_ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }'
    role = am(SAVE_ROLE, {'i': {'title': 'e2e استقبال', 'actions': ['PLATFORM_TUITION_COLLECT']}})['saveTeamRole']['role']
    clerk_email = 'e2e-cash-clerk@example.com'
    clerk = email_staff(clerk_email, 'E2E Cash Clerk')
    link = am('mutation($i: ApiInviteMemberInput!){ inviteTeamMember(input:$i){ link } }', {'i': {'identifier': clerk_email, 'role': role['_id']}})['inviteTeamMember']['link']
    must('mutation($i: ApiInvitationRefInput!){ acceptTeamInvitation(input:$i){ platform } }', {'i': {'token': link.rsplit('/invite/', 1)[1]}}, clerk)
    k = lambda query, variables=None: q(query, variables, clerk, A)
    collect(k, student, charge, 2000)
    boss = am(CLOSES)['tuitionCashCloses']
    held = [row for row in boss['openDrawers'] if row['name'] == 'E2E Cash Clerk']
    c.check('المدير شايف درج الموظّف «في الأدراج الآن»', held and held[0]['expectedMinor'] == 2000 and held[0]['receipts'] == 1, boss['openDrawers'])
    mine, error = close(k, 2000, 2000)
    mine = mine['close'] if mine else None
    c.check('الموظّف قفل درجه', mine and mine['closeNo'] == 3 and mine['collector'] == 'E2E Cash Clerk' and not mine['actionable'], (mine, error))
    seen = k(CLOSES)[0]['tuitionCashCloses']
    c.check('الموظّف بيشوف تقفيلاته بس ومن غير أرقام المدير', not seen['manager'] and seen['overview'] is None and [row['_id'] for row in seen['closes']] == [mine['_id']], seen)
    c.check('الموظّف مابيشوفش تقفيلة غيره', k(DETAIL, {'id': second['_id']})[1] is not None)
    c.check('الموظّف مابيأكّدش', k(CONFIRM, {'id': mine['_id']})[1] is not None)

    am(SAVE_ROLE, {'i': {'role': role['_id'], 'title': 'e2e استقبال', 'actions': ['PLATFORM_TUITION_MANAGE']}})
    self_ok = k(CONFIRM, {'id': mine['_id']})
    c.check('المدير مابيأكّدش تقفيلته', 'تقفيلة خزنتك' in err(self_ok), err(self_ok)[:90])
    c.check('المدير بيأكّد تقفيلة غيره', k(CONFIRM, {'id': second['_id'], 'n': 'استلمت'})[0]['confirmTuitionCashClose']['close']['status'] == 'CONFIRMED')
    done = am(CONFIRM, {'id': mine['_id']})['confirmTuitionCashClose']['close']
    c.check('المالك أكّد تقفيلة الموظّف', done['status'] == 'CONFIRMED' and done['confirmedBy'])
    final = a(REOPEN, {'id': mine['_id'], 'r': 'x'})
    c.check('المؤكّدة نهائية', 'مؤكّدة' in err(final), err(final)[:90])
    over = am(CLOSES)['tuitionCashCloses']['overview']
    c.check('الأرقام: مفيش مستنّي، والمعاد فتحها برّه الفروق', over['pending'] == 0 and over['monthDiffMinor'] == 0, over)
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=owner, platform=A)[1] is None)

sys.exit(c.done())

import datetime
import secrets
import sys

from lib import Checks, email_staff, host_of, must, q, staff_token, student_token

c = Checks()
owner = staff_token()
RUN = secrets.token_hex(3)
A = f'e2e-subs-{RUN}'
B = f'e2e-subs-b-{RUN}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Subscriptions', 'subdomain': A}}, owner)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)

CHARGE = '_id kind month dueOn label subscription amountMinor discountMinor paidMinor remainingMinor state course { name } group { name }'
SUB = ('_id kind billing title state scope accessUntil paidUntil dueMinor discountPercent installments { dueOn amountMinor } '
       'freezes { from until reason } cancelledAt courses { title } group { name } charges { ' + CHARGE + ' }')
SUBS = 'query($s: ID!){ studentSubscriptions(student:$s){ currency graceDays subscriptions { ' + SUB + ' } } }'
CREATE = 'mutation($i: ApiCreateStudentSubscriptionInput!){ createStudentSubscription(input:$i){ ids message } }'
FREEZE = 'mutation($id: ID!, $i: ApiFreezeSubscriptionInput!){ freezeStudentSubscription(id:$id, input:$i){ ids } }'
COLLECT = 'mutation($i: ApiCollectTuitionInput!){ collectTuition(input:$i){ payment { _id receiptNo lines { label amountMinor } } } }'
GRANTS = 'query($s: ID!){ studentAccess(student:$s){ grants { source scope endsAt course { _id } courses { _id } } } }'
SETTINGS = 'mutation($i: ApiTuitionSettingsInput!){ saveTuitionSettings(input:$i){ settings { linkAccess graceDays sessionAccess } } }'


def subs(sid):
    return am(SUBS, {'s': sid})['studentSubscriptions']['subscriptions']


def one(sid, sub_id):
    return next(row for row in subs(sid) if row['_id'] == sub_id)


def parse(value):
    return datetime.datetime.fromisoformat(value.replace('Z', '+00:00')) if value else None


def month_add(month, n):
    year, mon = map(int, month.split('-'))
    total = year * 12 + mon - 1 + n
    return f'{total // 12:04d}-{total % 12 + 1:02d}'


try:
    currencies = am('query{ currencies { data { _id currencyCode } } }')['currencies']['data']
    egp = next(row['_id'] for row in currencies if row['currencyCode'].upper() == 'EGP')
    am('mutation($i: ApiUpdatePlatformInput!){ updatePlatform(input:$i){ success } }', {'i': {'currency': egp}})

    create = 'mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }'
    phy = am(create, {'i': {'title': f'فيزياء {RUN}'}})['createCourse']['course']['_id']
    chem = am(create, {'i': {'title': f'كيمياء {RUN}'}})['createCourse']['course']['_id']
    am('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': f'السبت {RUN}'}})
    group = next(g['_id'] for g in am('query{ studentGroups { groups { _id name } } }')['studentGroups']['groups'] if g['name'] == f'السبت {RUN}')
    add = 'mutation($i: ApiAddStudentInput!){ addStudent(input:$i){ student } }'
    s1_email = f'e2e-sub-1-{RUN}@example.com'
    s1 = am(add, {'i': {'name': 'سارة الاشتراك', 'email': s1_email}})['addStudent']['student']
    s2 = am(add, {'i': {'name': 'عمر المجموعة', 'email': f'e2e-sub-2-{RUN}@example.com'}})['addStudent']['student']

    settings = am('query{ tuitionSettings { settings { linkAccess graceDays sessionAccess } } }')['tuitionSettings']['settings']
    c.check('الإعداد الافتراضي: الربط مقفول، ٧ أيام، طول ما مفيش متأخّرات', settings == {'linkAccess': False, 'graceDays': 7, 'sessionAccess': 'CLEAR'}, settings)

    monthly = {'students': [s1], 'billing': 'MONTHLY', 'courses': [phy, chem], 'priceMinor': 30000, 'discountPercent': 20}
    c.check('خصم من غير سبب مرفوض', a(CREATE, {'i': monthly})[1] is not None)
    c.check('شهري من غير كورسات مرفوض', a(CREATE, {'i': {**monthly, 'courses': [], 'discountReason': 'أخ'}})[1] is not None)
    m_id = am(CREATE, {'i': {**monthly, 'discountReason': 'أخ في السنتر', 'title': f'الشهر {RUN}'}})['createStudentSubscription']['ids'][0]
    row = one(s1, m_id)
    charge = row['charges'][0] if row['charges'] else None
    c.check('مطلوب الشهر الأول بخصم ٢٠٪', charge and charge['amountMinor'] == 30000 and charge['discountMinor'] == 6000 and charge['remainingMinor'] == 24000 and charge['label'] == f'الشهر {RUN}', row['charges'])
    c.check('الحالة قبل الدفع «في المهلة» والوصول لحد البداية + ٧ أيام', row['state'] == 'grace' and parse(row['accessUntil']) - datetime.datetime.now(datetime.timezone.utc) < datetime.timedelta(days=7.1), row)
    grants = am(GRANTS, {'s': s1})['studentAccess']['grants']
    sub_grant = [g for g in grants if g['source'] == 'SUBSCRIPTION']
    c.check('تصريح SUBSCRIPTION بالكورسين', len(sub_grant) == 1 and sub_grant[0]['scope'] == 'COURSES' and len(sub_grant[0]['courses']) == 2, grants)

    pay = am(COLLECT, {'i': {'student': s1, 'allocations': [{'charge': charge['_id'], 'amountMinor': 24000}], 'idempotencyKey': f'k-{RUN}-1'}})['collectTuition']['payment']
    c.check('سطر الإيصال باسم الاشتراك', pay['lines'][0]['label'] == f'الشهر {RUN}', pay)
    row = one(s1, m_id)
    until = parse(row['accessUntil'])
    c.check('بعد الدفع: ساري، والوصول لآخر الشهر + المهلة', row['state'] == 'active' and row['dueMinor'] == 0 and until - parse(row['paidUntil']) == datetime.timedelta(days=7), row)
    grant = next(g for g in am(GRANTS, {'s': s1})['studentAccess']['grants'] if g['source'] == 'SUBSCRIPTION')
    c.check('التصريح اتمدّ مع الدفع', parse(grant['endsAt']) == until, (grant, row['accessUntil']))

    this_month = datetime.datetime.now(datetime.timezone.utc).astimezone(datetime.timezone(datetime.timedelta(hours=2))).strftime('%Y-%m')
    c.check('تجميد شهر فات مرفوض', a(FREEZE, {'id': m_id, 'i': {'from': month_add(this_month, -1), 'until': month_add(this_month, -1), 'reason': 'سفر'}})[1] is not None)
    c.check('تجميد من غير سبب مرفوض', a(FREEZE, {'id': m_id, 'i': {'from': month_add(this_month, 1), 'until': month_add(this_month, 1), 'reason': ' '}})[1] is not None)
    am(FREEZE, {'id': m_id, 'i': {'from': month_add(this_month, 1), 'until': month_add(this_month, 2), 'reason': 'سفر'}})
    c.check('تجميد متداخل مرفوض', a(FREEZE, {'id': m_id, 'i': {'from': month_add(this_month, 2), 'until': month_add(this_month, 2), 'reason': 'سفر'}})[1] is not None)
    row = one(s1, m_id)
    c.check('الشهور المجمّدة مغطّاة: «مدفوع لحد» اتمدّ شهرين', parse(row['paidUntil']) > until and len(row['freezes']) == 1, row)
    am('mutation($id: ID!){ unfreezeStudentSubscription(id:$id){ ids } }', {'id': m_id})
    c.check('فكّ التجميد القادم', one(s1, m_id)['freezes'] == [], one(s1, m_id)['freezes'])

    today = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=2))).date()
    end = today + datetime.timedelta(days=120)
    once = {'students': [s1], 'billing': 'ONCE', 'courses': [phy], 'priceMinor': 90000, 'endsOn': end.isoformat(),
            'installments': [{'dueOn': today.isoformat(), 'amountMinor': 30000}, {'dueOn': (today + datetime.timedelta(days=30)).isoformat(), 'amountMinor': 50000}]}
    c.check('دفعات مجموعها غير السعر مرفوضة', a(CREATE, {'i': once})[1] is not None)
    once['installments'][1]['amountMinor'] = 60000
    o_id = am(CREATE, {'i': once})['createStudentSubscription']['ids'][0]
    row = one(s1, o_id)
    c.check('مطلوب لكل دفعة بميعادها', sorted((ch['dueOn'], ch['amountMinor'], ch['kind']) for ch in row['charges']) == [(today.isoformat(), 30000, 'ONCE'), ((today + datetime.timedelta(days=30)).isoformat(), 60000, 'ONCE')], row['charges'])
    c.check('الدفعة الأولى ماتسدّدتش: الوصول لميعادها + المهلة', parse(row['accessUntil']).date() <= today + datetime.timedelta(days=8), row)
    c.check('الدائم بتاريخ انتهاء مرفوض', a(CREATE, {'i': {'students': [s1], 'billing': 'FOREVER', 'courses': [phy], 'priceMinor': 1000, 'endsOn': end.isoformat()}})[1] is not None)

    free = {'students': [s1], 'billing': 'FREE', 'allCourses': True, 'endsOn': (today + datetime.timedelta(days=10)).isoformat()}
    c.check('المجاني من غير سبب مرفوض', a(CREATE, {'i': free})[1] is not None)
    f_id = am(CREATE, {'i': {**free, 'note': 'ابن موظّف'}})['createStudentSubscription']['ids'][0]
    row = one(s1, f_id)
    c.check('المجاني لكل الكورسات لحد آخر يوم', row['scope'] == 'ALL' and row['state'] == 'active' and row['charges'] == [], row)

    c.check('الإلغاء من غير سبب مرفوض', a('mutation($id: ID!){ cancelStudentSubscription(id:$id, reason:" "){ ids } }', {'id': o_id})[1] is not None)
    am('mutation($id: ID!){ cancelStudentSubscription(id:$id, reason:"انسحب"){ ids } }', {'id': o_id})
    row = one(s1, o_id)
    second = next(ch for ch in row['charges'] if ch['dueOn'] != today.isoformat())
    c.check('الإلغاء: ملغى، والدفعة القادمة اتعفت', row['state'] == 'cancelled' and second['state'] == 'waived', row)
    c.check('إلغاء مرّتين مرفوض', a('mutation($id: ID!){ cancelStudentSubscription(id:$id, reason:"تاني"){ ids } }', {'id': o_id})[1] is not None)
    c.check('تعديل الملغى مرفوض', a('mutation($id: ID!, $i: ApiUpdateStudentSubscriptionInput!){ updateStudentSubscription(id:$id, input:$i){ ids } }', {'id': o_id, 'i': {'title': 'x'}})[1] is not None)

    am('mutation($i: ApiTuitionPriceInput!){ saveTuitionPrice(input:$i){ success } }', {'i': {'course': phy, 'kind': 'MONTHLY', 'amountMinor': 20000}})
    starts = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0) + datetime.timedelta(days=1)
    if starts.astimezone(datetime.timezone(datetime.timedelta(hours=2))).strftime('%Y-%m') != this_month:
        starts = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0) - datetime.timedelta(hours=3)
    am('mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }',
       {'i': {'title': f'حصّة {RUN}', 'course': phy, 'group': group, 'startsAt': starts.isoformat(), 'durationMin': 60, 'mode': 'IN_PERSON', 'place': 'قاعة', 'remind': False}})
    g_id = am(CREATE, {'i': {'students': [s2], 'billing': 'GROUP', 'group': group, 'discountPercent': 50, 'discountReason': 'يتيم'}})['createStudentSubscription']['ids'][0]
    row = one(s2, g_id)
    g_charge = next((ch for ch in row['charges'] if ch['kind'] == 'MONTHLY'), None)
    c.check('اشتراك المجموعة: الطالب اتضاف ومطلوب السنتر بخصمه الدائم', row['group'] and g_charge and g_charge['discountMinor'] == 10000, row)
    again = am(CREATE, {'i': {'students': [s2], 'billing': 'GROUP', 'group': group}})['createStudentSubscription']['ids'][0]
    c.check('نفس المجموعة مرّتين = نفس الاشتراك', again == g_id)

    am(SETTINGS, {'i': {'linkAccess': True}})
    tuition = [g for g in am(GRANTS, {'s': s2})['studentAccess']['grants'] if g['source'] == 'TUITION']
    c.check('الربط بالدفع: تصريح TUITION للكورس المسعّر', len(tuition) == 1 and tuition[0]['course']['_id'] == phy and tuition[0]['endsAt'], tuition)
    am(SETTINGS, {'i': {'linkAccess': False}})
    tuition = [g for g in am(GRANTS, {'s': s2})['studentAccess']['grants'] if g['source'] == 'TUITION']
    c.check('قفل الربط بيلغي التصريح', tuition == [], tuition)
    c.check('مهلة أكبر من ٦٠ يومًا مرفوضة', a(SETTINGS, {'i': {'graceDays': 61}})[1] is not None)

    listed = am('query{ platformSubscriptions { counts { total active overdue frozen } totalFiltered subscriptions { _id kind state studentName } } }')['platformSubscriptions']
    ids = {row['_id'] for row in listed['subscriptions']}
    c.check('القايمة فيها الشهري والمجاني والمجموعة ومن غير الملغى', {m_id, f_id, g_id} <= ids and o_id not in ids, listed['counts'])
    ended = am('query{ platformSubscriptions(input:{state:"ended"}) { subscriptions { _id } } }')['platformSubscriptions']['subscriptions']
    c.check('فلتر «انتهى» فيه الملغى', any(row['_id'] == o_id for row in ended))
    plans = am('query{ subscriptionPlans { graceDays centerPlans { course { name } kind amountMinor subscribers } sitePlans { _id } } }')['subscriptionPlans']
    c.check('خطط الاشتراك: سعر السنتر بعدّاد مشتركيه', any(p['amountMinor'] == 20000 and p['subscribers'] >= 1 for p in plans['centerPlans']), plans)

    token = student_token(host_of(A), phone=None, email=s1_email)
    mine = must('query($h: String!){ myStudentSubscriptions(host:$h){ subscriptions { _id kind title state accessUntil dueMinor } } }', {'h': host_of(A)}, token)['myStudentSubscriptions']['subscriptions']
    c.check('«اشتراكاتي»: الساري من غير الملغى', {m_id, f_id} <= {row['_id'] for row in mine} and o_id not in {row['_id'] for row in mine}, mine)

    SAVE_ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }'
    role = am(SAVE_ROLE, {'i': {'title': 'e2e استقبال', 'actions': ['PLATFORM_TUITION_COLLECT']}})['saveTeamRole']['role']
    clerk_email = f'e2e-subs-clerk-{RUN}@example.com'
    clerk = email_staff(clerk_email, 'E2E Clerk')
    link = am('mutation($i: ApiInviteMemberInput!){ inviteTeamMember(input:$i){ link } }', {'i': {'identifier': clerk_email, 'role': role['_id']}})['inviteTeamMember']['link']
    must('mutation($i: ApiInvitationRefInput!){ acceptTeamInvitation(input:$i){ platform } }', {'i': {'token': link.rsplit('/invite/', 1)[1]}}, clerk)
    k = lambda query, variables=None: q(query, variables, clerk, A)
    s3 = am(add, {'i': {'name': 'ليلى الاستقبال', 'email': f'e2e-sub-3-{RUN}@example.com'}})['addStudent']['student']
    c.check('الاستقبال: اشتراك مجموعة من غير خصم', k(CREATE, {'i': {'students': [s3], 'billing': 'GROUP', 'group': group}})[1] is None)
    c.check('الاستقبال: الخصم مرفوض', k(CREATE, {'i': {'students': [s3], 'billing': 'GROUP', 'group': group, 'discountPercent': 10, 'discountReason': 'x'}})[1] is not None)
    c.check('الاستقبال: المخصّص مرفوض', k(CREATE, {'i': {'students': [s3], 'billing': 'FREE', 'allCourses': True, 'note': 'x'}})[1] is not None)
    c.check('الاستقبال: الإعداد والتجميد مقفولين', k('query{ tuitionSettings { settings { linkAccess } } }')[1] is not None and k(FREEZE, {'id': m_id, 'i': {'from': month_add(this_month, 1), 'until': month_add(this_month, 1), 'reason': 'x'}})[1] is not None)
    c.check('الاستقبال بيشوف اشتراكات الطالب', k(SUBS, {'s': s1})[1] is None)

    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Subs B', 'subdomain': B}}, owner)
    other = q('mutation($id: ID!){ cancelStudentSubscription(id:$id, reason:"x"){ ids } }', {'id': m_id}, owner, B)
    c.check('منصّة تانية ماتقدرش تلغي اشتراك المنصّة الأولى', other[1] is not None and one(s1, m_id)['state'] == 'active', other)
    c.check('ومابتشوفش طلابها', not q(SUBS, {'s': s1}, owner, B)[0] or q(SUBS, {'s': s1}, owner, B)[0]['studentSubscriptions']['subscriptions'] == [])
finally:
    for sub in (A, B):
        result = q('mutation{ deletePlatform { success } }', token=owner, platform=sub)
        if sub == A:
            c.check('تنظيف: المنصّة اتمسحت', result[1] is None, result)

sys.exit(c.done())

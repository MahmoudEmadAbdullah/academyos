import datetime
import os
import sys
import time
import urllib.error
import urllib.request

from lib import API, Checks, e2e_platform, host_of, must, q, staff_token, student_id, student_token, upload_receipt

c = Checks()
token = staff_token()
A = e2e_platform(token)
B = 'e2e-courses-b'
HOST = host_of(A)
RUN = int(time.time()) % 10**7
CODE = f'E2E{RUN}'
created = {'courses': [], 'offers': [], 'installations': [], 'coupons': [], 'grants': [], 'media': []}
auto_before = None


def a(query, variables=None, platform=A):
    return q(query, variables, token, platform)


def iso(days):
    return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=days)).isoformat()


COUPON_FIELDS = '_id code kind value maxUses active usedCount discountMinor revenueMinor offers { _id title }'
SAVE_COUPON = f'mutation($i: ApiSaveCouponInput!){{ saveCoupon(input:$i){{ coupon {{ {COUPON_FIELDS} }} }} }}'
COUPONS = f'query{{ platformCoupons {{ currency coupons {{ {COUPON_FIELDS} }} }} }}'
PREVIEW = 'query($i: ApiPreviewCouponInput!){ previewCoupon(input:$i){ code discountMinor amountMinor } }'
CREATE = """mutation($i: ApiCreateOrderInput!){ createOrder(input:$i){
              order { _id code status snapshot { amountMinor discountMinor couponCode } } } }"""
PROOF = 'mutation($i: ApiSubmitPaymentProofInput!){ submitPaymentProof(input:$i){ order { status } } }'
APPROVE = 'mutation($o: ID!){ approveOrder(order:$o){ order { status } } }'
REFUND = 'mutation($o: ID!){ refundOrder(order:$o, reason:"e2e"){ order { status } } }'
SAVE_OFFER = 'mutation($i: ApiSaveOfferInput!){ saveOffer(input:$i){ offer { _id } } }'
GRANT = 'mutation($i: ApiGrantAccessInput!){ grantAccess(input:$i){ entitlement { _id } } }'
AT_RISK = """query($i: ApiAtRiskStudentsInput){ atRiskStudents(input:$i){ cooldownDays
               summary { total high neverStarted inactive expiring } pagination { totalItems }
               students { platformAccount contact { name email } reasons level daysInactive daysLeft progressPercent lastNudgeAt } } }"""
ABANDONED = """query{ abandonedCheckouts { autoRemind windowDays cooldownDays
                 summary { count amountMinor recoveredCount recoveredMinor currency }
                 checkouts { order code amountMinor expired method { name logo } contact { name } lastNudgeAt } } }"""
NUDGE_CHECKOUTS = 'mutation($i: ApiNudgeCheckoutsInput!){ nudgeCheckouts(input:$i){ message sent noEmail recent } }'
NUDGE_STUDENTS = 'mutation($i: ApiNudgeStudentsInput!){ nudgeStudents(input:$i){ message sent noEmail recent } }'
SETTINGS = 'mutation($i: ApiRetentionSettingsInput!){ saveRetentionSettings(input:$i){ checkoutAutoRemind } }'
HEATMAP = """query($l: ID!){ lessonHeatmap(lesson:$l){ data { durationSec viewers completed averagePercent endPercent sampled
               lesson { title } buckets { atSec viewers stopped } biggestDrop { atSec students } skipped { atSec students }
               checkpoints { atSec } } } }"""


def coupon(**fields):
    base = {'code': CODE, 'kind': 'PERCENT', 'value': 20}
    base.update(fields)
    data, err = a(SAVE_COUPON, {'i': base})
    if data and not fields.get('coupon'):
        created['coupons'].append(data['saveCoupon']['coupon']['_id'])
    return data, err


def find_coupon(coupon_id):
    return next(x for x in must(COUPONS, token=token, platform=A)['platformCoupons']['coupons'] if x['_id'] == coupon_id)


def new_course(title, lesson_kind='TEXT'):
    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': f'{title} {RUN}'}}, token, A)['createCourse']['course']
    created['courses'].append(course['_id'])
    lesson = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                  {'i': {'course': course['_id'], 'title': 'درس', 'kind': lesson_kind}}, token, A)['createLesson']['lessons'][0]['_id']
    return course, lesson


def publish(course_id, access):
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course_id, 'access': access}}, token, A)
    must('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course_id}, token, A)


try:
    currencies = must('query{ currencies { data { _id currencyCode } } }')['currencies']['data']
    egp = next(x['_id'] for x in currencies if x['currencyCode'].upper() == 'EGP')
    must('mutation($i: ApiUpdatePlatformInput!){ updatePlatform(input:$i){ success } }', {'i': {'currency': egp}}, token, A)

    course, lesson = new_course('Coupons E2E')
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }', {'i': {'lesson': lesson, 'body': 'محتوى'}}, token, A)
    publish(course['_id'], 'PAID')

    wallet = must('mutation{ installPaymentProvider(provider:WALLET){ installation { _id } } }', token=token, platform=A)['installPaymentProvider']['installation']['_id']
    created['installations'].append(wallet)
    must('mutation($i: ApiConfigurePaymentInput!){ configurePaymentInstallation(input:$i){ installation { configured } } }',
         {'i': {'installation': wallet, 'values': [{'key': 'walletName', 'value': 'فودافون كاش'},
                                                   {'key': 'number', 'value': '01055554444'}, {'key': 'accountName', 'value': 'أ. أحمد'}]}}, token, A)
    must('mutation($i: ID!){ setPaymentInstallationEnabled(installation:$i, enabled:true){ installation { enabled } } }', {'i': wallet}, token, A)

    offer = must(SAVE_OFFER, {'i': {'title': 'شهر', 'scope': 'COURSE', 'course': course['_id'], 'priceMinor': 25000, 'durationDays': 30}}, token, A)['saveOffer']['offer']['_id']
    other = must(SAVE_OFFER, {'i': {'title': 'سنة', 'scope': 'COURSE', 'course': course['_id'], 'priceMinor': 90000, 'durationDays': 365}}, token, A)['saveOffer']['offer']['_id']
    created['offers'] += [offer, other]

    s1 = student_token(HOST, email='e2e-ret-1@example.com')
    S2_EMAIL = f'e2e-ret-2-{int(time.time() // 86400) % 4}@example.com'
    s2 = student_token(HOST, phone='01087654321', email=S2_EMAIL)
    s2_id = student_id(HOST, s2)

    c.rejects('كود بمسافة وحروف عربية مرفوض', coupon(code='خصم ٢٠'))
    c.rejects('كود حرفين مرفوض', coupon(code='AB'))
    c.rejects('نسبة فوق ٩٥ مرفوضة', coupon(value=96))
    c.rejects('انتهاء قبل البدء مرفوض', coupon(startsAt=iso(5), endsAt=iso(2)))
    c.rejects('عرض مش موجود مرفوض', coupon(offers=['0' * 24]))

    data, err = coupon(code=f'  {CODE.lower()} ')
    main = (data or {}).get('saveCoupon', {}).get('coupon')
    c.check('كوبون ٢٠٪ اتعمل — والكود اتطبّع لحروف كبيرة', bool(main) and main['code'] == CODE and main['usedCount'] == 0, err or main)
    c.rejects('نفس الكود تاني مرفوض', coupon())
    c.check('بيظهر في قايمة المنصّة', any(x['_id'] == main['_id'] for x in must(COUPONS, token=token, platform=A)['platformCoupons']['coupons']))

    data, err = q(PREVIEW, {'i': {'host': HOST, 'offer': offer, 'code': f' {CODE.lower()}'}}, s1)
    view = (data or {}).get('previewCoupon')
    c.check('المعاينة: ٢٠٪ من ٢٥٠ = خصم ٥٠ والمطلوب ٢٠٠', bool(view) and view['discountMinor'] == 5000 and view['amountMinor'] == 20000, err or view)
    c.rejects('كود مش موجود مرفوض', q(PREVIEW, {'i': {'host': HOST, 'offer': offer, 'code': 'NOPE999'}}, s1))
    c.rejects('المعاينة من غير جلسة طالب مرفوضة', q(PREVIEW, {'i': {'host': HOST, 'offer': offer, 'code': CODE}}))

    only = coupon(code=f'ONLY{RUN}', kind='FIXED', value=5000, offers=[other])[0]['saveCoupon']['coupon']
    c.check('الكوبون المحدّد بعرض شايل اسمه', [x['title'] for x in only['offers']] == ['سنة'], only)
    c.rejects('كوبون لعرض تاني مايتطبّقش هنا', q(PREVIEW, {'i': {'host': HOST, 'offer': offer, 'code': only['code']}}, s1))
    data, err = q(PREVIEW, {'i': {'host': HOST, 'offer': other, 'code': only['code']}}, s1)
    c.check('وبيتطبّق على عرضه: ٩٠٠ − ٥٠ = ٨٥٠', not err and data['previewCoupon']['amountMinor'] == 85000, err or data)

    old = coupon(code=f'OLD{RUN}', endsAt=iso(-1))[0]['saveCoupon']['coupon']
    c.rejects('كوبون منتهٍ مرفوض', q(PREVIEW, {'i': {'host': HOST, 'offer': offer, 'code': old['code']}}, s1))
    soon = coupon(code=f'SOON{RUN}', startsAt=iso(2))[0]['saveCoupon']['coupon']
    c.rejects('كوبون لسه مابدأش مرفوض', q(PREVIEW, {'i': {'host': HOST, 'offer': offer, 'code': soon['code']}}, s1))
    big = coupon(code=f'BIG{RUN}', kind='FIXED', value=25000)[0]['saveCoupon']['coupon']
    c.rejects('خصم بياكل السعر كله مرفوض', q(PREVIEW, {'i': {'host': HOST, 'offer': offer, 'code': big['code']}}, s1))
    off = coupon(code=f'OFF{RUN}', active=False)[0]['saveCoupon']['coupon']
    c.rejects('كوبون موقوف مرفوض', q(PREVIEW, {'i': {'host': HOST, 'offer': offer, 'code': off['code']}}, s1))

    c.rejects('طلب بكود غلط مرفوض (مش بيتعمل بالسعر الكامل)',
              q(CREATE, {'i': {'host': HOST, 'offer': offer, 'method': wallet, 'coupon': 'NOPE999'}}, s1))
    data, err = q(CREATE, {'i': {'host': HOST, 'offer': offer, 'method': wallet, 'coupon': CODE}}, s1)
    order = (data or {}).get('createOrder', {}).get('order')
    c.check('الطلب بالمبلغ بعد الخصم، والكود والخصم في نسخته',
            bool(order) and order['snapshot'] == {'amountMinor': 20000, 'discountMinor': 5000, 'couponCode': CODE}, err or order)
    again = must(CREATE, {'i': {'host': HOST, 'offer': offer, 'method': wallet, 'coupon': CODE}}, s1)['createOrder']['order']
    c.check('نفس الطلب تاني بنفس الكود بيرجّع نفس الكود', again['code'] == order['code'], again)
    plain = must(CREATE, {'i': {'host': HOST, 'offer': offer, 'method': wallet}}, s1)['createOrder']['order']
    c.check('من غير كوبون طلب مختلف بالسعر الكامل',
            plain['code'] != order['code'] and plain['snapshot']['amountMinor'] == 25000 and plain['snapshot']['couponCode'] is None, plain)
    c.check('العدّاد لسه صفر قبل الدفع', find_coupon(main['_id'])['usedCount'] == 0)

    must(SAVE_COUPON, {'i': {'coupon': main['_id'], 'code': CODE, 'kind': 'PERCENT', 'value': 50}}, token, A)
    again = must(CREATE, {'i': {'host': HOST, 'offer': offer, 'method': wallet, 'coupon': CODE}}, s1)['createOrder']['order']
    c.check('الكوبون اتغيّر ← طلب جديد بالخصم الجديد، والقديم على نسخته',
            again['code'] != order['code'] and again['snapshot']['amountMinor'] == 12500, again)
    must(SAVE_COUPON, {'i': {'coupon': main['_id'], 'code': CODE, 'kind': 'PERCENT', 'value': 20}}, token, A)

    must(PROOF, {'i': {'host': HOST, 'code': order['code'], 'senderNumber': '01099998888',
                       'receiptKey': upload_receipt(s1, HOST, order['code'])}}, s1)
    c.rejects('الطلب تحت المراجعة ← الكود مستعمَل للطالب ده', q(PREVIEW, {'i': {'host': HOST, 'offer': other, 'code': CODE}}, s1))
    must(APPROVE, {'o': order['_id']}, token, A)
    after = find_coupon(main['_id'])
    c.check('بعد الدفع: استخدام واحد، خصم ٥٠، وإيراد ٢٠٠',
            (after['usedCount'], after['discountMinor'], after['revenueMinor']) == (1, 5000, 20000), after)
    must(APPROVE, {'o': order['_id']}, token, A) if False else None
    c.rejects('تغيير قيمة كوبون مستعمَل مرفوض', a(SAVE_COUPON, {'i': {'coupon': main['_id'], 'code': CODE, 'kind': 'PERCENT', 'value': 30}}))
    c.rejects('تغيير كوده مرفوض', a(SAVE_COUPON, {'i': {'coupon': main['_id'], 'code': f'X{CODE}', 'kind': 'PERCENT', 'value': 20}}))
    data, err = a(SAVE_COUPON, {'i': {'coupon': main['_id'], 'code': CODE, 'kind': 'PERCENT', 'value': 20, 'maxUses': 1}})
    c.check('الحدّ بيتعدّل بعد الاستخدام', not err and data['saveCoupon']['coupon']['maxUses'] == 1, err)
    c.rejects('الحدّ اتملى ← طالب تاني مرفوض', q(PREVIEW, {'i': {'host': HOST, 'offer': offer, 'code': CODE}}, s2))

    must(REFUND, {'o': order['_id']}, token, A)
    after = find_coupon(main['_id'])
    c.check('الاسترداد بيرجّع العدّاد', (after['usedCount'], after['discountMinor'], after['revenueMinor']) == (0, 0, 0), after)
    data, err = q(PREVIEW, {'i': {'host': HOST, 'offer': offer, 'code': CODE}}, s2)
    c.check('وبعده الكود متاح تاني', not err, err)

    theirs = must(COUPONS, token=token, platform=B)['platformCoupons']['coupons']
    c.check('منصّة تانية مش شايفة الكوبون', all(x['code'] != CODE for x in theirs), theirs)
    c.rejects('ومش قادرة تحذفه', a('mutation($c: ID!){ deleteCoupon(coupon:$c){ success } }', {'c': main['_id']}, B))
    c.rejects('ولا تعدّله', a(SAVE_COUPON, {'i': {'coupon': main['_id'], 'code': CODE, 'kind': 'PERCENT', 'value': 20}}, B))

    pending = must(CREATE, {'i': {'host': HOST, 'offer': other, 'method': wallet}}, s2)['createOrder']['order']
    view = must(ABANDONED, token=token, platform=A)['abandonedCheckouts']
    auto_before = view['autoRemind']
    c.check('القايمة بترجع ملخّصًا ونافذة ٣٠ يومًا', view['windowDays'] == 30 and view['summary']['count'] == len(view['checkouts']), view['summary'])
    c.check('طلب عمره دقايق لسه مش «لم يكتمل»', all(x['code'] != pending['code'] for x in view['checkouts']))
    c.check('المجموع = مجموع الصفوف', view['summary']['amountMinor'] == sum(x['amountMinor'] for x in view['checkouts']), view['summary'])

    data, err = a(NUDGE_CHECKOUTS, {'i': {'orders': [pending['_id']]}})
    first = (data or {}).get('nudgeCheckouts', {})
    c.check('التذكير اتبعت (أو ممنوع بفترة السماح من تشغيل سابق اليوم)',
            not err and first.get('sent', 0) + first.get('recent', 0) == 1 and first.get('noEmail') == 0, err or data)
    print('   ↳', first.get('message'))
    data, err = a(NUDGE_CHECKOUTS, {'i': {'orders': [pending['_id']]}})
    sent = (data or {}).get('nudgeCheckouts', {})
    c.check('تاني مرّة: ولا بريد، ومكتوب إنه وصله قريب', sent.get('sent') == 0 and sent.get('recent') == 1, err or data)
    data, err = a(NUDGE_CHECKOUTS, {'i': {'orders': [order['_id']]}})
    c.check('طلب مش مستني دفع مابيتبعتلوش', not err and data['nudgeCheckouts']['sent'] == 0, err or data)
    data, err = a(NUDGE_CHECKOUTS, {'i': {'orders': [pending['_id']]}}, B)
    c.check('منصّة تانية ماتقدرش تبعت على الطلب', not err and (data['nudgeCheckouts']['sent'], data['nudgeCheckouts']['recent']) == (0, 0), err or data)
    c.rejects('قايمة فاضية مرفوضة', a(NUDGE_CHECKOUTS, {'i': {'orders': []}}))

    c.check('تفعيل التذكير التلقائي', must(SETTINGS, {'i': {'checkoutAutoRemind': True}}, token, A)['saveRetentionSettings']['checkoutAutoRemind'] is True)
    c.check('والقايمة بتقول إنه شغّال', must(ABANDONED, token=token, platform=A)['abandonedCheckouts']['autoRemind'] is True)
    c.check('والمنصّة التانية على حالها', must(ABANDONED, token=token, platform=B)['abandonedCheckouts']['autoRemind'] is False)
    must(SETTINGS, {'i': {'checkoutAutoRemind': False}}, token, A)

    before = must(AT_RISK, token=token, platform=A)['atRiskStudents']
    c.check('طالب من غير وصول مش في القايمة', all(x['platformAccount'] != s2_id for x in before['students']), before['summary'])

    grant = must(GRANT, {'i': {'student': s2_id, 'scope': 'COURSE', 'course': course['_id'], 'endsAt': iso(3)}}, token, A)['grantAccess']['entitlement']['_id']
    created['grants'].append(grant)
    view = must(AT_RISK, token=token, platform=A)['atRiskStudents']
    row = next((x for x in view['students'] if x['platformAccount'] == s2_id), None)
    c.check('وصول بيخلص بعد ٣ أيام ← في القايمة «ينتهي قريبًا» بمستوى متوسّط',
            bool(row) and row['reasons'] == ['EXPIRING'] and row['level'] == 'MEDIUM' and row['daysLeft'] == 3 and row['progressPercent'] == 0, row)
    c.check('الاسم والبريد جايين', bool(row) and row['contact']['email'] == S2_EMAIL, row)
    c.check('الملخّص زاد واحدًا', view['summary']['expiring'] == before['summary']['expiring'] + 1, (before['summary'], view['summary']))
    only_idle = must(AT_RISK, {'i': {'reason': 'INACTIVE'}}, token, A)['atRiskStudents']
    c.check('فلتر «توقّفوا» مافيهوش الطالب ده', all(x['platformAccount'] != s2_id for x in only_idle['students']))
    c.check('والفلتر مابيغيّرش الملخّص', only_idle['summary'] == view['summary'], only_idle['summary'])

    data, err = a(NUDGE_STUDENTS, {'i': {'platformAccounts': [s2_id]}})
    first = (data or {}).get('nudgeStudents', {})
    c.check('تذكير «دروسك في انتظارك» اتبعت (أو ممنوع بفترة السماح من تشغيل سابق اليوم)',
            not err and first.get('sent', 0) + first.get('recent', 0) == 1, err or data)
    print('   ↳', first.get('message'))
    data, err = a(NUDGE_STUDENTS, {'i': {'platformAccounts': [s2_id]}})
    c.check('تاني مرّة ممنوع بفترة السماح', not err and (data['nudgeStudents']['sent'], data['nudgeStudents']['recent']) == (0, 1), err or data)
    row = next(x for x in must(AT_RISK, token=token, platform=A)['atRiskStudents']['students'] if x['platformAccount'] == s2_id)
    c.check('وتاريخ آخر تذكير ظهر في الصف', bool(row['lastNudgeAt']), row)
    data, err = a(NUDGE_STUDENTS, {'i': {'platformAccounts': [s2_id]}}, B)
    c.check('منصّة تانية ماتقدرش تبعت لطالب المنصّة دي', not err and (data['nudgeStudents']['sent'], data['nudgeStudents']['recent']) == (0, 0), err or data)
    c.check('وقايمتها مافيهاش الطالب', all(x['platformAccount'] != s2_id for x in must(AT_RISK, token=token, platform=B)['atRiskStudents']['students']))

    must('mutation($i: ApiCompleteLessonInput!){ completeLesson(input:$i){ progress { completedAt } } }',
         {'i': {'host': HOST, 'course': course['slug'], 'lesson': lesson}}, s2)
    c.check('اللي خلّص كل دروسه بيخرج من القايمة حتى لو اشتراكه بيخلص',
            all(x['platformAccount'] != s2_id for x in must(AT_RISK, token=token, platform=A)['atRiskStudents']['students']))

    c.rejects('درس نصّي مالوش خريطة', a(HEATMAP, {'l': lesson}))
    c.rejects('id مش صالح مرفوض', a(HEATMAP, {'l': 'nope'}))

    VIDEO = os.environ.get('VIDEO', os.path.expanduser('~/.cache/academyos-e2e/sample-video.mp4'))
    if os.environ.get('HEAT', '1') != '0' and os.path.exists(VIDEO):
        origin = API.rsplit('/graphql', 1)[0]
        body = open(VIDEO, 'rb').read()
        upload = must('mutation($i: ApiCreateMediaUploadInput!){ createMediaUpload(input:$i){ uploadUrl media { _id } } }',
                      {'i': {'filename': 'heat.mp4', 'mimetype': 'video/mp4', 'sizeInBytes': len(body)}}, token, A)['createMediaUpload']
        created['media'].append(upload['media']['_id'])
        urllib.request.urlopen(urllib.request.Request(upload['uploadUrl'].replace('http://localhost:4000', origin), data=body,
                                                      method='PUT', headers={'content-type': 'video/mp4'}), timeout=120)
        must('mutation($i: ApiConfirmMediaUploadInput!){ confirmMediaUpload(input:$i){ success } }', {'i': {'media': upload['media']['_id']}}, token, A)
        started, stream = time.time(), None
        while time.time() - started < 300:
            stream = must('query($id: ID!){ media(id:$id){ media { stream { status durationSec } } } }',
                          {'id': upload['media']['_id']}, token, A)['media']['media']['stream']
            if stream['status'] != 'PROCESSING':
                break
            time.sleep(2)
        c.check(f'الفيديو اتغلّف ({int(time.time() - started)}s)', stream['status'] == 'READY', stream)
        duration = stream['durationSec']

        free, video = new_course('Heat E2E', 'VIDEO')
        must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }', {'i': {'lesson': video, 'media': upload['media']['_id']}}, token, A)
        publish(free['_id'], 'FREE')

        empty = must(HEATMAP, {'l': video}, token, A)['lessonHeatmap']['data']
        c.check('قبل أي مشاهدة: خريطة فاضية بستّين شريحة', empty['viewers'] == 0 and len(empty['buckets']) == 60 and empty['biggestDrop'] is None, empty['viewers'])

        long_end, short_end = min(12, duration * 0.8), min(4, duration * 0.3)
        record = 'mutation($i: ApiRecordLessonProgressInput!){ recordLessonProgress(input:$i){ progress { watchedSec } } }'
        for student, end in ((s1, long_end), (s2, short_end)):
            must(record, {'i': {'host': HOST, 'course': free['slug'], 'lesson': video, 'position': int(end),
                                'ranges': [{'start': 0, 'end': end}]}}, student)

        heat = must(HEATMAP, {'l': video}, token, A)['lessonHeatmap']['data']
        c.check('طالبان شافوا الدرس', heat['viewers'] == 2 and heat['completed'] == 0, heat['viewers'])
        c.check('أول شريحة شافها الاتنين وآخر شريحة محدّش', heat['buckets'][0]['viewers'] == 2 and heat['buckets'][-1]['viewers'] == 0, heat['buckets'][0])
        c.check('المنحنى مابيطلعش تاني (مفيش تخطّي)', heat['skipped'] is None, heat['skipped'])
        drop = heat['biggestDrop']
        c.check('أكبر انخفاض طالب واحد، عند مكان توقّف واحد منهم',
                bool(drop) and drop['students'] == 1 and abs(drop['atSec'] - short_end) <= duration / 30 + 1 or abs((drop or {}).get('atSec', -99) - long_end) <= duration / 30 + 1, drop)
        c.check('مكان التوقّف متسجّل للاتنين', sum(x['stopped'] for x in heat['buckets']) == 2, [x for x in heat['buckets'] if x['stopped']])
        c.check('المتوسّط بين صفر ومية', 0 < heat['averagePercent'] < 100, heat['averagePercent'])
        c.rejects('منصّة تانية ماتشوفش خريطة الدرس', a(HEATMAP, {'l': video}, B))
    else:
        print('⏭️  خريطة المشاهدة بفيديو حقيقي اتخطّت (HEAT=0 أو مفيش ملف فيديو)')

finally:
    if auto_before is not None:
        q(SETTINGS, {'i': {'checkoutAutoRemind': auto_before}}, token, A)
    for grant_id in created['grants']:
        q('mutation($e: ID!){ revokeAccess(entitlement:$e){ success } }', {'e': grant_id}, token, A)
    for coupon_id in created['coupons']:
        q('mutation($c: ID!){ deleteCoupon(coupon:$c){ success } }', {'c': coupon_id}, token, A)
    for installation_id in created['installations']:
        q('mutation($i: ID!){ uninstallPaymentInstallation(installation:$i){ success } }', {'i': installation_id}, token, A)
    for offer_id in created['offers']:
        q('mutation($o: ID!){ deleteOffer(offer:$o){ success } }', {'o': offer_id}, token, A)
    for course_id in created['courses']:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)
    for media_id in created['media']:
        q('mutation($id: ID!){ deleteMedia(id:$id){ success } }', {'id': media_id}, token, A)

    left = [x['code'] for x in must(COUPONS, token=token, platform=A)['platformCoupons']['coupons'] if str(RUN) in x['code']]
    c.check('التنضيف: مفيش كوبونات فاضلة من التشغيل ده', not left, left)

sys.exit(c.done())

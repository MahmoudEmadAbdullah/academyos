import datetime
import json
import sys
import time
import urllib.error
import urllib.request
import uuid

from lib import API, Checks, e2e_platform, host_of, must, q, staff_token, student_id, student_token

c = Checks()
token = staff_token()
A = e2e_platform(token)
B = 'e2e-courses-b'
HOST = host_of(A)
RUN = int(time.time()) % 10**7
created = {'courses': [], 'offers': [], 'grants': [], 'groups': [], 'sessions': [], 'installations': []}
review_course_slug = None
student = None


def a(query, variables=None, platform=A):
    return q(query, variables, token, platform)


def iso(days=0, hours=0):
    return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=days, hours=hours)).isoformat()


def as_student(query, variables, device):
    headers = {'content-type': 'application/json', 'authorization': f'Bearer {student}', 'x-academyos-device': device}
    req = urllib.request.Request(API, json.dumps({'query': query, 'variables': variables}).encode(), headers)
    try:
        body = json.loads(urllib.request.urlopen(req).read())
    except urllib.error.HTTPError as error:
        body = json.loads(error.read())
    errors = body.get('errors')
    return body.get('data'), (errors[0]['message'] if errors else None)


SAVE_OFFER = """mutation($i: ApiSaveOfferInput!){ saveOffer(input:$i){
                  offer { _id priceMinor earlyPriceMinor earlyEndsAt currentPriceMinor currentEndsAt } } }"""
MY_REVIEW = 'query($h: String!, $c: String!){ myCourseReview(host:$h, course:$c){ allowed reason review { rating comment status } } }'
SAVE_REVIEW = 'mutation($i: ApiSaveCourseReviewInput!){ saveCourseReview(input:$i){ allowed review { rating status } } }'
STORE_REVIEWS = 'query($h: String!, $c: String!){ storeCourseReviews(host:$h, course:$c){ total rating { count average breakdown } reviews { rating comment name completed } } }'
REVIEWS = 'query($i: ApiCourseReviewsInput!){ courseReviews(input:$i){ total counts { pending approved hidden } reviews { _id rating status student { _id phone } course { slug } } } }'
MODERATE = 'mutation($id: ID!, $s: ApiCourseReviewStatus!){ moderateCourseReview(id:$id, status:$s){ review { status moderatedAt } } }'
SHARE = 'mutation($h: String!, $a: ApiProfileShareAction!){ setProfileShare(host:$h, action:$a){ enabled token } }'
PROFILE = 'query($h: String!, $t: String!){ studentProfile(host:$h, token:$t){ profile { name courses { slug completed total } } } }'
SAVE_SESSION = 'mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }'
SESSIONS = 'query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title repeating startsAt group { _id } course { _id } } } }'
MY_SCHEDULE = 'query($h: String!, $f: DateTime!, $t: DateTime!){ mySchedule(host:$h, from:$f, to:$t){ now items { kind id title url } } }'
ALERTS = 'query($d: Boolean){ sharingAlerts(includeDismissed:$d){ open alerts { _id reasons devices student { _id status } dismissedAt } } }'

try:
    student = student_token(HOST)
    sid = student_id(HOST, student)

    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': f'مزايا e2e {RUN}'}}, token, A)['createCourse']['course']
    created['courses'].append(course['_id'])
    review_course_slug = course['slug']
    lesson = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                  {'i': {'course': course['_id'], 'title': 'درس', 'kind': 'TEXT'}}, token, A)['createLesson']['lessons'][0]['_id']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }', {'i': {'lesson': lesson, 'body': 'محتوى'}}, token, A)
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }', {'i': {'course': course['_id'], 'access': 'PAID'}}, token, A)
    must('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course['_id']}, token, A)

    base = {'title': f'عرض {RUN}', 'scope': 'COURSE', 'course': course['_id'], 'priceMinor': 50000, 'durationDays': 30}
    c.rejects('سعر مبكّر من غير تاريخ مرفوض', a(SAVE_OFFER, {'i': {**base, 'earlyPriceMinor': 30000}}))
    c.rejects('سعر مبكّر أعلى من الأصلي مرفوض', a(SAVE_OFFER, {'i': {**base, 'earlyPriceMinor': 60000, 'earlyEndsAt': iso(3)}}))
    c.rejects('تاريخ فات مرفوض', a(SAVE_OFFER, {'i': {**base, 'earlyPriceMinor': 30000, 'earlyEndsAt': iso(-1)}}))
    c.rejects('أكتر من سنة مرفوض', a(SAVE_OFFER, {'i': {**base, 'earlyPriceMinor': 30000, 'earlyEndsAt': iso(400)}}))
    offer = must(SAVE_OFFER, {'i': {**base, 'earlyPriceMinor': 30000, 'earlyEndsAt': iso(3)}}, token, A)['saveOffer']['offer']
    created['offers'].append(offer['_id'])
    c.check('العرض بالسعر الساري = المبكّر', offer['currentPriceMinor'] == 30000 and offer['currentEndsAt'], offer)

    store = must('query($h: String!, $c: String!){ storeOffers(host:$h, slug:$c){ offers { _id priceMinor currentPriceMinor currentEndsAt } } }',
                 {'h': HOST, 'c': course['slug']})['storeOffers']['offers']
    row = next((x for x in store if x['_id'] == offer['_id']), None)
    c.check('الستورفرونت بيشوف السعر المبكّر ونهايته', row and row['currentPriceMinor'] == 30000 and row['priceMinor'] == 50000 and row['currentEndsAt'], row)

    wallet = must('mutation{ installPaymentProvider(provider:WALLET){ installation { _id } } }', token=token, platform=A)['installPaymentProvider']['installation']['_id']
    created['installations'].append(wallet)
    must('mutation($i: ApiConfigurePaymentInput!){ configurePaymentInstallation(input:$i){ installation { configured } } }',
         {'i': {'installation': wallet, 'values': [{'key': 'walletName', 'value': 'فودافون كاش'},
                                                   {'key': 'number', 'value': '01055554444'}, {'key': 'accountName', 'value': 'أ. أحمد'}]}}, token, A)
    must('mutation($i: ID!){ setPaymentInstallationEnabled(installation:$i, enabled:true){ installation { enabled } } }', {'i': wallet}, token, A)
    data, err = q("""mutation($i: ApiCreateOrderInput!){ createOrder(input:$i){
                      order { _id status snapshot { amountMinor listPriceMinor } } } }""",
                  {'i': {'host': HOST, 'offer': offer['_id'], 'method': wallet}}, student)
    snap = (data or {}).get('createOrder', {}).get('order', {}).get('snapshot')
    c.check('الطلب بالسعر المبكّر ونسخته فيها الأصلي', snap and snap['amountMinor'] == 30000 and snap['listPriceMinor'] == 50000, err or snap)

    cleared = must(SAVE_OFFER, {'i': {**base, 'offer': offer['_id'], 'earlyPriceMinor': None, 'earlyEndsAt': None}}, token, A)['saveOffer']['offer']
    c.check('`null` للاتنين بيشيل الحجز المبكّر', cleared['earlyPriceMinor'] is None and cleared['currentPriceMinor'] == 50000, cleared)

    mine = must(MY_REVIEW, {'h': HOST, 'c': course['slug']}, student)['myCourseReview']
    c.check('من غير وصول ← NO_ACCESS', not mine['allowed'] and mine['reason'] == 'NO_ACCESS', mine)
    c.rejects('ومايقدرش يكتب', q(SAVE_REVIEW, {'i': {'host': HOST, 'course': course['slug'], 'rating': 5}}, student))

    grant = must('mutation($i: ApiGrantAccessInput!){ grantAccess(input:$i){ entitlement { _id } } }',
                 {'i': {'student': sid, 'scope': 'COURSE', 'course': course['_id']}}, token, A)['grantAccess']['entitlement']['_id']
    created['grants'].append(grant)
    mine = must(MY_REVIEW, {'h': HOST, 'c': course['slug']}, student)['myCourseReview']
    c.check('بوصول ومن غير درس ← NOT_STARTED', not mine['allowed'] and mine['reason'] == 'NOT_STARTED', mine)

    must('mutation($i: ApiCompleteLessonInput!){ completeLesson(input:$i){ progress { completedAt } } }',
         {'i': {'host': HOST, 'course': course['slug'], 'lesson': lesson}}, student)
    c.rejects('تقييم ٦ نجوم مرفوض', q(SAVE_REVIEW, {'i': {'host': HOST, 'course': course['slug'], 'rating': 6}}, student))
    saved = must(SAVE_REVIEW, {'i': {'host': HOST, 'course': course['slug'], 'rating': 4, 'comment': 'شرح ممتاز <b>e2e</b>'}}, student)['saveCourseReview']
    c.check('الرأي بيتحفظ «في الانتظار»', saved['review']['status'] == 'PENDING', saved)

    public = must(STORE_REVIEWS, {'h': HOST, 'c': course['slug']})['storeCourseReviews']
    c.check('الزوّار مابيشوفوش رأيًا في الانتظار', public['total'] == 0 and not public['reviews'], public)
    c.check('بس النجوم في المتوسط من الكل', public['rating']['count'] == 1 and public['rating']['average'] == 4 and public['rating']['breakdown'][3] == 1, public['rating'])

    listed = must(REVIEWS, {'i': {'status': 'PENDING', 'course': course['_id']}}, token, A)['courseReviews']
    review = next((r for r in listed['reviews'] if r['student'] and r['student']['_id'] == sid), None)
    c.check('المدرّس بيشوفه في «في الانتظار» بالتليفون', review and review['student']['phone'], listed)
    c.check('ومنصّة تانية ماتشوفهوش', not any(r['course'] and r['course']['slug'] == course['slug']
                                               for r in (a(REVIEWS, {'i': {'status': 'PENDING'}}, B)[0] or {'courseReviews': {'reviews': []}})['courseReviews']['reviews']))
    c.rejects('ومنصّة تانية ماتقدرش توافق عليه', a(MODERATE, {'id': review['_id'], 's': 'APPROVED'}, B))

    approved = must(MODERATE, {'id': review['_id'], 's': 'APPROVED'}, token, A)['moderateCourseReview']['review']
    c.check('الموافقة', approved['status'] == 'APPROVED' and approved['moderatedAt'], approved)
    public = must(STORE_REVIEWS, {'h': HOST, 'c': course['slug']})['storeCourseReviews']
    shown = public['reviews'][0] if public['reviews'] else {}
    c.check('بعد الموافقة بيظهر للزوّار', public['total'] == 1 and shown.get('comment') == 'شرح ممتاز <b>e2e</b>', public)
    c.check('بعلامة «أتمّ الكورس» (درس واحد = كل الدروس)', shown.get('completed') is True, shown)
    c.check('والاسم مقصوص مش الاسم الكامل ولا التليفون', '01012345678' not in json.dumps(public, ensure_ascii=False), shown)

    must(SAVE_REVIEW, {'i': {'host': HOST, 'course': course['slug'], 'rating': 2, 'comment': 'اتعدّل'}}, student)
    public = must(STORE_REVIEWS, {'h': HOST, 'c': course['slug']})['storeCourseReviews']
    c.check('التعديل بيرجّعه للانتظار ويختفي من الصفحة', public['total'] == 0, public)
    c.check('والمتوسط بيتعاد حسابه', public['rating']['average'] == 2 and public['rating']['count'] == 1, public['rating'])
    card = must('query($h: String!, $c: String!){ storeCourse(host:$h, slug:$c){ course { rating { count average } } } }',
                {'h': HOST, 'c': course['slug']})['storeCourse']['course']
    c.check('وحقول الكورس نفسها اتحدّثت', card['rating'] == {'count': 1, 'average': 2}, card)

    state = must('query($h: String!){ myProfileShare(host:$h){ enabled token } }', {'h': HOST}, student)['myProfileShare']
    if state['enabled']:
        must(SHARE, {'h': HOST, 'a': 'DISABLE'}, student)
    on = must(SHARE, {'h': HOST, 'a': 'ENABLE'}, student)['setProfileShare']
    c.check('الفتح بيرجّع رابطًا', on['enabled'] and on['token'], on)
    prof = must(PROFILE, {'h': HOST, 't': on['token']})['studentProfile']['profile']
    c.check('الرابط بيفتح الملف بالكورس وتقدّمه', prof and any(x['slug'] == course['slug'] and x['completed'] == 1 for x in prof['courses']), prof)
    c.check('ومنصّة تانية ماتفتحهوش بنفس الرابط', must(PROFILE, {'h': host_of(B), 't': on['token']})['studentProfile']['profile'] is None)
    c.check('ورابط متلعّب فيه مابيفتحش', must(PROFILE, {'h': HOST, 't': on['token'][:-2] + 'xx'})['studentProfile']['profile'] is None)
    rotated = must(SHARE, {'h': HOST, 'a': 'ROTATE'}, student)['setProfileShare']
    c.check('«رابط جديد» بيبطّل القديم', rotated['token'] != on['token']
            and must(PROFILE, {'h': HOST, 't': on['token']})['studentProfile']['profile'] is None
            and must(PROFILE, {'h': HOST, 't': rotated['token']})['studentProfile']['profile'] is not None)
    off = must(SHARE, {'h': HOST, 'a': 'DISABLE'}, student)['setProfileShare']
    c.check('القفل بيبطّل الرابط', not off['enabled'] and must(PROFILE, {'h': HOST, 't': rotated['token']})['studentProfile']['profile'] is None)

    session = {'title': f'حصّة {RUN}', 'startsAt': iso(1), 'durationMin': 60, 'mode': 'ONLINE', 'url': 'https://meet.example.com/e2e'}
    c.rejects('حصّة في وقت فات مرفوضة', a(SAVE_SESSION, {'i': {**session, 'startsAt': iso(-1)}}))
    c.rejects('رابط من غير http مرفوض', a(SAVE_SESSION, {'i': {**session, 'url': 'javascript:alert(1)'}}))
    c.rejects('حضوري من غير مكان مرفوض', a(SAVE_SESSION, {'i': {**session, 'mode': 'IN_PERSON', 'url': None}}))
    c.rejects('مدّة ٥ دقايق مرفوضة', a(SAVE_SESSION, {'i': {**session, 'durationMin': 5}}))
    c.rejects('تكرار ٣٠ أسبوع مرفوض', a(SAVE_SESSION, {'i': {**session, 'repeatWeeks': 30}}))

    count = must(SAVE_SESSION, {'i': {**session, 'course': course['_id'], 'repeatWeeks': 3}}, token, A)['saveClassSession']['count']
    c.check('التكرار بيكتب ٣ حصص', count == 3, count)
    must('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': f'مجموعة {RUN}'}}, token, A)
    group = next(g['_id'] for g in must('query{ studentGroups { groups { _id name } } }', token=token, platform=A)['studentGroups']['groups']
                 if g['name'] == f'مجموعة {RUN}')
    created['groups'].append(group)
    must(SAVE_SESSION, {'i': {**session, 'title': f'مجموعة فقط {RUN}', 'group': group}}, token, A)

    rows = [s for s in must(SESSIONS, {'f': iso(), 't': iso(30)}, token, A)['classSessions']['sessions'] if str(RUN) in s['title']]
    created['sessions'] = [s['_id'] for s in rows]
    series = sorted((s for s in rows if s['repeating']), key=lambda s: s['startsAt'])
    c.check('المدرّس بيشوف الأربعة (٣ متكرّرة + واحدة)', len(rows) == 4 and len(series) == 3, rows)
    c.check('ومنصّة تانية مابتشوفهاش', not any(str(RUN) in s['title'] for s in (a(SESSIONS, {'f': iso(), 't': iso(30)}, B)[0] or {'classSessions': {'sessions': []}})['classSessions']['sessions']))

    items = must(MY_SCHEDULE, {'h': HOST, 'f': iso(), 't': iso(30)}, student)['mySchedule']['items']
    mine = [x for x in items if str(RUN) in x['title']]
    c.check('«جدولي» فيه حصص الكورس الثلاث', len([x for x in mine if x['kind'] == 'SESSION']) == 3, mine)
    c.check('ومن غير حصّة مجموعة مش عضو فيها', not any('مجموعة فقط' in x['title'] for x in mine), mine)
    c.rejects('مدى أطول من ٧٥ يوم مرفوض', q(MY_SCHEDULE, {'h': HOST, 'f': iso(), 't': iso(100)}, student))

    must('mutation($id: ID!, $f: Boolean){ deleteClassSession(id:$id, following:$f){ count } }', {'id': series[1]['_id'], 'f': True}, token, A)
    left = [s for s in must(SESSIONS, {'f': iso(), 't': iso(30)}, token, A)['classSessions']['sessions'] if str(RUN) in s['title']]
    c.check('«هي واللي بعدها» بيسيب الأولى والحصّة التانية', len(left) == 2 and series[0]['_id'] in [s['_id'] for s in left], left)
    created['sessions'] = [s['_id'] for s in left]

    devices = [f'e2e-{RUN}-{uuid.uuid4().hex[:8]}' for _ in range(3)]
    for device in devices:
        as_student('query($h: String!){ studentMe(host:$h){ student { _id } } }', {'h': HOST}, device)
    alert = None
    for _ in range(10):
        alert = next((x for x in must(ALERTS, {'d': False}, token, A)['sharingAlerts']['alerts'] if x['student'] and x['student']['_id'] == sid), None)
        if alert:
            break
        time.sleep(0.5)
    c.check('٣ أجهزة في يوم ← تنبيه بسبب الأجهزة', alert and 'DEVICES' in alert['reasons'] and alert['devices'] >= 3, alert)
    c.check('حالة الطالب بمفتاح الـenum', alert and alert['student']['status'] == 'ACTIVE', alert)
    c.check('ومنصّة تانية مابتشوفهوش', not any(x['student'] and x['student']['_id'] == sid
                                                for x in (a(ALERTS, {'d': True}, B)[0] or {'sharingAlerts': {'alerts': []}})['sharingAlerts']['alerts']))
    if alert:
        c.rejects('ومنصّة تانية ماتقدرش تتجاهله', a('mutation($id: ID!){ dismissSharingAlert(id:$id){ success } }', {'id': alert['_id']}, B))
        must('mutation($id: ID!){ dismissSharingAlert(id:$id){ success } }', {'id': alert['_id']}, token, A)
        still = any(x['_id'] == alert['_id'] for x in must(ALERTS, {'d': False}, token, A)['sharingAlerts']['alerts'])
        c.check('التجاهل بيشيله من المفتوحة', not still)
finally:
    if student and review_course_slug:
        q('mutation($h: String!, $c: String!){ deleteCourseReview(host:$h, course:$c){ success } }', {'h': HOST, 'c': review_course_slug}, student)
        q(SHARE, {'h': HOST, 'a': 'DISABLE'}, student)
    for row in (a(SESSIONS, {'f': iso(), 't': iso(30)})[0] or {'classSessions': {'sessions': []}})['classSessions']['sessions']:
        if str(RUN) in row['title']:
            q('mutation($id: ID!){ deleteClassSession(id:$id){ count } }', {'id': row['_id']}, token, A)
    for group_id in created['groups']:
        q('mutation($g: ID!){ deleteStudentGroup(group:$g){ success } }', {'g': group_id}, token, A)
    for grant_id in created['grants']:
        q('mutation($e: ID!){ revokeAccess(entitlement:$e){ success } }', {'e': grant_id}, token, A)
    for installation_id in created['installations']:
        q('mutation($i: ID!){ uninstallPaymentInstallation(installation:$i){ success } }', {'i': installation_id}, token, A)
    for offer_id in created['offers']:
        q('mutation($o: ID!){ deleteOffer(offer:$o){ success } }', {'o': offer_id}, token, A)
    for course_id in created['courses']:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)

    left = [s for s in (a(SESSIONS, {'f': iso(), 't': iso(30)})[0] or {'classSessions': {'sessions': []}})['classSessions']['sessions'] if str(RUN) in s['title']]
    c.check('التنضيف: مفيش حصص فاضلة من التشغيل ده', not left, left)

sys.exit(c.done())

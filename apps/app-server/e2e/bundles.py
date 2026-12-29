import os
import sys
import time
from datetime import datetime, timezone

from lib import Checks, e2e_platform, host_of, must, q, staff_token, student_id, student_token, upload_receipt

c = Checks()
token = staff_token()
A = e2e_platform(token)
B = 'e2e-courses-b'
HOST = host_of(A)
created = {'courses': [], 'offers': [], 'installations': []}
REF = f'BN{int(time.time()) % 10**8}'
DAY = 24 * 60 * 60

SAVE_OFFER = """mutation($i: ApiSaveOfferInput!){ saveOffer(input:$i){
                  offer { _id scope priceMinor durationDays courses { _id title } } } }"""
STORE_OFFERS = """query($h: String!, $s: String!){ storeOffers(host:$h, slug:$s){
                    offers { _id scope courses { title slug } } } }"""
CREATE = """mutation($i: ApiCreateOrderInput!){ createOrder(input:$i){
              order { _id code status snapshot { scope title courseTitle courseTitles durationDays amountMinor } } } }"""
PROOF = 'mutation($i: ApiSubmitPaymentProofInput!){ submitPaymentProof(input:$i){ order { status } } }'
APPROVE = 'mutation($o: ID!){ approveOrder(order:$o){ order { status } } }'
REFUND = 'mutation($o: ID!){ refundOrder(order:$o, reason:"e2e"){ order { status } } }'
ACCESS = 'query($h: String!, $s: String!){ storeCourseAccess(host:$h, slug:$s){ access { allowed reason endsAt } } }'


def a(query, variables=None, platform=A):
    return q(query, variables, token, platform)


def pool_student():
    state = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.bundles-run')
    try:
        run = int(open(state).read().strip() or 0) + 1
    except (OSError, ValueError):
        run = 0
    open(state, 'w').write(str(run))
    return f'e2e-bundle-{run % 10}@example.com'


def make_course(title, publish=True, platform=A):
    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': title}}, token, platform)['createCourse']['course']
    created['courses'].append((course['_id'], platform))
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course['_id'], 'access': 'PAID'}}, token, platform)
    lesson = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                  {'i': {'course': course['_id'], 'title': 'درس', 'kind': 'TEXT'}}, token, platform)['createLesson']['lessons'][0]['_id']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': lesson, 'body': 'محتوى'}}, token, platform)
    if publish:
        publish_course(course['_id'], platform)
    return course


def publish_course(course_id, platform=A):
    must('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course_id}, token, platform)


def access(student, slug):
    return must(ACCESS, {'h': HOST, 's': slug}, student)['storeCourseAccess']['access']


def days_left(iso):
    ends = datetime.fromisoformat(iso.replace('Z', '+00:00'))
    return (ends - datetime.now(timezone.utc)).total_seconds() / DAY


def buy(student, offer_id, method_id, reference):
    order = must(CREATE, {'i': {'host': HOST, 'offer': offer_id, 'method': method_id}}, student)['createOrder']['order']
    must(PROOF, {'i': {'host': HOST, 'code': order['code'], 'senderNumber': '01099998888',
                       'amountMinor': order['snapshot']['amountMinor'], 'reference': reference,
                       'receiptKey': upload_receipt(student, HOST, order['code'])}}, student)
    must(APPROVE, {'o': order['_id']}, token, A)
    return order['_id'], order['snapshot']


try:
    if not any(p['subdomain'] == B for p in must('query{ myPlatforms { data { subdomain } } }', token=token)['myPlatforms']['data']):
        must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }',
             {'i': {'name': 'E2E Courses B', 'subdomain': B}}, token)

    currencies = must('query{ currencies { data { _id currencyCode } } }')['currencies']['data']
    egp = next(x['_id'] for x in currencies if x['currencyCode'].upper() == 'EGP')
    must('mutation($i: ApiUpdatePlatformInput!){ updatePlatform(input:$i){ success } }', {'i': {'currency': egp}}, token, A)

    c1 = make_course('باقة e2e — فيزياء')
    c2 = make_course('باقة e2e — كيمياء')
    draft = make_course('باقة e2e — أحياء (مسوّدة)', publish=False)
    outside = make_course('باقة e2e — برّه الباقة')
    foreign = make_course('باقة e2e — منصّة تانية', platform=B)

    wallet = must('mutation($p: ApiPaymentProviderKey!){ installPaymentProvider(provider:$p){ installation { _id } } }',
                  {'p': 'WALLET'}, token, A)['installPaymentProvider']['installation']
    created['installations'].append(wallet['_id'])
    must('mutation($i: ApiConfigurePaymentInput!){ configurePaymentInstallation(input:$i){ installation { configured } } }',
         {'i': {'installation': wallet['_id'], 'values': [
             {'key': 'walletName', 'value': 'فودافون كاش'}, {'key': 'number', 'value': '01055554444'},
             {'key': 'accountName', 'value': 'أ. أحمد'}]}}, token, A)
    must('mutation($i: ID!, $e: Boolean!){ setPaymentInstallationEnabled(installation:$i, enabled:$e){ installation { enabled } } }',
         {'i': wallet['_id'], 'e': True}, token, A)

    base = {'title': 'باقة الترم', 'scope': 'BUNDLE', 'priceMinor': 40000, 'durationDays': 30}
    c.rejects('باقة من غير كورسات مرفوضة', a(SAVE_OFFER, {'i': base}))
    c.rejects('باقة بكورس واحد مرفوضة', a(SAVE_OFFER, {'i': {**base, 'courses': [c1['_id']]}}))
    c.rejects('نفس الكورس مرتين مش كورسين', a(SAVE_OFFER, {'i': {**base, 'courses': [c1['_id'], c1['_id']]}}))
    c.rejects('كورس من منصّة تانية مرفوض', a(SAVE_OFFER, {'i': {**base, 'courses': [c1['_id'], foreign['_id']]}}))

    data, err = a(SAVE_OFFER, {'i': {**base, 'courses': [c1['_id'], c2['_id'], draft['_id']]}})
    bundle = (data or {}).get('saveOffer', {}).get('offer')
    c.check('الباقة اتحفظت بتلات كورسات', not err and bundle and len(bundle['courses']) == 3, err or bundle)
    if bundle:
        created['offers'].append(bundle['_id'])

    offers = must(STORE_OFFERS, {'h': HOST, 's': c1['slug']})['storeOffers']['offers']
    shown = next((o for o in offers if o['_id'] == bundle['_id']), None)
    c.check('الباقة ظاهرة في صفحة كورس جوّاها', shown is not None, offers)
    c.check('المعروض للطالب الكورسات المنشورة بس', shown and sorted(x['slug'] for x in shown['courses']) == sorted([c1['slug'], c2['slug']]), shown)
    offers = must(STORE_OFFERS, {'h': HOST, 's': outside['slug']})['storeOffers']['offers']
    c.check('الباقة مش ظاهرة في كورس برّاها', all(o['_id'] != bundle['_id'] for o in offers), offers)

    email = pool_student()
    s1 = student_token(HOST, email=email)
    c.check('قبل الشراء: مقفول', not access(s1, c1['slug'])['allowed'])

    order1, snapshot = buy(s1, bundle['_id'], wallet['_id'], f'{REF}A')
    c.check('نسخة الطلب نطاقها باقة', snapshot['scope'] == 'BUNDLE', snapshot)
    c.check('الإيصال فيه عناوين المنشور بس (المسوّدة مابتتكشفش)', len(snapshot['courseTitles']) == 2, snapshot)

    first = access(s1, c1['slug'])
    c.check('بعد الشراء: الكورس الأول مفتوح', first['allowed'] and first['reason'] == 'ENTITLED', first)
    c.check('والتاني مفتوح', access(s1, c2['slug'])['allowed'])
    c.check('كورس برّه الباقة لسه مقفول', not access(s1, outside['slug'])['allowed'])
    c.check('المدّة ٣٠ يوم', first['endsAt'] and 29.9 < days_left(first['endsAt']) <= 30, first)

    mine = [row['course']['slug'] for row in
            must('query($h: String!){ myCourses(host:$h){ courses { course { slug } } } }', {'h': HOST}, s1)['myCourses']['courses']]
    c.check('«كورساتي» فيها كورسات الباقة من غير اللي برّاها',
            c1['slug'] in mine and c2['slug'] in mine and outside['slug'] not in mine, mine)

    publish_course(draft['_id'])
    c.check('كورس كان مسوّدة وقت الشراء اتفتح بعد النشر', access(s1, draft['slug'])['allowed'])

    data, err = q(CREATE, {'i': {'host': HOST, 'offer': bundle['_id'], 'method': wallet['_id']}}, s1)
    c.check('نفس الباقة وهو مشترك: «مشترك بالفعل»', err and 'مشترك' in err, (data, err))

    data, err = a(SAVE_OFFER, {'i': {**base, 'offer': bundle['_id'],
                                     'courses': [c1['_id'], c2['_id'], draft['_id'], outside['_id']]}})
    c.check('الباقة اتعدّلت لأربع كورسات', not err and len(data['saveOffer']['offer']['courses']) == 4, err)
    c.check('اللي اشترى قبل التعديل ماخدش الكورس الجديد', not access(s1, outside['slug'])['allowed'])

    c.rejects('منحة يدوية بنطاق COURSES مرفوضة',
              a('mutation($i: ApiGrantAccessInput!){ grantAccess(input:$i){ entitlement { _id } } }',
                {'i': {'student': student_id(HOST, s1), 'scope': 'COURSES'}}))

    must(REFUND, {'o': order1}, token, A)
    c.check('الاسترجاع: الباقة اتقفلت', not access(s1, c1['slug'])['allowed'])
    c.check('وكل كورساتها معاها', not access(s1, c2['slug'])['allowed'] and not access(s1, draft['slug'])['allowed'])
    data, err = q(CREATE, {'i': {'host': HOST, 'offer': bundle['_id'], 'method': wallet['_id']}}, s1)
    c.check('بعد ما الاشتراك اتقفل: يقدر يطلب الباقة تاني', not err, err)

finally:
    for installation_id in created['installations']:
        q('mutation($i: ID!){ uninstallPaymentInstallation(installation:$i){ success } }', {'i': installation_id}, token, A)
    for offer_id in created['offers']:
        q('mutation($o: ID!){ deleteOffer(offer:$o){ success } }', {'o': offer_id}, token, A)
    for course_id, platform in created['courses']:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, platform)

    left = [o for o in must('query{ platformOffers { offers { _id } } }', token=token, platform=A)['platformOffers']['offers']
            if o['_id'] in created['offers']]
    c.check('التنضيف: مفيش عروض فاضلة', not left, left)

sys.exit(c.done())

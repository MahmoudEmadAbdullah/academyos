import hashlib
import hmac
import json
import os
import sys
import time
import urllib.error
import urllib.request

from lib import (API, RECEIPT_PNG, Checks, bucket_keys, STUDENT2_EMAIL, e2e_platform, host_of, must, q, staff_token,
                 student_token, upload_receipt)

c = Checks()
token = staff_token()
A = e2e_platform(token)
B = 'e2e-courses-b'
HOST, HOST_B = host_of(A), host_of(B)
created = {'courses': [], 'offers': [], 'installations': []}
REF = f'AB{int(time.time()) % 10**8}'


def a(query, variables=None, platform=A):
    return q(query, variables, token, platform)


INSTALL = 'mutation($p: ApiPaymentProviderKey!){ installPaymentProvider(provider:$p){ installation { _id scid configured enabled webhookUrl } } }'
CONFIGURE = """mutation($i: ApiConfigurePaymentInput!){ configurePaymentInstallation(input:$i){
                 installation { configured enabled values { key value } secrets { key hint } lastTestOk } } }"""
ENABLE = 'mutation($i: ID!, $e: Boolean!){ setPaymentInstallationEnabled(installation:$i, enabled:$e){ installation { enabled } } }'
SAVE_OFFER = 'mutation($i: ApiSaveOfferInput!){ saveOffer(input:$i){ offer { _id priceMinor durationDays scope course { title } } } }'
STORE_OFFERS = """query($h: String!, $s: String!){ storeOffers(host:$h, slug:$s){
                    currency offers { _id title priceMinor } methods { _id provider kind name label } } }"""
CREATE = """mutation($i: ApiCreateOrderInput!){ createOrder(input:$i){
              redirectUrl order { _id code status snapshot { amountMinor currency title } method { provider } } } }"""
STORE_ORDER = """query($h: String!, $c: String!){ storeOrder(host:$h, code:$c){
                   rejectedProofs instructions { key label value ltr } order { status rejectionReason proof { reference } } } }"""
PROOF = 'mutation($i: ApiSubmitPaymentProofInput!){ submitPaymentProof(input:$i){ order { status } } }'
ACCESS = 'query($h: String!, $s: String!){ storeCourseAccess(host:$h, slug:$s){ access { allowed reason endsAt } } }'
APPROVE = 'mutation($o: ID!){ approveOrder(order:$o){ order { status paidAt } } }'
REJECT = 'mutation($o: ID!, $r: String!){ rejectOrder(order:$o, reason:$r){ order { status rejectionReason } } }'


def install(provider, platform=A):
    data, err = a(INSTALL, {'p': provider}, platform)
    if data:
        created['installations'].append((data['installPaymentProvider']['installation']['_id'], platform))
    return data, err


def access(student, slug):
    return must(ACCESS, {'h': HOST, 's': slug}, student)['storeCourseAccess']['access']


PAYMOB_HMAC_FIELDS = ['amount_cents', 'created_at', 'currency', 'error_occured', 'has_parent_transaction', 'id',
                      'integration_id', 'is_3d_secure', 'is_auth', 'is_capture', 'is_refunded',
                      'is_standalone_payment', 'is_voided', 'order.id', 'owner', 'pending', 'source_data.pan',
                      'source_data.sub_type', 'source_data.type', 'success']


def paymob_webhook(installation_id, secret, transaction):
    def read(path):
        value = transaction
        for key in path.split('.'):
            value = (value or {}).get(key)
        return '' if value is None else (str(value).lower() if isinstance(value, bool) else str(value))
    sig = hmac.new(secret.encode(), ''.join(read(f) for f in PAYMOB_HMAC_FIELDS).encode(), hashlib.sha512).hexdigest()
    req = urllib.request.Request(API.replace('/graphql', f'/v1/webhooks/payments/{installation_id}?hmac={sig}'),
                                 json.dumps({'type': 'TRANSACTION', 'obj': transaction}).encode(),
                                 {'content-type': 'application/json'})
    try:
        return urllib.request.urlopen(req).status
    except urllib.error.HTTPError as e:
        return e.code


def pool_student():
    state = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.payments-run')
    try:
        run = int(open(state).read().strip() or 0) + 1
    except (OSError, ValueError):
        run = 0
    open(state, 'w').write(str(run))
    return f'e2e-pay-{run % 10}@example.com'


def post_webhook(installation_id, payload, headers=None, query=''):
    req = urllib.request.Request(API.replace('/graphql', f'/v1/webhooks/payments/{installation_id}{query}'),
                                 payload, {'content-type': 'application/json', **(headers or {})})
    try:
        return urllib.request.urlopen(req).status
    except urllib.error.HTTPError as e:
        return e.code


def stripe_signature(secret, payload, at=None):
    at = at or int(time.time())
    return f"t={at},v1={hmac.new(secret.encode(), f'{at}.'.encode() + payload, hashlib.sha256).hexdigest()}"


UPLOAD = '''mutation($i: ApiCreatePaymentProofUploadInput!){ createPaymentProofUpload(input:$i){ uploadUrl receiptKey } }'''


def proof(student, code, **extra):
    fields = {'host': HOST, 'code': code, 'senderNumber': '01099998888', 'amountMinor': 25000}
    fields.update(extra)
    if 'receiptKey' not in fields:
        try:
            fields['receiptKey'] = upload_receipt(student, HOST, code)
        except AssertionError as error:
            return None, str(error)
    return q(PROOF, {'i': fields}, student)


try:
    currencies = must('query{ currencies { data { _id currencyCode } } }')['currencies']['data']
    egp = next(x['_id'] for x in currencies if x['currencyCode'].upper() == 'EGP')
    must('mutation($i: ApiUpdatePlatformInput!){ updatePlatform(input:$i){ success } }', {'i': {'currency': egp}}, token, A)

    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': 'Payments E2E'}}, token, A)['createCourse']['course']
    created['courses'].append(course['_id'])
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course['_id'], 'access': 'PAID'}}, token, A)
    out = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
               {'i': {'course': course['_id'], 'title': 'درس', 'kind': 'TEXT'}}, token, A)['createLesson']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': out['lessons'][0]['_id'], 'body': 'محتوى'}}, token, A)
    must('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course['_id']}, token, A)
    SLUG = course['slug']

    catalog, err = a('query{ paymentCatalog { secretsReady providers { key kind fields { key type public } } } }')
    keys = [p['key'] for p in (catalog or {}).get('paymentCatalog', {}).get('providers', [])]
    c.check('الكتالوج فيه المحفظة وإنستاباي وPaymob', {'WALLET', 'INSTAPAY', 'PAYMOB'} <= set(keys), (keys, err))
    secret_public = [f for p in catalog['paymentCatalog']['providers'] for f in p['fields'] if f['type'] == 'secret' and f['public']]
    c.check('مفيش حقل سرّي عام', not secret_public, secret_public)

    wallet = install('WALLET')[0]['installPaymentProvider']['installation']
    c.check('التثبيت بيبدأ متقفل وناقص', not wallet['configured'] and not wallet['enabled'], wallet)
    c.check('المحفظة مالهاش رابط إشعارات', wallet['webhookUrl'] is None, wallet)
    c.rejects('التفعيل قبل الإعداد مرفوض', a(ENABLE, {'i': wallet['_id'], 'e': True}))
    c.rejects('حقل مش معروف مرفوض',
              a(CONFIGURE, {'i': {'installation': wallet['_id'], 'values': [{'key': 'hack', 'value': 'x'}]}}))
    c.rejects('اختيار من برّه القايمة مرفوض',
              a(CONFIGURE, {'i': {'installation': wallet['_id'], 'values': [{'key': 'walletName', 'value': 'بنك وهمي'}]}}))

    data = must(CONFIGURE, {'i': {'installation': wallet['_id'], 'values': [
        {'key': 'walletName', 'value': 'فودافون كاش'}, {'key': 'number', 'value': '01055554444'},
        {'key': 'accountName', 'value': 'أ. أحمد'}]}}, token, A)['configurePaymentInstallation']['installation']
    c.check('بعد الحقول المطلوبة بقى متظبّط', data['configured'], data)
    c.check('التفعيل بعد الإعداد', must(ENABLE, {'i': wallet['_id'], 'e': True}, token, A)['setPaymentInstallationEnabled']['installation']['enabled'])

    data, err = install('INSTAPAY')
    c.check('إنستاباي اتثبّت', not err, err)
    c.rejects('إنستاباي مرّة تانية مرفوض (واحد بس)', install('INSTAPAY'))

    paymob = install('PAYMOB')[0]['installPaymentProvider']['installation']
    c.check('Paymob ليه رابط إشعارات بالـid', (paymob['webhookUrl'] or '').endswith(paymob['_id']), paymob)
    if catalog['paymentCatalog']['secretsReady']:
        data = must(CONFIGURE, {'i': {'installation': paymob['_id'], 'values': [
            {'key': 'apiKey', 'value': 'sk_test_abcdef123456'}, {'key': 'hmacSecret', 'value': 'HMACSECRET9876'},
            {'key': 'integrationId', 'value': '123'}, {'key': 'iframeId', 'value': '456'},
            {'key': 'mode', 'value': 'test'}]}}, token, A)['configurePaymentInstallation']['installation']
        raw = json.dumps(data)
        c.check('المفتاح السرّي مابيرجعش', 'sk_test_abcdef123456' not in raw and 'HMACSECRET9876' not in raw, raw)
        c.check('بيرجع تلميح آخر ٤ بس', any(s['hint'].endswith('3456') for s in data['secrets']), data['secrets'])
        c.check('القيم العادية مافيهاش أسرار', all(v['key'] not in ('apiKey', 'hmacSecret') for v in data['values']), data['values'])
        c.rejects('البوابة ماتتفعّلش من غير اختبار ناجح', a(ENABLE, {'i': paymob['_id'], 'e': True}))
        tested = must('mutation($i: ID!){ testPaymentInstallation(installation:$i){ installation { lastTestOk lastTestError } } }',
                      {'i': paymob['_id']}, token, A)['testPaymentInstallation']['installation']
        c.check('اختبار بمفاتيح وهمية بيفشل ويتسجّل', tested['lastTestOk'] is False and tested['lastTestError'], tested)

    req = urllib.request.Request(API.replace('/graphql', f"/v1/webhooks/payments/{paymob['_id']}?hmac=deadbeef"),
                                 json.dumps({'type': 'TRANSACTION', 'obj': {'id': 1}}).encode(),
                                 {'content-type': 'application/json'})
    try:
        status = urllib.request.urlopen(req).status
    except urllib.error.HTTPError as e:
        status = e.code
    c.check('إشعار بتوقيع غلط مرفوض (401)', status == 401, status)

    c.rejects('سعر صفر مرفوض', a(SAVE_OFFER, {'i': {'title': 'x', 'scope': 'ALL', 'priceMinor': 0}}))
    c.rejects('عرض كورس من غير كورس مرفوض', a(SAVE_OFFER, {'i': {'title': 'x', 'scope': 'COURSE', 'priceMinor': 100}}))
    month = must(SAVE_OFFER, {'i': {'title': 'شهر', 'scope': 'COURSE', 'course': course['_id'],
                                    'priceMinor': 25000, 'durationDays': 30}}, token, A)['saveOffer']['offer']
    created['offers'].append(month['_id'])
    hidden = must(SAVE_OFFER, {'i': {'title': 'مخفي', 'scope': 'ALL', 'priceMinor': 99900, 'active': False}},
                  token, A)['saveOffer']['offer']
    created['offers'].append(hidden['_id'])

    store = must(STORE_OFFERS, {'h': HOST, 's': SLUG})['storeOffers']
    c.check('الزائر بيشوف العرض النشط بس', [o['_id'] for o in store['offers']] == [month['_id']], store['offers'])
    c.check('العملة EGP', store['currency'] == 'EGP', store['currency'])
    c.check('الطرق المفعّلة بس (المحفظة)', [m['provider'] for m in store['methods']] == ['WALLET'], store['methods'])
    c.check('الطرق مافيهاش رقم المحفظة', '01055554444' not in json.dumps(store), store)

    s1 = student_token(HOST, email=pool_student())
    s2 = student_token(HOST, email=STUDENT2_EMAIL)
    c.check('قبل الشراء: مقفول', not access(s1, SLUG)['allowed'])

    c.rejects('عرض مخفي مايتشريش', q(CREATE, {'i': {'host': HOST, 'offer': hidden['_id'], 'method': wallet['_id']}}, s1))
    c.rejects('طريقة متقفلة ماتتستعملش', q(CREATE, {'i': {'host': HOST, 'offer': month['_id'], 'method': paymob['_id']}}, s1))
    c.rejects('الزائر من غير جلسة مايشتريش', q(CREATE, {'i': {'host': HOST, 'offer': month['_id'], 'method': wallet['_id']}}))

    order = must(CREATE, {'i': {'host': HOST, 'offer': month['_id'], 'method': wallet['_id']}}, s1)['createOrder']
    code = order['order']['code']
    c.check('طلب بكود EE- ومستني الدفع', code.startswith('EE-') and order['order']['status'] == 'PENDING', order)
    c.check('من غير رابط تحويل (يدوي)', order['redirectUrl'] is None, order)
    again = must(CREATE, {'i': {'host': HOST, 'offer': month['_id'], 'method': wallet['_id']}}, s1)['createOrder']['order']['code']
    c.check('الرجوع لنفس العرض بيرجّع نفس الطلب', again == code, (code, again))

    must(SAVE_OFFER, {'i': {'offer': month['_id'], 'title': 'شهر', 'scope': 'COURSE', 'course': course['_id'],
                            'priceMinor': 30000, 'durationDays': 30}}, token, A)
    view = must(STORE_ORDER, {'h': HOST, 'c': code}, s1)['storeOrder']
    labels = {i['key']: i['value'] for i in view['instructions']}
    c.check('التعليمات فيها رقم المحفظة', labels.get('number') == '01055554444', view['instructions'])
    newer = must(CREATE, {'i': {'host': HOST, 'offer': month['_id'], 'method': wallet['_id']}}, s1)['createOrder']['order']
    c.check('سعر جديد = طلب جديد بالسعر الجديد', newer['code'] != code and newer['snapshot']['amountMinor'] == 30000, newer)

    c.rejects('طالب تاني مايشوفش الطلب', q(STORE_ORDER, {'h': HOST, 'c': code}, s2))
    c.rejects('ولا يرفع عليه إثبات', proof(s2, code))

    if catalog['paymentCatalog']['secretsReady']:
        status = paymob_webhook(paymob['_id'], 'HMACSECRET9876', {
            'id': 777001, 'amount_cents': 30000, 'currency': 'EGP', 'success': True, 'pending': False,
            'order': {'id': 1, 'merchant_order_id': f"{newer['code']}.x"}, 'source_data': {'type': 'card'}})
        c.check('إشعار موقّع صح بيتقبل (200)', status == 200, status)
        time.sleep(2)
        view = must(STORE_ORDER, {'h': HOST, 'c': newer['code']}, s1)['storeOrder']
        c.check('بس مابيدفعش طلب اتعمل على طريقة تانية', view['order']['status'] == 'PENDING', view['order'])

    providers = {p['key']: p for p in must('query{ paymentCatalog { providers { key currencies } } }', token=token, platform=A)['paymentCatalog']['providers']}
    c.check('Stripe و PayPal في الكتالوج', {'STRIPE', 'PAYPAL'} <= set(providers), list(providers))
    c.check('PayPal مابيقبلش الجنيه', 'EGP' not in (providers['PAYPAL']['currencies'] or []), providers['PAYPAL'])
    c.check('Stripe بيقبل الجنيه', 'EGP' in (providers['STRIPE']['currencies'] or []), providers['STRIPE'])
    c.check('التحويل اليدوي بأي عملة', providers['WALLET']['currencies'] is None, providers['WALLET'])

    if catalog['paymentCatalog']['secretsReady']:
        stripe = install('STRIPE')[0]['installPaymentProvider']['installation']
        must(CONFIGURE, {'i': {'installation': stripe['_id'], 'values': [
            {'key': 'secretKey', 'value': 'pk_test_wrongkind'}, {'key': 'webhookSecret', 'value': 'whsec_e2e_secret'}]}}, token, A)
        tested = must('mutation($i: ID!){ testPaymentInstallation(installation:$i){ installation { lastTestOk lastTestError } } }',
                      {'i': stripe['_id']}, token, A)['testPaymentInstallation']['installation']
        c.check('Stripe: المفتاح العام pk_ بيترفض برسالة واضحة', tested['lastTestOk'] is False and 'sk_' in (tested['lastTestError'] or ''), tested)

        event = json.dumps({'type': 'checkout.session.completed', 'data': {'object': {
            'id': 'cs_test_e2e', 'client_reference_id': newer['code'], 'payment_intent': 'pi_e2e', 'payment_status': 'paid',
            'status': 'complete', 'amount_total': 30000, 'currency': 'egp'}}}, separators=(',', ':')).encode()
        signed = post_webhook(stripe['_id'], event, {'stripe-signature': stripe_signature('whsec_e2e_secret', event)})
        c.check('Stripe: توقيع صح على الجسم الخام بيتقبل (200)', signed == 200, signed)
        time.sleep(2)
        view = must(STORE_ORDER, {'h': HOST, 'c': newer['code']}, s1)['storeOrder']
        c.check('بس مابيدفعش طلب اتعمل على طريقة تانية', view['order']['status'] == 'PENDING', view['order'])
        reordered = json.dumps(json.loads(event)).encode()
        c.check('Stripe: نفس الحدث بعد إعادة تنسيق بيترفض (401)',
                post_webhook(stripe['_id'], reordered, {'stripe-signature': stripe_signature('whsec_e2e_secret', event)}) == 401)
        c.check('Stripe: توقيع قديم (إعادة إرسال) بيترفض (401)',
                post_webhook(stripe['_id'], event, {'stripe-signature': stripe_signature('whsec_e2e_secret', event, int(time.time()) - 900)}) == 401)
        c.check('Stripe: سرّ غلط بيترفض (401)',
                post_webhook(stripe['_id'], event, {'stripe-signature': stripe_signature('whsec_other', event)}) == 401)

        paypal = install('PAYPAL')[0]['installPaymentProvider']['installation']
        must(CONFIGURE, {'i': {'installation': paypal['_id'], 'values': [
            {'key': 'clientId', 'value': 'e2e-client'}, {'key': 'clientSecret', 'value': 'e2e-secret'},
            {'key': 'webhookId', 'value': 'WH-E2E'}, {'key': 'mode', 'value': 'sandbox'}]}}, token, A)
        status = post_webhook(paypal['_id'], json.dumps({'event_type': 'PAYMENT.CAPTURE.COMPLETED', 'resource': {
            'id': 'CAP1', 'status': 'COMPLETED', 'custom_id': newer['code'], 'amount': {'value': '300.00', 'currency_code': 'EGP'}}}).encode())
        c.check('PayPal: إشعار مش متحقَّق منه بيترفض (401 مش 500)', status == 401, status)

    bare = {'host': HOST, 'code': code, 'senderNumber': '01099998888', 'amountMinor': 25000}
    c.rejects('إثبات من غير صورة إيصال مرفوض', q(PROOF, {'i': bare}, s1))
    c.rejects('مفتاح صورة مخترَع مرفوض', proof(s1, code, receiptKey='private/platforms/x/payment-proofs/y/z.png'))

    slot = must(UPLOAD, {'i': {'host': HOST, 'code': code, 'mimetype': 'image/png', 'sizeInBytes': len(RECEIPT_PNG)}}, s1)['createPaymentProofUpload']
    c.check('مفتاح الإيصال خاص وتحت مجلد الطلب', slot['receiptKey'].startswith('private/platforms/') and '/payment-proofs/' in slot['receiptKey'], slot['receiptKey'])
    c.rejects('رابط اتطلب وماترفعش عليه: الإثبات مرفوض', proof(s1, code, receiptKey=slot['receiptKey']))
    c.rejects('مفتاح برّه مجلد الإيصالات (ملف تاني في التخزين) مرفوض',
              proof(s1, code, receiptKey=slot['receiptKey'].replace('/payment-proofs/', '/media/')))
    c.rejects('مسار بيطلع من المجلد (..) مرفوض',
              proof(s1, code, receiptKey=slot['receiptKey'].rsplit('/', 1)[0] + '/../x.png'))

    other_receipt = upload_receipt(s1, HOST, newer['code'])
    c.rejects('إيصال اترفع لطلب تاني مايتقدّمش على الطلب ده', proof(s1, code, receiptKey=other_receipt))

    c.rejects('SVG مش صورة إيصال', q(UPLOAD, {'i': {'host': HOST, 'code': code, 'mimetype': 'image/svg+xml', 'sizeInBytes': 500}}, s1))
    c.rejects('PDF مش صورة إيصال', q(UPLOAD, {'i': {'host': HOST, 'code': code, 'mimetype': 'application/pdf', 'sizeInBytes': 500}}, s1))
    c.rejects('صورة أكبر من ٥MB مرفوضة', q(UPLOAD, {'i': {'host': HOST, 'code': code, 'mimetype': 'image/png', 'sizeInBytes': 6 * 1024 * 1024}}, s1))
    c.rejects('طالب تاني مايطلبش رابط رفع على طلب مش بتاعه', q(UPLOAD, {'i': {'host': HOST, 'code': code, 'mimetype': 'image/png', 'sizeInBytes': 10}}, s2))
    c.rejects('ولا زائر من غير جلسة', q(UPLOAD, {'i': {'host': HOST, 'code': code, 'mimetype': 'image/png', 'sizeInBytes': 10}}))

    data, err = proof(s1, code, reference=f'{REF[:2].lower()} {REF[2:5]}-{REF[5:]}')
    c.check('الإثبات بيحوّل الطلب للمراجعة', not err and data['submitPaymentProof']['order']['status'] == 'AWAITING_REVIEW', err)
    c.rejects('إثبات تاني وهو مستني مرفوض', proof(s1, code))
    c.rejects('طلب تاني على نفس الكورس وهو بيتراجع مرفوض',
              q(CREATE, {'i': {'host': HOST, 'offer': month['_id'], 'method': wallet['_id']}}, s1))
    data, err = q(CREATE, {'i': {'host': HOST, 'offer': month['_id'], 'method': wallet['_id']}}, s2)
    c.check('طالب تاني مالوش دعوة بطلب الأول اللي بيتراجع', not err, err)
    c.rejects('نفس رقم العملية على طلب تاني مرفوض', proof(s1, newer['code'], reference=REF.lower()))

    summary = must('query{ ordersSummary { summary { awaitingReview currency } } }', token=token, platform=A)['ordersSummary']['summary']
    c.check('العدّاد بيقول فيه مراجعة', summary['awaitingReview'] >= 1, summary)
    queue = must('query($i: ApiFindPlatformOrdersInput){ platformOrders(input:$i){ data { _id code student { name } proof { senderNumber reference amountMinor receiptUrl } } } }',
                 {'i': {'status': 'AWAITING_REVIEW', 'search': code}}, token, A)['platformOrders']['data']
    c.check('الطابور فيه الطلب بإثباته', len(queue) == 1 and queue[0]['proof']['reference'] == REF, queue)
    order_id = queue[0]['_id']
    receipt_url = queue[0]['proof']['receiptUrl'] or ''
    time.sleep(1.5)
    left = bucket_keys(slot['receiptKey'].rsplit('/', 1)[0] + '/')
    c.check('الصور اللي اترفعت وماتقدّمتش اتمسحت — فاضل صورة الإثبات بس', len(left) == 1, left)
    c.check('المدرّس بياخد رابطًا موقّعًا لصورة الإيصال', 'X-Amz-Signature' in receipt_url and '/payment-proofs/' in receipt_url, receipt_url[:120])
    c.check('والرابط بيرجّع نفس الصورة', urllib.request.urlopen(receipt_url, timeout=30).read() == RECEIPT_PNG)
    mine = must('query($h: String!, $c: String!){ storeOrder(host:$h, code:$c){ order { proof { receiptUrl } } } }',
                {'h': HOST, 'c': code}, s1)['storeOrder']['order']['proof']
    c.check('والطالب بيشوف إيصاله هو', bool(mine and mine['receiptUrl']), mine)

    c.rejects('منصّة تانية ماتشوفش الطلب', a('query($o: ID!){ platformOrder(order:$o){ success } }', {'o': order_id}, B))
    c.rejects('ولا تقبله', a(APPROVE, {'o': order_id}, B))
    c.rejects('الرفض محتاج سبب', a(REJECT, {'o': order_id, 'r': '  '}))

    data = must(REJECT, {'o': order_id, 'r': 'المبلغ ماوصلش'}, token, A)['rejectOrder']['order']
    c.check('الرفض بيرجّع الطلب بسببه', data['status'] == 'REJECTED' and data['rejectionReason'], data)
    view = must(STORE_ORDER, {'h': HOST, 'c': code}, s1)['storeOrder']
    c.check('الطالب شايف السبب وعدّ المرفوض', view['order']['rejectionReason'] == 'المبلغ ماوصلش' and view['rejectedProofs'] == 1, view)
    data, err = proof(s1, code, reference=REF)
    c.check('رقم عملية الإثبات المرفوض ينفع يتعاد', not err, err)

    data = must(APPROVE, {'o': order_id}, token, A)['approveOrder']['order']
    c.check('القبول = مدفوع', data['status'] == 'PAID' and data['paidAt'], data)
    acc = access(s1, SLUG)
    c.check('الوصول اتفتح ٣٠ يوم', acc['allowed'] and acc['endsAt'], acc)
    c.rejects('القبول مرّتين مرفوض', a(APPROVE, {'o': order_id}))
    data, err = q(CREATE, {'i': {'host': HOST, 'offer': month['_id'], 'method': wallet['_id']}}, s1)
    c.check('بعد القبول: «مشترك بالفعل»', err and 'مشترك' in err, (data, err))
    c.check('الطالب التاني لسه مقفول', not access(s2, SLUG)['allowed'])

    mine = must('query($h: String!){ myOrders(host:$h){ orders { code status } } }', {'h': HOST}, s1)['myOrders']['orders']
    c.check('«طلباتي» فيها الطلب مدفوع', any(o['code'] == code and o['status'] == 'PAID' for o in mine), mine)

    data = must('mutation($o: ID!){ refundOrder(order:$o, reason:"طلب الطالب"){ order { status } } }',
                {'o': order_id}, token, A)['refundOrder']['order']
    c.check('الاسترجاع', data['status'] == 'REFUNDED', data)
    c.check('والوصول اتقفل', not access(s1, SLUG)['allowed'])

    again, err = q(CREATE, {'i': {'host': HOST, 'offer': month['_id'], 'method': wallet['_id']}}, s1)
    c.check('بعد ما الوصول اتقفل: يقدر يطلب تاني', not err, err)
    again_code = again['createOrder']['order']['code']

    lean = lambda **extra: q(PROOF, {'i': {'host': HOST, 'code': again_code, 'senderNumber': '01099998888',
                                           'receiptKey': upload_receipt(s1, HOST, again_code), **extra}}, s1)

    view = must(STORE_ORDER, {'h': HOST, 'c': again_code}, s1)['storeOrder']
    c.check('من غير كود من المدرّس: مفيش كود في التعليمات', all(i['key'] != 'transferCode' for i in view['instructions']), view['instructions'])
    must(CONFIGURE, {'i': {'installation': wallet['_id'], 'values': [{'key': 'transferCode', 'value': 'MATH3'}]}}, token, A)
    view = must(STORE_ORDER, {'h': HOST, 'c': again_code}, s1)['storeOrder']
    c.check('المدرّس حطّ كود: بيظهر للطالب في التعليمات',
            any(i['key'] == 'transferCode' and i['value'] == 'MATH3' for i in view['instructions']), view['instructions'])
    c.rejects('من غير ملاحظة: مرفوض', lean())
    c.rejects('ملاحظة من غير الكود: مرفوض', lean(note='حوّلت من رقم أخويا'))
    data, err = lean(note='math 3 — من رقم أخويا')
    c.check('الكود في الملاحظة (بأي حالة حروف ومسافات): اتقبل، ومن غير مبلغ ولا رقم عملية',
            not err and data['submitPaymentProof']['order']['status'] == 'AWAITING_REVIEW', err)
    row = must('query($i: ApiFindPlatformOrdersInput){ platformOrders(input:$i){ data { proof { amountMinor reference note receiptUrl } } } }',
               {'i': {'search': again_code}}, token, A)['platformOrders']['data'][0]['proof']
    c.check('الإثبات اتسجّل من غير مبلغ، بالملاحظة والصورة',
            row['amountMinor'] is None and row['reference'] is None and 'math 3' in row['note'] and row['receiptUrl'], row)

    must('mutation($i: ID!){ uninstallPaymentInstallation(installation:$i){ success } }', {'i': wallet['_id']}, token, A)
    created['installations'] = [x for x in created['installations'] if x[0] != wallet['_id']]
    view = must(STORE_ORDER, {'h': HOST, 'c': newer['code']}, s1)['storeOrder']
    c.check('طريقة اتشالت = مفيش تعليمات (مايحوّلش على رقم قديم)', view['instructions'] == [], view['instructions'])

finally:
    for installation_id, platform in created['installations']:
        q('mutation($i: ID!){ uninstallPaymentInstallation(installation:$i){ success } }', {'i': installation_id}, token, platform)
    for offer_id in created['offers']:
        q('mutation($o: ID!){ deleteOffer(offer:$o){ success } }', {'o': offer_id}, token, A)
    for course_id in created['courses']:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)

    left = must('query{ paymentCatalog { providers { installations { _id } } } }', token=token, platform=A)['paymentCatalog']['providers']
    c.check('التنضيف: مفيش تثبيتات فاضلة', not any(p['installations'] for p in left), left)

sys.exit(c.done())

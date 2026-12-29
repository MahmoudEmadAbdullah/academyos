import hashlib
import hmac
import json
import os
import random
import time
import urllib.error
import urllib.parse
import urllib.request

from lib import API, Checks, email_staff, must, q, staff_token

c = Checks()
ROOT = API.rsplit('/graphql', 1)[0]
HERE = os.path.dirname(os.path.abspath(__file__))
RUN = int(time.time()) % 10**8

HMAC_FIELDS = ['amount_cents', 'created_at', 'currency', 'error_occured', 'has_parent_transaction', 'id', 'integration_id',
               'is_3d_secure', 'is_auth', 'is_capture', 'is_refunded', 'is_standalone_payment', 'is_voided', 'order.id',
               'owner', 'pending', 'source_data.pan', 'source_data.sub_type', 'source_data.type', 'success']


def read_env():
    values = {}
    try:
        with open(os.path.join(HERE, '..', '.env'), encoding='utf8') as handle:
            for line in handle:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    values[key.strip()] = value.strip().strip('"').strip("'")
    except FileNotFoundError:
        pass
    return {**values, **{k: v for k, v in os.environ.items() if k.startswith('BILLING_PAYMOB_')}}


ENV = read_env()
SECRET = ENV.get('BILLING_PAYMOB_HMAC_SECRET', '')
INTEGRATIONS = [int(part.split(':')[1]) for part in ENV.get('BILLING_PAYMOB_INTEGRATIONS', '').split(',') if ':' in part]


def text(value):
    return '' if value is None else ('true' if value is True else 'false' if value is False else str(value))


def read(obj, path):
    for key in path.split('.'):
        obj = (obj or {}).get(key) if isinstance(obj, dict) else None
    return obj


def sign(obj):
    message = ''.join(text(read(obj, field)) for field in HMAC_FIELDS)
    return hmac.new(SECRET.encode(), message.encode(), hashlib.sha512).hexdigest()


def transaction(payment_id, total, success=True, integration=None, txn=None):
    return {
        'id': txn or random.randint(10**8, 10**9), 'pending': False, 'amount_cents': total, 'success': success,
        'is_auth': False, 'is_capture': False, 'is_standalone_payment': True, 'is_voided': False, 'is_refunded': False,
        'is_3d_secure': True, 'integration_id': integration or (INTEGRATIONS[0] if INTEGRATIONS else 0),
        'has_parent_transaction': False, 'owner': 1, 'created_at': '2026-10-26T12:00:00.000000', 'currency': 'EGP',
        'error_occured': False, 'is_void': False, 'is_refund': False,
        'order': {'id': random.randint(10**6, 10**7), 'merchant_order_id': payment_id},
        'data': {'message': 'Approved' if success else 'Declined'},
        'source_data': {'type': 'card', 'pan': '2346', 'sub_type': 'MasterCard'},
    }


def post_webhook(obj, signature=None, provider='paymob'):
    url = f'{ROOT}/v1/webhooks/billing/{provider}?hmac={signature if signature is not None else sign(obj)}'
    req = urllib.request.Request(url, json.dumps({'type': 'TRANSACTION', 'obj': obj}).encode(), {'content-type': 'application/json'})
    try:
        return urllib.request.urlopen(req, timeout=30).status
    except urllib.error.HTTPError as error:
        return error.code


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def get_return(query):
    url = f'{ROOT}/v1/webhooks/billing/paymob/return?' + urllib.parse.urlencode(query)
    try:
        response = urllib.request.build_opener(NoRedirect).open(url, timeout=30)
        return response.status, response.headers.get('location')
    except urllib.error.HTTPError as error:
        return error.code, error.headers.get('location')


PAYMENT_FIELDS = 'payment { _id status source purpose method amountMinor feeMinor totalMinor subscribed packAdded pack { key amount } settled fulfillmentError checkoutUrl }'
START = 'mutation($i: ApiStartGatewayPaymentInput!){ startGatewayPayment(input:$i){ checkoutUrl ' + PAYMENT_FIELDS + ' } }'
QUOTE = 'query($i: ApiStartGatewayPaymentInput!){ gatewayPaymentQuote(input:$i){ quote { amountMinor feeMinor totalMinor } } }'
ONE = 'query($p: ID!){ myPayment(payment:$p){ ' + PAYMENT_FIELDS + ' } }'
WALLET = 'query{ myWallet { wallet { balanceMinor } } }'


def wait_settled(token, payment_id, seconds=20):
    payment = None
    for _ in range(seconds * 2):
        payment = (must(ONE, {'p': payment_id}, token)['myPayment'] or {}).get('payment')
        if payment and payment['settled']:
            return payment
        time.sleep(0.5)
    return payment


def balance(token):
    return must(WALLET, token=token)['myWallet']['wallet']['balanceMinor']


c.check('إشعار من غير توقيع مرفوض ٤٠١', post_webhook({'id': 1}, signature='') == 401)
c.check('إشعار بتوقيع غلط مرفوض ٤٠١', post_webhook(transaction('0' * 24, 100), signature='ab' * 64) == 401)
c.check('بوابة مش معروفة ٤٠٤', post_webhook({'id': 1}, signature='x', provider='nope') == 404)
c.rejects('قايمة البوابات من غير دخول مرفوضة', q('query{ billingGateways { gateways { key } } }'))

staff = staff_token()
gateways = must('query{ billingGateways { gateways { key methods } } }', token=staff)['billingGateways']['gateways']
if not gateways or not SECRET or not INTEGRATIONS:
    print('\n⏭️  مفيش مفاتيح Paymob في .env (BILLING_PAYMOB_*) — الباقي بيتخطّى')
    raise SystemExit(c.done())

c.check('Paymob متاحة بطرقها', gateways[0]['key'] == 'PAYMOB' and gateways[0]['methods'], gateways)

owner = email_staff(f'e2e-paymob-{RUN}@example.com', 'E2E Paymob')
sub = f'e2e-paymob-{RUN}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Paymob', 'subdomain': sub}}, owner)
platform_id = must('query{ myPlatforms { data { _id subdomain } } }', token=owner)['myPlatforms']['data']
platform_id = next(p['_id'] for p in platform_id if p['subdomain'] == sub)

try:
    quote = must(QUOTE, {'i': {'gateway': 'PAYMOB', 'amountMinor': 50000}}, owner)['gatewayPaymentQuote']['quote']
    c.check('الرسوم سطر لوحده والمحفظة بتاخد المبلغ كامل', quote['amountMinor'] == 50000 and quote['totalMinor'] == 50000 + quote['feeMinor'], quote)
    c.rejects('شحن أقل من الحدّ مرفوض', q(QUOTE, {'i': {'gateway': 'PAYMOB', 'amountMinor': 500}}, owner))

    data, error = q(START, {'i': {'gateway': 'PAYMOB', 'amountMinor': 50000}}, owner)
    started = (data or {}).get('startGatewayPayment') or {}
    first = started.get('payment') or {}
    c.check('رابط دفع حقيقي من Paymob (الصفحة الموحّدة)', 'unifiedcheckout' in started.get('checkoutUrl', ''), error or started)
    c.check('المعاملة pending بنفس الرسوم', first.get('status') == 'PENDING' and first.get('totalMinor') == quote['totalMinor'], first)
    if not first.get('_id'):
        raise SystemExit(c.done())

    c.check('مبلغ مختلف في الإشعار ← مفيش رصيد',
            post_webhook(transaction(first['_id'], first['totalMinor'] - 100)) == 200
            and time.sleep(2) is None and must(ONE, {'p': first['_id']}, owner)['myPayment']['payment']['status'] == 'PENDING')
    c.check('integration مش بتاعتنا ← اتجاهل',
            post_webhook(transaction(first['_id'], first['totalMinor'], integration=1)) == 200
            and time.sleep(2) is None and must(ONE, {'p': first['_id']}, owner)['myPayment']['payment']['status'] == 'PENDING')

    paid_obj = transaction(first['_id'], first['totalMinor'])
    c.check('إشعار موقّع ← ٢٠٠', post_webhook(paid_obj) == 200)
    done = wait_settled(owner, first['_id'])
    c.check('الدفعة اتدفعت بالبطاقة', done and done['status'] == 'PAID' and done['method'] == 'CARD', done)
    c.check('والرصيد زاد ٥٠٠ بالظبط', balance(owner) == 50000)
    c.check('نفس الإشعار تاني ← ٢٠٠ من غير رصيد تاني', post_webhook(paid_obj) == 200 and time.sleep(2) is None and balance(owner) == 50000)
    rows = must('query{ walletTransactions(limit: 3){ transactions { reason amountMinor } } }', token=owner)['walletTransactions']['transactions']
    c.check('حركة واحدة TOP_UP في السجلّ', [r for r in rows if r['reason'] == 'TOP_UP'] == [{'reason': 'TOP_UP', 'amountMinor': 50000}], rows)

    second = must(START, {'i': {'gateway': 'PAYMOB', 'amountMinor': 20000}}, owner)['startGatewayPayment']['payment']
    post_webhook(transaction(second['_id'], second['totalMinor'], success=False))
    failed = wait_settled(owner, second['_id'])
    c.check('محاولة فشلت ← failed بسببها', failed and failed['status'] == 'FAILED', failed)
    post_webhook(transaction(second['_id'], second['totalMinor']))
    retried = None
    for _ in range(40):
        retried = must(ONE, {'p': second['_id']}, owner)['myPayment']['payment']
        if retried['status'] == 'PAID' and retried['settled']:
            break
        time.sleep(0.5)
    c.check('ومحاولة تانية نجحت ← اتدفعت', retried['status'] == 'PAID' and balance(owner) == 70000, retried)

    intent = {'platform': platform_id, 'plan': 'kayan', 'period': 'MONTHLY'}
    price = must('query($i: ApiSubscribeInput!){ quoteSubscription(input:$i){ quote { totalMinor } } }',
                 {'i': {'plan': 'kayan', 'period': 'MONTHLY'}}, owner, sub)['quoteSubscription']['quote']['totalMinor']
    quote = must(QUOTE, {'i': {'gateway': 'PAYMOB', 'intent': intent}}, owner)['gatewayPaymentQuote']['quote']
    c.check('المبلغ = سعر كيان ناقص الرصيد', quote['amountMinor'] == max(price - 70000, 1000), {'price': price, 'quote': quote})
    plan_payment = must(START, {'i': {'gateway': 'PAYMOB', 'intent': intent}}, owner)['startGatewayPayment']['payment']
    post_webhook(transaction(plan_payment['_id'], plan_payment['totalMinor']))
    activated = wait_settled(owner, plan_payment['_id'])
    c.check('الإشعار فعّل الباقة', activated and activated['subscribed'] is True, activated)
    state = must('query{ platformSubscription { subscription { planKey state } } }', token=owner, platform=sub)['platformSubscription']['subscription']
    c.check('المنصّة على كيان', state['planKey'] == 'kayan' and state['state'] == 'ACTIVE', state)

    up = {'platform': platform_id, 'plan': 'sarh', 'period': 'MONTHLY'}
    early = must(START, {'i': {'gateway': 'PAYMOB', 'intent': up}}, owner)['startGatewayPayment']['payment']
    time.sleep(1)
    late = must(START, {'i': {'gateway': 'PAYMOB', 'intent': up}}, owner)['startGatewayPayment']['payment']
    post_webhook(transaction(late['_id'], late['totalMinor']))
    c.check('الرابط التاني اتدفع الأول ← صرح', (wait_settled(owner, late['_id']) or {}).get('subscribed') is True)
    after_late = balance(owner)
    post_webhook(transaction(early['_id'], early['totalMinor']))
    overtaken = wait_settled(owner, early['_id'])
    c.check('والأول اتدفع بعده ← رصيد بسببه مش اشتراك تاني',
            overtaken and overtaken['status'] == 'PAID' and not overtaken['subscribed'] and overtaken['fulfillmentError'], overtaken)
    c.check('والمبلغ كله في المحفظة', balance(owner) == after_late + early['amountMinor'], (after_late, balance(owner)))

    back = must(START, {'i': {'gateway': 'PAYMOB', 'amountMinor': 1000}}, owner)['startGatewayPayment']['payment']
    obj = transaction(back['_id'], back['totalMinor'])
    query = {k: text(read(obj, k)) for k in HMAC_FIELDS if k != 'order.id'}
    query.update({'order': text(obj['order']['id']), 'merchant_order_id': back['_id'], 'hmac': sign(obj)})
    status, location = get_return(query)
    c.check('الرجوع ← ٣٠٢ لصفحة المحفظة بالدفعة', status == 302 and (location or '').endswith(f"/wallet?payment={back['_id']}"), (status, location))
    returned = must(ONE, {'p': back['_id']}, owner)['myPayment']['payment']
    c.check('والدفعة اتعالجت من الرجوع من غير إشعار', returned['status'] == 'PAID' and returned['settled'], returned)
    status, location = get_return({**query, 'hmac': 'ab' * 64, 'merchant_order_id': first['_id']})
    c.check('رجوع بتوقيع غلط ← توجيه بس', status == 302 and (location or '').endswith(f"/wallet?payment={first['_id']}"), (status, location))

    def return_to(path):
        started = must(START, {'i': {'gateway': 'PAYMOB', 'amountMinor': 1000, 'returnPath': path}}, owner)['startGatewayPayment']['payment']
        signed = transaction(started['_id'], started['totalMinor'])
        params = {k: text(read(signed, k)) for k in HMAC_FIELDS if k != 'order.id'}
        params.update({'order': text(signed['order']['id']), 'merchant_order_id': started['_id'], 'hmac': sign(signed)})
        return started['_id'], get_return(params)
    origin_path = f'/platform/{sub}/billing'
    pid, (status, location) = return_to(origin_path)
    c.check('الرجوع للصفحة اللي بدأ منها (الباقات)', status == 302 and (location or '').endswith(f'{origin_path}?payment={pid}'), (status, location))
    pid, (status, location) = return_to('//evil.example/x')
    c.check('مسار برّه الداشبورد ← المحفظة', status == 302 and (location or '').endswith(f'/wallet?payment={pid}') and 'evil' not in (location or ''), (status, location))

    CREDITS = 'query{ atlasCredits { credits { extra } } }'
    buyer = email_staff(f'e2e-paymob-pack-{RUN}@example.com', 'E2E Paymob Pack')
    buyer_sub = f'e2e-pmpack-{RUN}'
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Paymob Pack', 'subdomain': buyer_sub}}, buyer)
    buyer_platform = next(p['_id'] for p in must('query{ myPlatforms { data { _id subdomain } } }', token=buyer)['myPlatforms']['data'] if p['subdomain'] == buyer_sub)
    try:
        packs = must('query{ quotaPacks { packs { key entitlement amount priceMinor } } }', token=buyer, platform=buyer_sub)['quotaPacks']['packs']
        pack = min((p for p in packs if p['entitlement'] == 'atlas_credits'), key=lambda p: p['priceMinor'])
        pack_in = {'platform': buyer_platform, 'pack': pack['key']}
        pq = must(QUOTE, {'i': {'gateway': 'PAYMOB', 'pack': pack_in}}, buyer)['gatewayPaymentQuote']['quote']
        c.check('سعر الحزمة ناقص الرصيد (المحفظة فاضية = السعر كله)', pq['amountMinor'] == max(pack['priceMinor'], 1000), (pack, pq))
        c.rejects('اشتراك وحزمة مع بعض مرفوض',
                  q(QUOTE, {'i': {'gateway': 'PAYMOB', 'pack': pack_in, 'intent': {'platform': buyer_platform, 'plan': 'kayan', 'period': 'MONTHLY'}}}, buyer))
        c.rejects('حزمة لمنصّة مش بتاعتك مرفوضة', q(QUOTE, {'i': {'gateway': 'PAYMOB', 'pack': pack_in}}, owner))
        before = must(CREDITS, token=buyer, platform=buyer_sub)['atlasCredits']['credits']['extra']
        bought = must(START, {'i': {'gateway': 'PAYMOB', 'pack': pack_in, 'returnPath': f'/platform/{buyer_sub}/billing'}}, buyer)['startGatewayPayment']['payment']
        c.check('المعاملة بغرض الحزمة', bought['purpose'] == 'QUOTA_PACK' and bought['pack']['key'] == pack['key'], bought)
        post_webhook(transaction(bought['_id'], bought['totalMinor']))
        settled = wait_settled(buyer, bought['_id'])
        c.check('الإشعار أضاف الحزمة', settled and settled['packAdded'] is True and not settled['fulfillmentError'], settled)
        after = must(CREDITS, token=buyer, platform=buyer_sub)['atlasCredits']['credits']['extra']
        c.check('الكريدت المشحون زاد بكمّية الحزمة', after == before + pack['amount'], (before, after))
        c.check('والمحفظة اتخصم منها سعر الحزمة', balance(buyer) == pq['amountMinor'] - pack['priceMinor'], balance(buyer))
    finally:
        _, error = q('mutation{ deletePlatform { success } }', token=buyer, platform=buyer_sub)
        c.check('تنظيف: منصّة الحزمة اتمسحت', error is None, error)

    c.check('دفعة مستخدم تاني = null', must(ONE, {'p': first['_id']}, staff)['myPayment']['payment'] is None)
    c.rejects('دفع اشتراك منصّة مش بتاعتك مرفوض', q(START, {'i': {'gateway': 'PAYMOB', 'intent': intent}}, staff))
    mine = must('query{ myPayments(limit: 20){ total payments { _id source } } }', token=owner)['myPayments']
    c.check('معاملاتي فيها دفعات البوابة', mine['total'] >= 5 and all(p['source'] == 'GATEWAY' for p in mine['payments']), mine)
finally:
    _, error = q('mutation{ deletePlatform { success } }', token=owner, platform=sub)
    c.check('تنظيف: المنصّة اتمسحت', error is None, error)

raise SystemExit(c.done())

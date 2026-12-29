import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

from lib import API, CONTEXT, RECEIPT_PNG, Checks, e2e_platform, must, q, staff_token

c = Checks()
owner = staff_token()
LEGACY = e2e_platform(owner)
RUN = int(time.time()) % 10**8
NEW = f'e2e-bill-{RUN}'
ADMIN_API = API.rsplit('/graphql', 1)[0] + '/admin/graphql'


MAIN_DOMAIN = os.environ.get('MAIN_DOMAIN', 'academyos.example')


def call(query, variables=None, platform=None, token=owner, api=API):
    headers = {'content-type': 'application/json'}
    if token:
        headers['authorization'] = f'Bearer {token}'
    if platform:
        headers['x-platform'] = platform
    req = urllib.request.Request(api, json.dumps({'query': query, 'variables': variables or {}}).encode(), headers)
    try:
        body = json.loads(urllib.request.urlopen(req).read())
    except urllib.error.HTTPError as e:
        body = json.loads(e.read())
    error = (body.get('errors') or [None])[0]
    ext = (error or {}).get('extensions', {})
    return body.get('data'), (ext.get('code') if error else None), ext.get('details') or {}, (error or {}).get('message')


SUB = 'query{ platformSubscription { subscription { state active planKey planName { ar } startsAt endsAt isOwner } } }'
ENT = 'query{ platformEntitlements { subscription { state } entitlements { key kind group groupLabel { ar en } unit enabled limit used extra label { ar en } } } }'
PLANS = 'query{ billingPlans { plans { key kind recommended name { ar en } prices { monthly quarterly yearly } features { ar en } entitlements { key enabled limit } } } }'
CREATE_COURSE = 'mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id } } }'


def rejected(name, result, code):
    data, got, details, message = result
    c.check(name, got == code, f'المتوقّع {code} والراجع {got} — {message or data}')
    return details


data, code, _, message = call(PLANS, token=None)
plans = {p['key']: p for p in (data or {}).get('billingPlans', {}).get('plans', [])}
c.check('الباقات من غير دخول: نواة · كيان · صرح بالترتيب', list(plans) == ['nawa', 'kayan', 'sarh'], message or list(plans))
c.check('التجربة مش في صفحة الأسعار', 'trial' not in plans)
c.check('نقاط كل باقة مخزّنة باللغتين',
        bool(plans) and all(p['features'] and all(f['ar'] and f['en'] for f in p['features']) for p in plans.values()))
if plans:
    c.check('أسعار نواة زي المعلن بالظبط (٣٩٩ · ١٬٠٨٠ · ٣٬٨٣٠)',
            plans['nawa']['prices'] == {'monthly': 39900, 'quarterly': 108000, 'yearly': 383000}, plans['nawa']['prices'])
    c.check('أسعار صرح (٢٬٤٩٩ · ٦٬٧٥٠ · ٢٣٬٩٩٠)',
            plans['sarh']['prices'] == {'monthly': 249900, 'quarterly': 675000, 'yearly': 2399000}, plans['sarh']['prices'])
    c.check('كيان هي المرشّحة', plans['kayan']['recommended'] and not plans['nawa']['recommended'])
    keys = [sorted(e['key'] for e in p['entitlements']) for p in plans.values()]
    c.check('كل الباقات بنفس صفوف الاستحقاقات', keys[0] == keys[1] == keys[2] and len(keys[0]) >= 16, len(keys[0]))
    sarh = {e['key']: e for e in plans['sarh']['entitlements']}
    c.check('«من غير حدّ» بيطلع -1', sarh['courses']['limit'] == -1, sarh['courses'])

data, code, _, message = call(SUB, platform=LEGACY)
legacy = (data or {}).get('platformSubscription', {}).get('subscription') or {}
legacy['state'] = (legacy.get('state') or '').lower()
c.check('منصّة قديمة من غير اشتراك: حالتها بتتقري', legacy.get('state') in ('legacy', 'trialing', 'expired', 'active'), message)
if legacy.get('state') == 'legacy':
    c.check('والفوترة ماتفعّلتش عليها: شغّالة ومن غير باقة', legacy['active'] and legacy['planKey'] is None, legacy)
    data, code, _, message = call(ENT, platform=LEGACY)
    rows = {e['key']: e for e in (data or {}).get('platformEntitlements', {}).get('entitlements', [])}
    c.check('ومن غير قيود (حدودها -1 ومزاياها مفتوحة)',
            bool(rows) and rows['team_members']['limit'] == -1 and rows['coupons']['enabled'] is True, message)
else:
    print('   ↳ BILLING_LAUNCH_AT متظبّط — المنصّة القديمة على تجربة محسوبة:', legacy.get('state'))

c.check('من غير توكن: اشتراك المنصّة مرفوض', call(SUB, platform=LEGACY, token=None)[1] is not None)

mine = must('query{ myPlatforms { data { subdomain } } }', token=owner)['myPlatforms']['data']
created = False
try:
    if len(mine) >= 10:
        print('   ↳ الحساب على حدّ المنصّات — فحوص المنصّة الجديدة اتخطّت')
    else:
        before = datetime.now(timezone.utc)
        must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }',
             {'i': {'name': f'E2E Billing {RUN}', 'subdomain': NEW}}, owner)
        created = True

        data, code, _, message = call(SUB, platform=NEW)
        sub = (data or {}).get('platformSubscription', {}).get('subscription') or {}
        sub['state'] = (sub.get('state') or '').lower()
        c.check('منصّة جديدة بتتولد على التجربة', sub.get('state') == 'trialing' and sub.get('planKey') == 'trial', message or sub)
        c.check('وشغّالة، والمنادي مالكها', sub.get('active') is True and sub.get('isOwner') is True, sub)
        if sub.get('endsAt'):
            ends = datetime.fromisoformat(sub['endsAt'].replace('Z', '+00:00'))
            days = (ends - before).total_seconds() / 86400
            c.check('التجربة سبع أيام من دلوقتي', 6.99 < days < 7.01, days)

        data, code, _, message = call(
            'query($h: String!){ renderPage(host:$h, path:"/"){ platform { branded } } }',
            {'h': f'{NEW}.{MAIN_DOMAIN}'}, token=None)
        c.check('الشارة بتمشي مع الباقة: التجربة فاتحة إزالتها',
                ((data or {}).get('renderPage') or {}).get('platform', {}).get('branded') is False, message or data)

        data, code, _, message = call(ENT, platform=NEW)
        rows = {e['key']: e for e in (data or {}).get('platformEntitlements', {}).get('entitlements', [])}
        c.check('استحقاقات التجربة راجعة كلها', len(rows) >= 16, message or len(rows))
        if rows:
            c.check('الحدّ بقيمته والمستعمَل منه (كورسان، صفر مستعمَل)',
                    rows['courses']['limit'] == 2 and rows['courses']['used'] == 0, rows['courses'])
            c.check('مقعد فريق واحد ومستعمَله صفر — المالك مش مقعد',
                    rows['team_members']['limit'] == 1 and rows['team_members']['used'] == 0, rows['team_members'])
            c.check('كل مزايا التجربة مفتوحة — المجرّب يشوف المنتج كله',
                    all(e['enabled'] is True for e in rows.values() if e['kind'] == 'FEATURE'),
                    [k for k, e in rows.items() if e['kind'] == 'FEATURE' and not e['enabled']])
            c.check('وكل حدّ أكبر من صفر', all(e['limit'] for e in rows.values() if e['kind'] != 'FEATURE'),
                    [k for k, e in rows.items() if e['kind'] != 'FEATURE' and not e['limit']])
            c.check('الميزة `enabled` والحدّ `limit` — واحد بس متملّي',
                    rows['coupons']['enabled'] is True and rows['coupons']['limit'] is None
                    and rows['courses']['enabled'] is None, rows['coupons'])
            c.check('الحصّة بمستعمَلها (كريدت أطلس ٥٠٠ في الشهر، صفر مستعمَل)',
                    rows['atlas_credits']['limit'] == 500 and rows['atlas_credits']['used'] == 0, rows['atlas_credits'])
            c.check('المفتاح القديم (عدّ الرسائل) مابقاش بيطلع', 'atlas_messages' not in rows)
            data, code, _, message = call('query{ atlasCredits { credits { limit used extra remaining tokensPerCredit } } }', platform=NEW)
            credits = (data or {}).get('atlasCredits', {}).get('credits') or {}
            c.check('رصيد كريدت أطلس: الباقي = حصّة الشهر + المشترى، والكريدت بألف توكن',
                    credits.get('remaining') == 500 and credits.get('extra') == 0 and credits.get('tokensPerCredit') == 1000, message or credits)
            c.check('الاسم باللغتين والتجميع', rows['custom_domains']['label']['en'] == 'Custom domains'
                    and rows['custom_domains']['group'] == 'brand', rows['custom_domains'])

        made = call('mutation($i: ApiSaveCouponInput!){ saveCoupon(input:$i){ coupon { _id } } }',
                    {'i': {'code': f'BILL{RUN}', 'kind': 'PERCENT', 'value': 10}}, NEW)
        c.check('كوبون في التجربة بيتعمل', made[1] is None, made[3])
        leak = call('query($i: ApiTraceLeakInput!){ traceLeak(input:$i){ message } }', {'i': {'digits': '12345678'}}, NEW)
        c.check('كاشف التسريب في التجربة شغّال', leak[1] is None, leak[3])
        ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }'
        role = call(ROLE, {'i': {'title': f'e2e billing {RUN}', 'actions': ['PLATFORM_COURSES_READ']}}, NEW)
        c.check('أول دور مخصّص جوّه الحدّ بيتعمل', role[1] is None, role[3])
        details = rejected('الدور التاني ← الحدّ اتوصل',
                           call(ROLE, {'i': {'title': f'e2e billing b {RUN}', 'actions': ['PLATFORM_COURSES_READ']}}, NEW),
                           'LIMIT_REACHED')
        c.check('والتفاصيل فيها المفتاح والباقة', details.get('entitlement') == 'custom_roles' and details.get('plan') == 'trial', details)

        first = call(CREATE_COURSE, {'i': {'title': f'فوترة ١ {RUN}'}}, NEW)
        second = call(CREATE_COURSE, {'i': {'title': f'فوترة ٢ {RUN}'}}, NEW)
        c.check('أول كورسين جوّه الحدّ بيتعملوا', first[1] is None and second[1] is None, first[3] or second[3])
        details = rejected('التالت ← الحدّ اتوصل', call(CREATE_COURSE, {'i': {'title': f'فوترة ٣ {RUN}'}}, NEW), 'LIMIT_REACHED')
        c.check('والتفاصيل: ٢ من ٢', details.get('limit') == 2 and details.get('used') == 2, details)

        data, _, _, _ = call(ENT, platform=NEW)
        rows = {e['key']: e for e in (data or {}).get('platformEntitlements', {}).get('entitlements', [])}
        c.check('والمستعمَل في صفحة الباقة بقى ٢', bool(rows) and rows['courses']['used'] == 2, rows.get('courses'))

        data, code, _, message = call('query{ myWallet { wallet { balanceMinor currency } } }')
        wallet = (data or {}).get('myWallet', {}).get('wallet') or {}
        c.check('المحفظة بتتعمل عند أول سؤال، بالجنيه', wallet.get('currency') == 'EGP' and isinstance(wallet.get('balanceMinor'), int), message)
        balance = wallet.get('balanceMinor', 0)
        c.check('المحفظة من غير توكن مرفوضة', call('query{ myWallet { wallet { balanceMinor } } }', token=None)[1] is not None)

        QUOTE = """query($i: ApiSubscribeInput!){ quoteSubscription(input:$i){ quote {
                     kind priceMinor creditMinor totalMinor balanceMinor shortfallMinor startsAt endsAt } } }"""
        data, code, _, message = call(QUOTE, {'i': {'plan': 'kayan', 'period': 'QUARTERLY'}}, NEW)
        quote = (data or {}).get('quoteSubscription', {}).get('quote') or {}
        c.check('معاينة من التجربة: اشتراك جديد بالثمن كامل (كيان ربع سنوي ٢٬٧٠٠)',
                quote.get('kind') == 'NEW' and quote.get('totalMinor') == 270000 and quote.get('creditMinor') == 0, message or quote)
        c.check('والمعاينة بتقول الرصيد والناقص', quote.get('balanceMinor') == balance
                and quote.get('shortfallMinor') == max(0, 270000 - balance), quote)
        c.check('باقة مش موجودة في المعاينة مرفوضة', call(QUOTE, {'i': {'plan': 'nope', 'period': 'MONTHLY'}}, NEW)[1] is not None)
        c.check('التجربة ماتتشترّيش', call(QUOTE, {'i': {'plan': 'trial', 'period': 'MONTHLY'}}, NEW)[1] is not None)

        SUBSCRIBE = 'mutation($i: ApiSubscribeInput!){ subscribe(input:$i){ scheduled balanceMinor subscription { state planKey } } }'
        if balance < 39900:
            details = rejected('اشتراك والرصيد مايكفّيش ← الرصيد غير كافٍ',
                               call(SUBSCRIBE, {'i': {'plan': 'nawa', 'period': 'MONTHLY'}}, NEW), 'INSUFFICIENT_BALANCE')
            c.check('والتفاصيل: المطلوب والمتاح والنقص', details.get('requiredMinor') == 39900
                    and details.get('availableMinor') == balance and details.get('shortfallMinor') == 39900 - balance, details)
            data, _, _, _ = call(SUB, platform=NEW)
            still = (data or {}).get('platformSubscription', {}).get('subscription') or {}
            c.check('والتجربة فضلت زي ما هي', (still.get('state') or '').lower() == 'trialing', still)
            data, _, _, _ = call('query{ myWallet { wallet { balanceMinor } } }')
            c.check('والرصيد مااتحرّكش', (data or {}).get('myWallet', {}).get('wallet', {}).get('balanceMinor') == balance)

        rejected('إيقاف التجديد على تجربة ← مفيش اشتراك مدفوع',
                 call('mutation{ setSubscriptionAutoRenew(enabled:false){ subscription { autoRenew } } }', platform=NEW), 'NOT_FOUND')

        data, code, _, message = call('query{ walletTransactions { total transactions { _id direction reason amountMinor } } }')
        c.check('سجلّ الحركات بيتقري', code is None and isinstance((data or {}).get('walletTransactions', {}).get('total'), int), message)
        c.check('وسائل التحويل بتتقري', call('query{ transferMethods { methods { _id kind number label { ar } } } }')[1] is None)

        upload = call('mutation($i: ApiCreateTopUpProofUploadInput!){ createTopUpProofUpload(input:$i){ uploadUrl proofKey } }',
                      {'i': {'mimetype': 'image/png', 'sizeInBytes': len(RECEIPT_PNG)}})
        key = ((upload[0] or {}).get('createTopUpProofUpload') or {}).get('proofKey', '')
        c.check('رابط رفع الإيصال تحت مجلد المستخدم الخاص', key.startswith('private/users/') and '/topup-proofs/' in key, upload[3] or key)
        c.check('نوع ملف غير الصور مرفوض',
                call('mutation($i: ApiCreateTopUpProofUploadInput!){ createTopUpProofUpload(input:$i){ proofKey } }',
                     {'i': {'mimetype': 'image/svg+xml', 'sizeInBytes': 100}})[1] is not None)
        c.check('طلب شحن على وسيلة مش موجودة مرفوض',
                call('mutation($i: ApiCreateTopUpRequestInput!){ createTopUpRequest(input:$i){ request { _id } } }',
                     {'i': {'amountMinor': 50000, 'method': '0' * 24, 'senderNumber': '01000000000', 'proofKey': key or 'x'}})[1] is not None)

        data, code, _, message = call('query{ quotaPacks { packs { key entitlement name { ar en } amount priceMinor } } }', platform=NEW)
        packs = (data or {}).get('quotaPacks', {}).get('packs', [])
        c.check('الحِزم بتتقري، باسمها باللغتين ولحصّة شهرية',
                bool(packs) and all(p['name']['ar'] and p['name']['en'] and p['amount'] > 0 and p['priceMinor'] > 0
                                    and p['entitlement'] in ('atlas_credits', 'ai_essay_grading') for p in packs), message or packs)
        if packs:
            BUY = 'mutation($p: String!){ buyQuotaPack(pack:$p){ added extra balanceMinor } }'
            dear = max(packs, key=lambda p: p['priceMinor'])
            if balance < dear['priceMinor']:
                details = rejected('شراء حزمة ورصيد المحفظة مايكفّيش', call(BUY, {'p': dear['key']}, NEW), 'INSUFFICIENT_BALANCE')
                c.check('والتفاصيل: المطلوب والناقص', details.get('requiredMinor') == dear['priceMinor']
                        and details.get('shortfallMinor') == dear['priceMinor'] - balance, details)
                c.check('والرصيد مااتحرّكش', call('query{ myWallet { wallet { balanceMinor } } }')[0]['myWallet']['wallet']['balanceMinor'] == balance)
            c.check('حزمة مش موجودة مرفوضة', call(BUY, {'p': 'nope-pack'}, NEW)[1] is not None)
            c.check('شراء من غير توكن مرفوض', call(BUY, {'p': dear['key']}, NEW, token=None)[1] is not None)
            data, _, _, _ = call(ENT, platform=NEW)
            quota = {e['key']: e for e in (data or {}).get('platformEntitlements', {}).get('entitlements', [])}
            c.check('والرصيد المشترى صفر — الشراء المرفوض ماضافش حاجة',
                    bool(quota) and quota['atlas_credits'].get('extra') == 0, quota.get('atlas_credits'))

        c.check('قراءة عادية مابتتأثّرش بالباقة', call('query{ teamRoles { roles { _id } } }', platform=NEW)[1] is None)

        data, _, _, _ = call(ENT, platform=LEGACY)
        other = {e['key']: e for e in (data or {}).get('platformEntitlements', {}).get('entitlements', [])}
        data, _, _, _ = call(ENT, platform=NEW)
        mine_now = {e['key']: e for e in (data or {}).get('platformEntitlements', {}).get('entitlements', [])}
        c.check('استخدام منصّة مابيتعدّش على التانية',
                bool(other) and bool(mine_now) and other['courses']['used'] != mine_now['courses']['used'],
                (other.get('courses'), mine_now.get('courses')))
        c.check('النص المعروض جاي باللغتين مع عنوان مجموعته',
                bool(mine_now) and all(e['label']['ar'] and e['label']['en'] and e['groupLabel']['ar'] and e['groupLabel']['en']
                                       for e in mine_now.values()))

    grant = 'mutation($i: AdminGrantSubscriptionInput!){ grantPlatformSubscription(input:$i){ subscription { planKey } } }'
    variables = {'i': {'platform': '0' * 24, 'plan': 'kayan', 'period': 'MONTHLY', 'method': 'COMPLIMENTARY', 'reason': 'e2e'}}
    for name, doc in (('الباقات', '{ billingPlans { plans { key } } }'), ('صفّ الشحن', '{ topUpRequests { total } }'),
                      ('وسائل التحويل', '{ transferMethods { methods { _id } } }')):
        c.check(f'بوابة الأدمن — {name}: موظّف منصّة مرفوض', call(doc, api=ADMIN_API)[1] is not None)
    c.check('تعديل رصيد: موظّف منصّة مرفوض',
            call('mutation($i: AdminAdjustWalletInput!){ adjustWallet(input:$i){ balanceMinor } }',
                 {'i': {'user': '0' * 24, 'amountMinor': 100000, 'note': 'x'}}, api=ADMIN_API)[1] is not None)
    c.check('مراجعة شحن: موظّف منصّة مرفوض',
            call('mutation($i: AdminReviewTopUpInput!){ reviewTopUpRequest(input:$i){ balanceMinor } }',
                 {'i': {'request': '0' * 24, 'approve': True}}, api=ADMIN_API)[1] is not None)
    c.check('تعديل باقة: موظّف منصّة مرفوض',
            call('mutation($i: AdminUpdateBillingPlanInput!){ updateBillingPlan(input:$i){ plan { key } } }',
                 {'i': {'key': 'nawa', 'recommended': True}}, api=ADMIN_API)[1] is not None)
    c.check('تفعيل اشتراك: موظّف منصّة مرفوض', call(grant, variables, api=ADMIN_API)[1] is not None)
    c.check('تفعيل اشتراك: من غير توكن مرفوض', call(grant, variables, token=None, api=ADMIN_API)[1] is not None)
    data, code, _, message = call('{ __type(name: "Mutation") { fields { name } } }', api=API)
    names = [f['name'] for f in ((data or {}).get('__type') or {}).get('fields', [])]
    c.check('وتفعيل الاشتراك مش في بوابة المنصّات أصلًا', bool(names) and 'grantPlatformSubscription' not in names, message)
finally:
    if created:
        _, code, _, message = call('mutation{ deletePlatform { success } }', platform=NEW)
        c.check('تنظيف: المنصّة اتمسحت', code is None, message)


def admin_flow(email, password):
    def adm(query, variables=None, token=None):
        return call(query, variables, token=token, api=ADMIN_API)

    data, code, _, message = adm(
        'mutation($i: AdminLoginInput!){ login(input:$i){ tokens { accessToken } } }',
        {'i': {'type': 'EMAIL', 'identifier': email, 'password': password, 'context': CONTEXT}})
    admin = ((data or {}).get('login') or {}).get('tokens', {}).get('accessToken')
    c.check('دخول الأدمن', bool(admin), message)
    if not admin:
        return

    sub = f'e2e-pay-{RUN}'
    method_id = None
    made = False
    promo_id = None
    promo_sub = f'e2e-promo-{RUN}'
    promo_made = False
    start = (call('query{ myWallet { wallet { balanceMinor } } }')[0] or {})['myWallet']['wallet']['balanceMinor']
    user_id = must('query{ me { user { _id } } }', token=owner)['me']['user']['_id']
    try:
        data, code, _, message = adm(
            'mutation($i: AdminSaveTransferMethodInput!){ saveTransferMethod(input:$i){ method { _id active } } }',
            {'i': {'kind': 'WALLET', 'label': {'ar': f'محفظة اختبار {RUN}', 'en': f'Test wallet {RUN}'},
                   'number': f'010{RUN:08d}', 'holderName': 'AcademyOS E2E',
                   'instructions': {'ar': 'حوّل ثم ارفع الإيصال', 'en': 'Transfer then upload the receipt'}}}, admin)
        method_id = ((data or {}).get('saveTransferMethod') or {}).get('method', {}).get('_id')
        c.check('الأدمن بيضيف وسيلة تحويل', bool(method_id), message)
        shown = (call('query{ transferMethods { methods { _id number } } }')[0] or {})['transferMethods']['methods']
        c.check('والمستخدم بيشوفها برقمها', any(m['_id'] == method_id for m in shown))

        must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }',
             {'i': {'name': f'E2E Pay {RUN}', 'subdomain': sub}}, owner)
        made = True
        platform_id = next(p['_id'] for p in must('query{ myPlatforms { data { _id subdomain } } }', token=owner)['myPlatforms']['data']
                           if p['subdomain'] == sub)

        up = must('mutation($i: ApiCreateTopUpProofUploadInput!){ createTopUpProofUpload(input:$i){ uploadUrl proofKey } }',
                  {'i': {'mimetype': 'image/png', 'sizeInBytes': len(RECEIPT_PNG)}}, owner)['createTopUpProofUpload']
        urllib.request.urlopen(urllib.request.Request(up['uploadUrl'], RECEIPT_PNG, {'content-type': 'image/png'}, method='PUT'), timeout=30)

        CREATE = 'mutation($i: ApiCreateTopUpRequestInput!){ createTopUpRequest(input:$i){ request { _id status purpose planKey } } }'
        body = {'amountMinor': 300000, 'method': method_id, 'senderNumber': '01012345678', 'reference': f'fx-{RUN}',
                'proofKey': up['proofKey'], 'intent': {'platform': platform_id, 'plan': 'kayan', 'period': 'QUARTERLY'}}
        c.check('مفتاح إيصال برّه مجلد المستخدم مرفوض',
                call(CREATE, {'i': {**body, 'proofKey': 'private/users/' + '0' * 24 + '/topup-proofs/x.png'}})[1] is not None)
        data, code, _, message = call(CREATE, {'i': body})
        request = ((data or {}).get('createTopUpRequest') or {}).get('request') or {}
        c.check('طلب شحن غرضه اشتراك ← قيد المراجعة', request.get('status') == 'AWAITING_REVIEW' and request.get('purpose') == 'SUBSCRIPTION', message)
        c.check('نفس رقم العملية مرّة تانية مرفوض', call(CREATE, {'i': {**body, 'reference': f'FX {RUN}'}})[1] is not None)

        data, _, _, message = adm('query{ topUpRequests(status: AWAITING_REVIEW, limit: 100){ requests { _id amountMinor proofUrl planKey user { email } } } }', None, admin)
        row = next((r for r in ((data or {}).get('topUpRequests') or {}).get('requests', []) if r['_id'] == request.get('_id')), None)
        c.check('الطلب في صفّ المراجعة برابط الإيصال وصاحبه', bool(row) and bool(row['proofUrl']) and row['planKey'] == 'kayan', message)

        REVIEW = """mutation($i: AdminReviewTopUpInput!){ reviewTopUpRequest(input:$i){ balanceMinor subscribed subscribeError
                      request { status approvedMinor } } }"""
        c.check('رفض من غير سبب مرفوض', adm(REVIEW, {'i': {'request': request['_id'], 'approve': False}}, admin)[1] is not None)
        data, code, _, message = adm(REVIEW, {'i': {'request': request['_id'], 'approve': True, 'approvedMinor': 280000}}, admin)
        review = (data or {}).get('reviewTopUpRequest') or {}
        c.check('موافقة بالمبلغ اللي وصل (٢٬٨٠٠ مش ٣٬٠٠٠) والاشتراك اتفعّل',
                review.get('subscribed') is True and review.get('request', {}).get('approvedMinor') == 280000, message or review)
        c.check('الرصيد = السابق + ٢٬٨٠٠ − ٢٬٧٠٠', review.get('balanceMinor') == start + 280000 - 270000, review.get('balanceMinor'))
        c.check('مراجعة نفس الطلب مرّة تانية مرفوضة', adm(REVIEW, {'i': {'request': request['_id'], 'approve': True}}, admin)[1] is not None)
        mine = (call('query{ myPayments(limit: 5){ payments { source status method amountMinor feeMinor subscribed } } }')[0] or {}).get('myPayments') or {}
        transfer = next((p for p in mine.get('payments', []) if p['source'] == 'TRANSFER'), None)
        c.check('والموافقة اتسجّلت معاملة transfer بالمبلغ اللي وصل ومن غير رسوم',
                bool(transfer) and transfer['status'] == 'PAID' and transfer['amountMinor'] == 280000
                and transfer['feeMinor'] == 0 and transfer['subscribed'] is True, transfer)

        state = (call(SUB, platform=sub)[0] or {})['platformSubscription']['subscription']
        c.check('المنصّة على كيان وشغّالة', state['planKey'] == 'kayan' and state['active'] and state['state'] == 'ACTIVE', state)
        rows = (call('query{ walletTransactions(limit: 5){ transactions { direction reason amountMinor balanceAfterMinor } } }')[0] or {})['walletTransactions']['transactions']
        c.check('السجلّ فيه الشحن ثم الاشتراك برصيدهم بعد الحركة',
                len(rows) >= 2 and rows[0]['reason'] == 'SUBSCRIPTION' and rows[0]['amountMinor'] == 270000
                and rows[1]['reason'] == 'TOP_UP' and rows[1]['amountMinor'] == 280000
                and rows[0]['balanceAfterMinor'] == start + 10000, rows[:2])

        quote = (call("""query($i: ApiSubscribeInput!){ quoteSubscription(input:$i){ quote { kind creditMinor totalMinor } } }""",
                      {'i': {'plan': 'sarh', 'period': 'MONTHLY'}}, sub)[0] or {})['quoteSubscription']['quote']
        c.check('معاينة ترقية: رصيد الأيام الباقية بيتطرح', quote['kind'] == 'UPGRADE' and 0 < quote['creditMinor'] <= 270000
                and quote['totalMinor'] == 249900 - quote['creditMinor'] or quote['kind'] == 'SCHEDULED', quote)
        down = call('mutation($i: ApiSubscribeInput!){ subscribe(input:$i){ scheduled subscription { planKey nextPlanKey } } }',
                    {'i': {'plan': 'nawa', 'period': 'MONTHLY'}}, sub)
        result = (down[0] or {}).get('subscribe') or {}
        c.check('النزول بيتأجّل والباقة الحالية بتفضل', result.get('scheduled') is True
                and result.get('subscription', {}).get('planKey') == 'kayan' and result['subscription']['nextPlanKey'] == 'nawa', down[3] or result)
        off = call('mutation{ setSubscriptionAutoRenew(enabled:false){ subscription { autoRenew nextPlanKey } } }', platform=sub)
        c.check('إيقاف التجديد بيلغي التغيير المأجّل',
                ((off[0] or {}).get('setSubscriptionAutoRenew') or {}).get('subscription') == {'autoRenew': False, 'nextPlanKey': None}, off[3])

        c.check('كوبون على كيان بيتقبل (الميزة اتفتحت)',
                call('mutation($i: ApiSaveCouponInput!){ saveCoupon(input:$i){ coupon { _id } } }',
                     {'i': {'code': f'PAY{RUN}', 'kind': 'PERCENT', 'value': 10}}, sub)[1] is None)

        OVERRIDE = 'mutation($i: AdminSetEntitlementOverrideInput!){ setEntitlementOverride(input:$i){ success } }'
        c.check('استثناء بنوع غلط مرفوض', adm(OVERRIDE, {'i': {'platform': platform_id, 'value': {'key': 'courses', 'enabled': True}}}, admin)[1] is not None)
        c.check('استثناء: كورسان بس للمنصّة دي', adm(OVERRIDE, {'i': {'platform': platform_id, 'value': {'key': 'courses', 'limit': 2},
                                                               'reason': 'e2e'}}, admin)[1] is None)
        rows = {e['key']: e for e in (call(ENT, platform=sub)[0] or {})['platformEntitlements']['entitlements']}
        c.check('والاستثناء بيغلب الباقة (٢ بدل ٥٠)', rows['courses']['limit'] == 2, rows['courses'])
        adm('mutation($p: ID!, $k: String!){ removeEntitlementOverride(platform:$p, key:$k){ success } }', {'p': platform_id, 'k': 'courses'}, admin)
        rows = {e['key']: e for e in (call(ENT, platform=sub)[0] or {})['platformEntitlements']['entitlements']}
        c.check('وبعد حذفه بترجع قيمة الباقة', rows['courses']['limit'] == 50, rows['courses'])

        GRANT = 'mutation($i: AdminGrantSubscriptionInput!){ grantPlatformSubscription(input:$i){ subscription { planKey period payment } } }'
        grant_input = lambda **extra: {'i': {'platform': platform_id, 'plan': 'sarh', 'period': 'MONTHLY', **extra}}
        c.check('تفعيل من غير سبب مرفوض', adm(GRANT, grant_input(method='COMPLIMENTARY', reason=' '), admin)[1] is not None)
        c.check('«استلمت مبلغًا» من غير المبلغ مرفوض', adm(GRANT, grant_input(method='OFFLINE', reason='e2e كاش'), admin)[1] is not None)
        c.check('طريقة غير التفعيلين مرفوضة', adm(GRANT, grant_input(method='CARD', reason='e2e'), admin)[1] is not None)
        data, code, _, message = adm(GRANT, grant_input(method='OFFLINE', amountMinor=150000, reason='e2e كاش في المكتب'), admin)
        granted = ((data or {}).get('grantPlatformSubscription') or {}).get('subscription') or {}
        c.check('تفعيل الإدارة بيبدّل الباقة من غير خصم', granted.get('planKey') == 'sarh', message)
        PAYMENTS = 'query($i: AdminFindPaymentsInput){ billingPayments(input:$i){ data { _id source status method amountMinor totalMinor reason subscription actor { _id } } totals { paidMinor } } }'
        rows = ((adm(PAYMENTS, {'i': {'platform': platform_id, 'source': 'ADMIN'}}, admin)[0] or {}).get('billingPayments') or {}).get('data') or []
        row = next((r for r in rows if r['_id'] == granted.get('payment')), None)
        c.check('والتفعيل اتسجّل معاملة admin مدفوعة بمبلغها وسببه',
                bool(row) and row['status'] == 'PAID' and row['method'] == 'OFFLINE' and row['amountMinor'] == 150000
                and row['reason'] == 'e2e كاش في المكتب' and row['subscription'] and row['actor'], row)
        data, code, _, message = adm(GRANT, grant_input(method='COMPLIMENTARY', reason='e2e تعويض'), admin)
        free = ((data or {}).get('grantPlatformSubscription') or {}).get('subscription') or {}
        rows = ((adm(PAYMENTS, {'i': {'platform': platform_id, 'source': 'ADMIN'}}, admin)[0] or {}).get('billingPayments') or {}).get('data') or []
        row = next((r for r in rows if r['_id'] == free.get('payment')), None)
        c.check('والمجّاني معاملة بصفر', bool(row) and row['method'] == 'COMPLIMENTARY' and row['amountMinor'] == 0, row or message)
        c.check('تفعيل التجربة يدويًّا مرفوض', adm(GRANT, {'i': {'platform': platform_id, 'plan': 'trial', 'period': 'MONTHLY', 'method': 'COMPLIMENTARY', 'reason': 'e2e'}}, admin)[1] is not None)

        SAVE_PROMO = 'mutation($i: AdminSavePromoCodeInput!){ savePromoCode(input:$i){ promoCode { _id code usedCount state locked } } }'
        PROMOS = 'query($i: AdminFindPromoCodesInput){ promoCodes(input:$i){ data { _id usedCount state locked } } }'
        QUOTE = 'query($i: ApiSubscribeInput!){ quoteSubscription(input:$i){ quote { kind priceMinor totalMinor discountMinor promoCode } } }'
        SUBSCRIBE = 'mutation($i: ApiSubscribeInput!){ subscribe(input:$i){ scheduled balanceMinor subscription { planKey } } }'
        promo_code = f'E2E{RUN}'[:24]
        promo_body = {'code': promo_code.lower(), 'description': 'e2e', 'kind': 'PERCENT', 'value': 50, 'plans': ['nawa'], 'maxUses': 1}

        c.check('كود ١٠٠٪ مرفوض', adm(SAVE_PROMO, {'i': {**promo_body, 'value': 100}}, admin)[1] is not None)
        c.check('كود بباقة مش موجودة مرفوض', adm(SAVE_PROMO, {'i': {**promo_body, 'plans': ['no-such-plan']}}, admin)[1] is not None)
        data, code, _, message = adm(SAVE_PROMO, {'i': promo_body}, admin)
        promo = ((data or {}).get('savePromoCode') or {}).get('promoCode') or {}
        promo_id = promo.get('_id')
        c.check('الأدمن بينشئ كودًا وبيتطبّع لحروف كبيرة', bool(promo_id) and promo.get('code') == promo_code.upper() and promo.get('state') == 'ACTIVE', message)
        c.check('نفس الكود مرّة تانية مرفوض', adm(SAVE_PROMO, {'i': promo_body}, admin)[1] is not None)
        c.check('إنشاء كود من غير توكن أدمن مرفوض', adm(SAVE_PROMO, {'i': {**promo_body, 'code': f'X{RUN}'[:24]}}, owner)[1] is not None)

        must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }',
             {'i': {'name': f'E2E Promo {RUN}', 'subdomain': promo_sub}}, owner)
        promo_made = True
        plain = (call(QUOTE, {'i': {'plan': 'nawa', 'period': 'MONTHLY'}}, promo_sub)[0] or {})['quoteSubscription']['quote']
        c.check('من غير كود: مفيش خصم', plain['discountMinor'] == 0 and plain['promoCode'] is None and plain['totalMinor'] == plain['priceMinor'], plain)

        data, code, _, message = call(QUOTE, {'i': {'plan': 'nawa', 'period': 'MONTHLY', 'code': f' {promo_code.lower()} '}}, promo_sub)
        quoted = ((data or {}).get('quoteSubscription') or {}).get('quote') or {}
        half = plain['priceMinor'] // 2
        c.check('المعاينة بالكود: نص الثمن بالتقريب لتحت', quoted.get('discountMinor') == half
                and quoted.get('totalMinor') == plain['priceMinor'] - half and quoted.get('promoCode') == promo_code.upper(), message or quoted)
        rejected('كود على باقة برّه قايمته', call(QUOTE, {'i': {'plan': 'kayan', 'period': 'MONTHLY', 'code': promo_code}}, promo_sub), 'PROMO_CODE_INVALID')
        rejected('كود مش موجود', call(QUOTE, {'i': {'plan': 'nawa', 'period': 'MONTHLY', 'code': f'NOPE{RUN}'[:24]}}, promo_sub), 'PROMO_CODE_INVALID')
        rejected('كود بشكل غلط (حقن) بنفس الردّ', call(QUOTE, {'i': {'plan': 'nawa', 'period': 'MONTHLY', 'code': '{"$ne":1}'}}, promo_sub), 'PROMO_CODE_INVALID')

        used = lambda: next((r for r in ((adm(PROMOS, {'i': {'search': promo_code}}, admin)[0] or {}).get('promoCodes') or {}).get('data', [])
                             if r['_id'] == promo_id), {})
        balance = (call('query{ myWallet { wallet { balanceMinor } } }')[0] or {})['myWallet']['wallet']['balanceMinor']
        ADJUST = 'mutation($i: AdminAdjustWalletInput!){ adjustWallet(input:$i){ balanceMinor } }'
        adm(ADJUST, {'i': {'user': user_id, 'amountMinor': quoted['totalMinor'] - 1 - balance, 'note': 'e2e promo'}}, admin)
        rejected('رصيد مايكفّيش مع الكود', call(SUBSCRIBE, {'i': {'plan': 'nawa', 'period': 'MONTHLY', 'code': promo_code}}, promo_sub), 'INSUFFICIENT_BALANCE')
        c.check('والكود ماتحرقش على محاولة فاشلة', used().get('usedCount') == 0 and used().get('locked') is False, used())

        adm(ADJUST, {'i': {'user': user_id, 'amountMinor': 1, 'note': 'e2e promo'}}, admin)
        data, code, _, message = call(SUBSCRIBE, {'i': {'plan': 'nawa', 'period': 'MONTHLY', 'code': promo_code}}, promo_sub)
        done = (data or {}).get('subscribe') or {}
        c.check('الاشتراك بالكود: اتخصم المبلغ بعد الخصم بالظبط', done.get('balanceMinor') == 0
                and (done.get('subscription') or {}).get('planKey') == 'nawa', message or done)
        row = used()
        c.check('العدّاد زاد والكود استُنفد واتقفل', row.get('usedCount') == 1 and row.get('state') == 'EXHAUSTED' and row.get('locked') is True, row)
        rejected('نفس المنصّة تاني بنفس الكود', call(QUOTE, {'i': {'plan': 'nawa', 'period': 'YEARLY', 'code': promo_code}}, promo_sub), 'PROMO_CODE_INVALID')
        c.check('تعديل القيمة بعد الاستخدام مرفوض',
                adm(SAVE_PROMO, {'i': {**promo_body, 'id': promo_id, 'value': 60}}, admin)[1] is not None)
        c.check('وتعديل الوصف والسقف مقبول',
                adm(SAVE_PROMO, {'i': {**promo_body, 'id': promo_id, 'description': 'e2e edited', 'maxUses': 5}}, admin)[1] is None)
        data = adm('mutation($i: AdminSetPromoCodeActiveInput!){ setPromoCodeActive(input:$i){ promoCode { active state } } }',
                   {'i': {'id': promo_id, 'active': False}}, admin)[0]
        c.check('إيقاف الكود ← موقوف', ((data or {}).get('setPromoCodeActive') or {}).get('promoCode') == {'active': False, 'state': 'INACTIVE'}, data)
    finally:
        now = (call('query{ myWallet { wallet { balanceMinor } } }')[0] or {})['myWallet']['wallet']['balanceMinor']
        if now != start:
            adm('mutation($i: AdminAdjustWalletInput!){ adjustWallet(input:$i){ balanceMinor } }',
                {'i': {'user': user_id, 'amountMinor': start - now, 'note': 'e2e cleanup'}}, admin)
        after = (call('query{ myWallet { wallet { balanceMinor } } }')[0] or {})['myWallet']['wallet']['balanceMinor']
        c.check('تنظيف: الرصيد رجع زي ما بدأ (تعديل إداري)', after == start, (start, after))
        if promo_id:
            c.check('تنظيف: كود الخصم اتمسح', adm('mutation($id: ID!){ deletePromoCode(id:$id){ success } }', {'id': promo_id}, admin)[1] is None)
        if promo_made:
            c.check('تنظيف: منصّة الكود اتمسحت', call('mutation{ deletePlatform { success } }', platform=promo_sub)[1] is None)
        if method_id:
            adm('mutation($m: ID!){ deleteTransferMethod(method:$m){ success } }', {'m': method_id}, admin)
        if made:
            c.check('تنظيف: منصّة الدفع اتمسحت', call('mutation{ deletePlatform { success } }', platform=sub)[1] is None)


if os.environ.get('ADMIN_EMAIL') and os.environ.get('ADMIN_PASSWORD'):
    admin_flow(os.environ['ADMIN_EMAIL'], os.environ['ADMIN_PASSWORD'])
else:
    print('\n   ↳ من غير ADMIN_EMAIL/ADMIN_PASSWORD: الشحن والمراجعة والاشتراك من الرصيد اتخطّوا')

sys.exit(c.done())

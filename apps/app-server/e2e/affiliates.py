import os
import random
import string
import sys
import time

from lib import CONTEXT, STAFF_PASSWORD, Checks, email_staff, must, otp_code, q

c = Checks()
AFFILIATE_EMAIL = 'e2e-community-b@example.com'
A = email_staff(AFFILIATE_EMAIL, 'E2E Community B')

program = must('{ affiliateProgram { program { enabled rateBps holdDays minPayoutMinor cookieDays termsUpdatedAt } } }')['affiliateProgram']['program']
c.check('البرنامج: ١٥٪ · ١٤ يوم · ٥٠٠ جنيه', (program['rateBps'], program['holdDays'], program['minPayoutMinor']) == (1500, 14, 50000), program)
c.check('صفحة الشروط موجودة (نسخة الشروط)', bool(program['termsUpdatedAt']), program)
terms = must('{ legalPage(key: "affiliate") { page { sections { title { ar } } } } }')['legalPage']['page']
c.check('نصّ الشروط بأقسامه', len(terms['sections']) >= 5, terms)

DASH = '''{ myAffiliate { affiliate { _id status termsOutdated } codes { _id code active } totals { availableMinor } } }'''
data, err = q('mutation { joinAffiliate { success } }', token=A)
if err:
    print(f'\n⏭️  الانضمام اترفض ({err}) — حساب المسوّق لسه أصغر من يوم أو مش موثَّق. شغّل السويت بكرة.')
    sys.exit(c.done())
me = must(DASH, token=A)['myAffiliate']
c.check('انضمّ وحالته نشط', me['affiliate'] and me['affiliate']['status'] == 'active', me)
c.check('الشروط متوافق عليها', me['affiliate'] and not me['affiliate']['termsOutdated'], me)
c.check('معاه كود من الانضمام', len(me['codes']) >= 1, me)

CREATE = 'mutation($i: ApiCreateAffiliateCodeInput!){ createAffiliateCode(input:$i){ code { _id code } } }'
c.rejects('كود قصير', q(CREATE, {'i': {'code': 'AB'}}, A))
c.rejects('كود بحروف عربي', q(CREATE, {'i': {'code': 'محمد١٢٣'}}, A))
c.rejects('كود فيه اسم الشركة', q(CREATE, {'i': {'code': 'ACADEMYOS10'}}, A))
active = [code for code in me['codes'] if code['active']]
if len(me['codes']) < 5:
    fresh = 'E2E' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    created, err = q(CREATE, {'i': {'code': fresh.lower(), 'label': 'e2e'}}, A)
    c.check('كود جديد بيتطبّع لحروف كبيرة', not err and created['createAffiliateCode']['code']['code'] == fresh, err)
    c.rejects('نفس الكود مرّتين', q(CREATE, {'i': {'code': fresh}}, A))
    code = fresh
else:
    c.rejects('السقف (٥ أكواد)', q(CREATE, {'i': {'code': 'E2EOVERCAP'}}, A))
    code = active[0]['code'] if active else me['codes'][0]['code']
    if not active:
        must('mutation($id: ID!){ setAffiliateCodeActive(id:$id, active:true){ success } }', {'id': me['codes'][0]['_id']}, A)

TRACK = 'mutation($c: String!){ trackAffiliateClick(code:$c){ success message } }'
real = must(TRACK, {'c': code})['trackAffiliateClick']
fake = must(TRACK, {'c': 'NOPE' + str(int(time.time()))[-6:]})['trackAffiliateClick']
c.check('زيارة كود موجود وكود غلط = نفس الردّ', real == fake, (real, fake))

REGISTER = 'mutation($i: ApiRegisterInput!){ register(input:$i){ success message user { _id } } }'


def register(email, referral):
    challenge = must('mutation($i: ApiCheckIdentifierInput!){ checkIdentifier(input:$i){ token } }',
                     {'i': {'type': 'EMAIL', 'identifier': email}})['checkIdentifier']['token']
    verified = must('mutation($i: ApiVerifyOtpInput!){ verifyOtp(input:$i){ token } }',
                    {'i': {'token': challenge, 'otp': otp_code(email)}})['verifyOtp']['token']
    payload = {'token': verified, 'fullname': 'Referral Tester', 'password': STAFF_PASSWORD, 'gender': 'MALE',
               'dateOfBirth': '1995-01-01', 'context': {**CONTEXT, 'deviceId': f'e2e-aff-{email}'}}
    if referral:
        payload['referral'] = referral
    return q(REGISTER, {'i': payload})


stamp = str(int(time.time()))
good, err = register(f'e2e-aff-ref-{stamp}@example.com', {'code': code.lower(), 'via': 'link'})
c.check('تسجيل بكود صالح', not err, err)
bad, err = register(f'e2e-aff-bad-{stamp}@example.com', {'code': 'NOPE0000', 'via': 'code'})
c.check('تسجيل بكود غلط بينجح عادي', not err, err)
c.check('ردّ التسجيل نفس الشكل والرسالة في الحالتين', good and bad and good['register']['message'] == bad['register']['message'] and good['register'].keys() == bad['register'].keys())

time.sleep(2)
referrals = must('{ affiliateReferrals(input:{ limit: 5 }) { data { name code via status } pagination { totalItems } } }', token=A)['affiliateReferrals']
latest = referrals['data'][0] if referrals['data'] else None
c.check('المُحال ظهر عند المسوّق برابط', latest and latest['code'] == code and latest['via'] == 'link', referrals)
c.check('باسم مقصوص («Referral T.»)', latest and latest['name'] == 'Referral T.', latest)
fields = must('{ __type(name: "ApiAffiliateReferral") { fields { name } } }')['__type']['fields']
c.check('نوع المُحال مالوش بريد ولا تليفون أصلًا', not {'email', 'phone'} & {f['name'] for f in fields}, fields)

analytics = must('''{ affiliateAnalytics { joined totals { clicks signups subscribers } series { days }
                     codes { code clicks signups } payouts { status count } } }''', token=A)['affiliateAnalytics']
row = next((x for x in analytics['codes'] if x['code'] == code), None)
c.check('التحليلات: الزيارة والتسجيل في الفترة', analytics['joined'] and analytics['totals']['clicks'] >= 1 and analytics['totals']['signups'] >= 1, analytics['totals'])
c.check('التحليلات: أداء الكود', row and row['clicks'] >= 1 and row['signups'] >= 1, row)
c.check('التحليلات: ١٤ يوم افتراضيًا وأربع حالات سحب', len(analytics['series']['days']) == 14 and len(analytics['payouts']) == 4, analytics['series'])
outsider = email_staff(f'e2e-aff-out-{stamp}@example.com', 'Outsider')
c.check('غير المنضمّ: joined = false', must('{ affiliateAnalytics { joined } }', token=outsider)['affiliateAnalytics']['joined'] is False)

PAYOUT = 'mutation($i: ApiRequestAffiliatePayoutInput!){ requestAffiliatePayout(input:$i){ payout { _id status } } }'
if must(DASH, token=A)['myAffiliate']['totals']['availableMinor'] < 50000:
    c.rejects('سحب نقدي تحت ٥٠٠ جنيه (أو من غير تليفون موثَّق)', q(PAYOUT, {'i': {'kind': 'cash', 'target': {'method': 'wallet', 'holderName': 'Tester', 'phone': '01012345678'}}}, A))
if must(DASH, token=A)['myAffiliate']['totals']['availableMinor'] <= 0:
    c.rejects('تحويل للمحفظة من غير أرباح متاحة', q(PAYOUT, {'i': {'kind': 'wallet_credit'}}, A))
c.check('مفيش طلب مفتوح اتساب', must('{ myAffiliate { openPayout { _id } } }', token=A)['myAffiliate']['openPayout'] is None)

if os.environ.get('ADMIN_EMAIL') and os.environ.get('ADMIN_PASSWORD'):
    import lib
    lib.API = lib.API.replace('/graphql', '/admin/graphql')
    admin = must('mutation($i: AdminLoginInput!){ login(input:$i){ tokens { accessToken } } }',
                 {'i': {'type': 'EMAIL', 'identifier': os.environ['ADMIN_EMAIL'], 'password': os.environ['ADMIN_PASSWORD'], 'context': CONTEXT}})['login']['tokens']['accessToken']
    listed = must('query($i: AdminFindAffiliatesInput){ affiliates(input:$i){ data { _id user { email } signups } } }', {'i': {'search': code}}, admin)['affiliates']['data']
    c.check('الإدارة: البحث بالكود بيلاقي المسوّق', any(x['user'] and x['user']['email'] == AFFILIATE_EMAIL for x in listed), listed)
    if listed:
        detail = must('query($id: ID!){ affiliate(id:$id){ referrals { referred { email } flags } } }', {'id': listed[0]['_id']}, admin)['affiliate']
        c.check('الإدارة شايفة هويّة المُحال', any(r['referred'] and r['referred']['email'] == f'e2e-aff-ref-{stamp}@example.com' for r in detail['referrals']), detail['referrals'][:2])
    c.check('الإدارة: إعدادات البرنامج', must('{ affiliateProgramSettings { program { rateBps } } }', token=admin)['affiliateProgramSettings']['program']['rateBps'] == 1500)
    lib.API = lib.API.replace('/admin/graphql', '/graphql')
else:
    print('\n   ↳ من غير ADMIN_EMAIL/ADMIN_PASSWORD: فحوص الإدارة اتخطّت')

sys.exit(c.done())

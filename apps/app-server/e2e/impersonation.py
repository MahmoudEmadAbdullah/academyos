import os
import sys
import time
from urllib.parse import urlparse

from lib import API, CONTEXT, Checks, e2e_platform, must, staff_token
from billing_call import call

c = Checks()
ADMIN_API = API.rsplit('/graphql', 1)[0] + '/admin/graphql'
REDEEM = 'mutation($i: ApiRedeemImpersonationInput!){ redeemImpersonation(input:$i){ platform user { _id } tokens { accessToken } session { impersonated absoluteExpiresAt } } }'
START = 'mutation($i: AdminStartImpersonationInput!){ startPlatformImpersonation(input:$i){ url expiresAt } }'


def redeem(code):
    return call(REDEEM, {'i': {'code': code, 'context': {'deviceId': 'e2e-support', 'platform': 'WEB', 'useCookies': False}}}, token=None)


_, code, _, _ = redeem('A' * 43)
c.check('رمز غلط مرفوض بكوده', code == 'IMPERSONATION_CODE_INVALID', code)

_, code, _, _ = call(START, {'i': {'platform': '64b000000000000000000000', 'reason': 'e2e check'}}, token=None, api=ADMIN_API)
c.check('بدء الجلسة من غير توكن مرفوض', code == 'TOKEN_MISSING', code)

owner = staff_token()
subdomain = e2e_platform(owner)
_, code, _, _ = call(START, {'i': {'platform': '64b000000000000000000000', 'reason': 'e2e check'}}, token=owner, api=ADMIN_API)
c.check('توكن لوحة المنصّات مايبدأش جلسة دعم', code == 'ADMIN_SESSION_REQUIRED', code)

email, password = os.environ.get('ADMIN_EMAIL'), os.environ.get('ADMIN_PASSWORD')
if not (email and password):
    print('\n   ↳ من غير ADMIN_EMAIL/ADMIN_PASSWORD: مسار الجلسة نفسه اتخطّى')
    sys.exit(c.done())

data, code, _, message = call(
    'mutation($i: AdminLoginInput!){ login(input:$i){ tokens { accessToken } } }',
    {'i': {'type': 'EMAIL', 'identifier': email, 'password': password, 'context': CONTEXT}}, token=None, api=ADMIN_API)
admin = ((data or {}).get('login') or {}).get('tokens', {}).get('accessToken')
c.check('دخول الأدمن', bool(admin), message)
if not admin:
    sys.exit(c.done())

owner_id = must('query{ me { user { _id } } }', token=owner)['me']['user']['_id']
data, code, _, message = call('query($i: AdminFindAllPlatformsInput){ platforms(input:$i){ data { _id subdomain } } }',
                              {'i': {'owner': owner_id, 'limit': 50}}, token=admin, api=ADMIN_API)
owned = (data or {}).get('platforms', {}).get('data', [])
target = next((p for p in owned if p['subdomain'] == subdomain), None)
c.check('منصّة الاختبار ظاهرة للأدمن', bool(target), message)
if not target:
    sys.exit(c.done())

_, code, _, _ = call(START, {'i': {'platform': target['_id'], 'reason': 'x'}}, token=admin, api=ADMIN_API)
c.check('السبب القصير مرفوض', code is not None, code)

data, code, _, message = call(START, {'i': {'platform': target['_id'], 'reason': f'e2e impersonation suite {int(time.time())}'}}, token=admin, api=ADMIN_API)
url = ((data or {}).get('startPlatformImpersonation') or {}).get('url', '')
parsed = urlparse(url)
handoff = dict(part.split('=', 1) for part in parsed.fragment.split('&') if '=' in part).get('code')
c.check('الرابط في لوحة المنصّات والرمز بعد #', parsed.path == '/impersonate' and bool(handoff) and not parsed.query, message or url)
if not handoff:
    sys.exit(c.done())

data, code, _, message = redeem(handoff)
result = (data or {}).get('redeemImpersonation') or {}
support = (result.get('tokens') or {}).get('accessToken')
c.check('الرمز بيفتح جلسة بهوية المالك', bool(support) and result.get('user', {}).get('_id') == owner_id, message)
c.check('الجلسة متعلّمة ومربوطة بالمنصّة', result.get('session', {}).get('impersonated') is True and result.get('platform') == subdomain, result)

_, code, _, _ = redeem(handoff)
c.check('الرمز مرّة واحدة', code == 'IMPERSONATION_CODE_INVALID', code)

if support:
    try:
        data, code, _, message = call('query{ platformSubscription { subscription { state } } }', platform=subdomain, token=support)
        c.check('القراءة على منصّة الجلسة شغّالة', code is None and bool(data), message)

        _, code, _, _ = call('mutation{ logoutAll { success } }', token=support)
        c.check('عملية هوية ممنوعة (logoutAll)', code == 'IMPERSONATION_BLOCKED', code)

        _, code, _, _ = call('mutation($i: ApiSubscribeInput!){ subscribe(input:$i){ success } }',
                             {'i': {'plan': 'nawa', 'period': 'MONTHLY'}}, platform=subdomain, token=support)
        c.check('عملية فلوس ممنوعة (subscribe)', code == 'IMPERSONATION_BLOCKED', code)

        other = next((p for p in owned if p['subdomain'] != subdomain), None)
        if other:
            _, code, _, _ = call('query{ platformSubscription { subscription { state } } }', platform=other['subdomain'], token=support)
            c.check('منصّة تانية لنفس المالك مرفوضة', code == 'IMPERSONATION_SCOPE', code)
        else:
            print('   ↳ المالك له منصّة واحدة: فحص «منصّة تانية» اتخطّى')

        _, code, _, _ = call('query{ platforms { data { _id } } }', token=support, api=ADMIN_API)
        c.check('جلسة الدعم ماتفتحش بوابة الإدارة', code == 'ADMIN_SESSION_REQUIRED', code)
    finally:
        call('mutation{ logout { success } }', token=support)

    _, code, _, _ = call('query{ me { user { _id } } }', token=support)
    c.check('بعد الخروج التوكن مات', code in ('SESSION_REVOKED', 'TOKEN_INVALID'), code)

    data, code, _, message = call('query{ me { user { _id } } }', token=owner)
    c.check('جلسة المالك الحقيقية لسه شغّالة', code is None and bool(data), message)

sys.exit(c.done())

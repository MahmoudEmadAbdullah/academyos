import base64
import hashlib
import hmac
import os
import sys
import time
import urllib.error
import urllib.request

from lib import Checks, host_of, must, q, staff_token, student_id, student_token

c = Checks()
token = staff_token()
STAMP = int(time.time()) % 10**6
A = f'e2e-guard-{STAMP}'
HOST = host_of(A)
REST = os.environ.get('API', 'http://localhost:4000/graphql').replace('/graphql', '')
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Guardians', 'subdomain': A}}, token)
a = lambda query, variables=None: q(query, variables, token, A)
am = lambda query, variables=None: must(query, variables, token, A)

FIELDS = 'name phone email consentAt consentBy optOutAt'
SETTINGS = 'query{ guardianSettings { data { examResults monthly contactPhone whatsapp } } }'
SAVE_SETTINGS = 'mutation($i: ApiSaveGuardianSettingsInput!){ saveGuardianSettings(input:$i){ data { examResults monthly } } }'
GET = 'query($p: ID!){ studentGuardian(platformAccount:$p){ data { ' + FIELDS + ' } } }'
SAVE = 'mutation($i: ApiSaveStudentGuardianInput!){ saveStudentGuardian(input:$i){ data { ' + FIELDS + ' } } }'
MINE = 'query($h: String!){ myGuardian(host:$h){ data { ' + FIELDS + ' } } }'
SAVE_MINE = 'mutation($h: String!, $i: ApiGuardianContactInput!){ saveMyGuardian(host:$h, input:$i){ data { ' + FIELDS + ' } } }'


def env(name):
    for line in open(os.path.join(os.path.dirname(__file__), '..', '.env'), encoding='utf-8'):
        if line.startswith(f'{name}='):
            return line.split('=', 1)[1].strip().strip('"')
    return ''


def opt_out_token(account):
    secret = env('GUARDIAN_LINK_SECRET') or env('JWT_SECRET')
    mac = hmac.new(f'guardian-opt-out:{secret}'.encode(), account.encode(), hashlib.sha256).digest()
    return f"{account}.{base64.urlsafe_b64encode(mac).decode().rstrip('=')[:22]}"


def status(url, method='GET', body=None):
    try:
        return urllib.request.urlopen(urllib.request.Request(url, data=body, method=method, headers={'content-type': 'application/json'})).status
    except urllib.error.HTTPError as error:
        return error.code


try:
    initial = am(SETTINGS)['guardianSettings']['data']
    c.check('مقفول افتراضيًّا', not initial['examResults'] and not initial['monthly'], initial)
    on = am(SAVE_SETTINGS, {'i': {'examResults': True, 'monthly': True}})['saveGuardianSettings']['data']
    c.check('بيتفتح', on == {'examResults': True, 'monthly': True}, on)
    c.check('رقم الاستفسار فاضي افتراضيًّا (رابط الموقع مكانه)', initial['contactPhone'] is None, initial)
    CONTACT = 'mutation($i: ApiSaveGuardianSettingsInput!){ saveGuardianSettings(input:$i){ data { contactPhone examResults } } }'
    saved = am(CONTACT, {'i': {'contactPhone': '0100 123 4567'}})['saveGuardianSettings']['data']
    c.check('رقم الاستفسار بيتطبّع ومابيلمسش الباقي', saved == {'contactPhone': '+201001234567', 'examResults': True}, saved)
    c.rejects('رقم استفسار غلط', a(CONTACT, {'i': {'contactPhone': '12345'}}))
    cleared = am(CONTACT, {'i': {'contactPhone': ''}})['saveGuardianSettings']['data']
    c.check('مسح الرقم', cleared['contactPhone'] is None, cleared)

    student = student_token(HOST)
    account = student_id(HOST, student)
    c.rejects('رقم من غير موافقة', a(SAVE, {'i': {'platformAccount': account, 'phone': '01012345678'}}))
    c.rejects('رقم مش مصري صالح', a(SAVE, {'i': {'platformAccount': account, 'phone': '123', 'consent': True}}))
    saved = am(SAVE, {'i': {'platformAccount': account, 'name': 'ولي أمر', 'phone': '01012345678', 'email': 'Parent@Example.com', 'consent': True}})['saveStudentGuardian']['data']
    c.check('اتحفظ مطبَّعًا بموافقة المدرّس', saved['phone'] == '+201012345678' and saved['email'] == 'parent@example.com'
            and saved['consentBy'] == 'STAFF' and saved['consentAt'] and not saved['optOutAt'], saved)

    mine = must(SAVE_MINE, {'h': HOST, 'i': {'phone': '01112345678', 'consent': True}}, student)['saveMyGuardian']['data']
    c.check('الطالب بيكتب رقم ولي أمره', mine['phone'] == '+201112345678' and mine['consentBy'] == 'STUDENT', mine)
    c.check('المدرّس بيشوف اللي الطالب كتبه', am(GET, {'p': account})['studentGuardian']['data']['phone'] == '+201112345678')

    other = f'e2e-guard-b-{STAMP}'
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Guardians B', 'subdomain': other}}, token)
    try:
        foreign = q(GET, {'p': account}, token, other)
        c.check('منصّة تانية مابتشوفش ولي أمر طالب مش عندها', not foreign[1] and foreign[0]['studentGuardian']['data'] is None, foreign)
        c.rejects('ولا بتعدّله', q(SAVE, {'i': {'platformAccount': account, 'phone': '01012345678', 'consent': True}}, token, other))
    finally:
        q('mutation{ deletePlatform { success } }', token=token, platform=other)

    c.check('رابط إيقاف مزوّر ٤٠٠', status(f'{REST}/v1/guardians/opt-out?t={account}.xxxxxxxxxxxxxxxxxxxxxx') == 400)
    c.check('رابط الإيقاف الموقّع بيشتغل', status(f'{REST}/v1/guardians/opt-out?t={opt_out_token(account)}') == 200)
    c.check('الرسائل اتوقفت', am(GET, {'p': account})['studentGuardian']['data']['optOutAt'] is not None)
    back = must(SAVE_MINE, {'h': HOST, 'i': {'phone': '01112345678', 'consent': True}}, student)['saveMyGuardian']['data']
    c.check('موافقة جديدة بترجّعها', back['optOutAt'] is None, back)
    cleared = must(SAVE_MINE, {'h': HOST, 'i': {'phone': '', 'email': ''}}, student)['saveMyGuardian']['data']
    c.check('المسح بيشيل ولي الأمر', cleared is None, cleared)

    c.check('واتساب: تأكيد برمز غلط ٤٠٣', status(f'{REST}/v1/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=1') == 403)
    c.check('واتساب: إشعار من غير توقيع ٤٠٣', status(f'{REST}/v1/webhooks/whatsapp', 'POST', b'{"entry":[]}') == 403)
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=token, platform=A)[1] is None)

sys.exit(c.done())

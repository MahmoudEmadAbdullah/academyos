import hashlib
import hmac
import json
import os
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from lib import Checks, host_of, must, q, staff_token, student_id, student_token

SECRET = os.environ.get('WHATSAPP_APP_SECRET', 'e2e-secret')
REST = os.environ.get('API', 'http://localhost:4000/graphql').replace('/graphql', '')
WABA, PHONE, OTHER = '7001', '7002', '7003'

mock = {'broken': False, 'approved': False, 'log': [], 'templates': []}


class Graph(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, body, status=200):
        raw = json.dumps(body).encode()
        self.send_response(status)
        self.send_header('content-type', 'application/json')
        self.end_headers()
        self.wfile.write(raw)

    def handle_any(self):
        length = int(self.headers.get('content-length') or 0)
        body = json.loads(self.rfile.read(length) or b'null')
        url = urllib.parse.urlparse(self.path)
        path = url.path.split('/', 2)[2]
        mock['log'].append((self.command, path, self.headers.get('authorization')))

        if path == 'oauth/access_token':
            code = urllib.parse.parse_qs(url.query).get('code', [''])[0]
            return self.reply({'access_token': f'tok-{code}'})
        if mock['broken']:
            return self.reply({'error': {'message': 'token expired', 'code': 190}}, 401)
        if path == f'{WABA}/phone_numbers':
            return self.reply({'data': [{'id': PHONE, 'display_phone_number': '+20 100 000 7002', 'verified_name': 'E2E Center'}]})
        if path == f'{WABA}/message_templates' and self.command == 'POST':
            mock['templates'].append((body['name'], body['language'], body['category']))
            return self.reply({'id': 't', 'status': 'PENDING'})
        if path == f'{WABA}/message_templates':
            status = 'APPROVED' if mock['approved'] else 'PENDING'
            return self.reply({'data': [{'name': n, 'language': l, 'status': status} for n, l, _ in mock['templates']]})
        return self.reply({'success': True})

    do_GET = do_POST = do_DELETE = handle_any


server = ThreadingHTTPServer(('127.0.0.1', 4098), Graph)
threading.Thread(target=server.serve_forever, daemon=True).start()


def webhook(phone_number_id, sender, text='إيقاف', secret=SECRET):
    value = {'messages': [{'from': sender, 'type': 'text', 'text': {'body': text}}]}
    if phone_number_id:
        value['metadata'] = {'phone_number_id': phone_number_id}
    raw = json.dumps({'entry': [{'changes': [{'value': value}]}]}).encode()
    signature = 'sha256=' + hmac.new(secret.encode(), raw, hashlib.sha256).hexdigest()
    request = urllib.request.Request(f'{REST}/v1/webhooks/whatsapp', data=raw, method='POST', headers={'content-type': 'application/json', 'x-hub-signature-256': signature})
    try:
        return urllib.request.urlopen(request).status
    except urllib.error.HTTPError as error:
        return error.code


STATE = '{ signup { appId configId } connection { phone verifiedName coexistence status templates { kind language status } } }'
GET = 'query{ platformWhatsapp { data ' + STATE + ' } }'
CONNECT = 'mutation($i: ApiConnectWhatsappInput!){ connectWhatsapp(input:$i){ data ' + STATE + ' } }'
REFRESH = 'mutation{ refreshWhatsapp { data ' + STATE + ' } }'
DISCONNECT = 'mutation{ disconnectWhatsapp { data ' + STATE + ' } }'
SAVE = 'mutation($i: ApiSaveStudentGuardianInput!){ saveStudentGuardian(input:$i){ data { optOutAt } } }'
GUARDIAN = 'query($p: ID!){ studentGuardian(platformAccount:$p){ data { optOutAt } } }'

c = Checks()
token = staff_token()
STAMP = int(time.time()) % 10**6
A, B = f'e2e-wa-a-{STAMP}', f'e2e-wa-b-{STAMP}'
PARENT = f'+20100{STAMP:06d}1'[:13]

for sub in (A, B):
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': sub, 'subdomain': sub}}, token)
a = lambda query, variables=None: q(query, variables, token, A)
b = lambda query, variables=None: q(query, variables, token, B)
get = lambda: must(GET, None, token, A)['platformWhatsapp']['data']
stopped = lambda platform, account: must(GUARDIAN, {'p': account}, token, platform)['studentGuardian']['data']['optOutAt'] is not None

try:
    first = get()
    c.check('الزرار متاح ومفيش ربط', first['signup'] == {'appId': 'e2e-app', 'configId': 'e2e-config'} and first['connection'] is None, first)

    c.rejects('حساب من غير الرقم ده', a(CONNECT, {'i': {'code': 'x', 'wabaId': WABA, 'phoneNumberId': OTHER, 'coexistence': False}}))
    c.check('الرفض مالمسش الاشتراك ولا التسجيل', not any(p.endswith('subscribed_apps') or p.endswith('/register') for _, p, _ in mock['log']), mock['log'])
    c.rejects('معرّف مش أرقام', a(CONNECT, {'i': {'code': 'x', 'wabaId': f'{WABA}/x', 'phoneNumberId': PHONE, 'coexistence': False}}))

    state = must(CONNECT, {'i': {'code': 'good', 'wabaId': WABA, 'phoneNumberId': PHONE, 'coexistence': False}}, token, A)['connectWhatsapp']['data']
    connection = state['connection']
    c.check('اتربط باسم Meta', connection and connection['verifiedName'] == 'E2E Center' and connection['status'] == 'CONNECTED', connection)
    c.check('التسجيل والاشتراك بتوكن العميل', ('POST', f'{PHONE}/register', 'Bearer tok-good') in mock['log'] and ('POST', f'{WABA}/subscribed_apps', 'Bearer tok-good') in mock['log'], mock['log'])
    c.check('٤ قوالب خدمية مرّة واحدة', len(mock['templates']) == 4 and all(t[2] == 'UTILITY' for t in mock['templates']), mock['templates'])
    c.check('مستنية الاعتماد', all(t['status'] == 'PENDING' for t in connection['templates']), connection['templates'])
    c.rejects('التوكن مش في السكيما', a('query{ platformWhatsapp { data { connection { token } } } }'))
    c.rejects('المنصّة مربوطة بالفعل', a(CONNECT, {'i': {'code': 'again', 'wabaId': WABA, 'phoneNumberId': PHONE, 'coexistence': False}}))
    c.rejects('نفس الرقم على منصّة تانية', b(CONNECT, {'i': {'code': 'other', 'wabaId': WABA, 'phoneNumberId': PHONE, 'coexistence': False}}))

    mock['approved'] = True
    refreshed = must(REFRESH, None, token, A)['refreshWhatsapp']['data']['connection']
    c.check('الاعتماد من Meta', all(t['status'] == 'APPROVED' for t in refreshed['templates']), refreshed['templates'])
    c.check('التحديث ماطلبش القوالب تاني', len(mock['templates']) == 4, mock['templates'])

    student_a = student_id(host_of(A), student_token(host_of(A)))
    student_b = student_id(host_of(B), student_token(host_of(B)))
    for platform, account in ((A, student_a), (B, student_b)):
        must(SAVE, {'i': {'platformAccount': account, 'phone': PARENT, 'consent': True}}, token, platform)
    sender = PARENT.lstrip('+')

    c.check('من غير توقيع صحيح ٤٠٣', webhook(PHONE, sender, secret='wrong') == 403)
    c.check('إشعار موقّع ٢٠٠', webhook('5555', sender) == 200)
    c.check('رقم مجهول مايوقفش حد', not stopped(A, student_a) and not stopped(B, student_b))
    webhook(PHONE, sender, 'شكرًا جزيلًا')
    c.check('رسالة عادية للمدرّس مابتوقفش', not stopped(A, student_a))
    webhook(PHONE, sender)
    c.check('«إيقاف» على رقم المدرّس بتوقف منصّته', stopped(A, student_a))
    c.check('…ومنصّة تانية بنفس ولي الأمر مابتتأثّرش', not stopped(B, student_b))
    webhook('999', sender)
    c.check('«إيقاف» على رقم أكاديمي أو إس بتوقف الكل', stopped(B, student_b))

    mock['broken'] = True
    broken = must(REFRESH, None, token, A)['refreshWhatsapp']['data']['connection']
    c.check('التوكن اترفض = مقطوع', broken['status'] == 'BROKEN', broken)
    gone = must(DISCONNECT, None, token, A)['disconnectWhatsapp']['data']
    c.check('الفصل شغّال والربط مقطوع', gone['connection'] is None, gone)
    c.check('فاضية بعد الفصل', get()['connection'] is None)
    c.rejects('فصل من غير ربط', a(DISCONNECT))
finally:
    for sub in (A, B):
        q('mutation{ disconnectWhatsapp { success } }', None, token, sub)
        q('mutation{ deletePlatform { success } }', None, token, sub)
    server.shutdown()

sys.exit(c.done())

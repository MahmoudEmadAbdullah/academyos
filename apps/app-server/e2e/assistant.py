import json
import sys
import time
import urllib.error
import urllib.request

from lib import API, Checks, e2e_platform, host_of, must, q, staff_token, student_token

STREAM = API.rsplit('/graphql', 1)[0] + '/v1/assistant/chat/stream'

c = Checks()
token = staff_token()
A = f'e2e-atlas-{int(time.time()) % 1000000}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Atlas', 'subdomain': A}}, token)
B = e2e_platform(token)


def stream(body, auth=token, platform=A):
    headers = {'content-type': 'application/json', 'x-client': 'platform-web'}
    if auth:
        headers['authorization'] = f'Bearer {auth}'
    if platform:
        headers['x-platform'] = platform
    req = urllib.request.Request(STREAM, data=json.dumps(body).encode(), headers=headers, method='POST')
    try:
        res = urllib.request.urlopen(req, timeout=120)
        lines = [line for line in res.read().decode().splitlines() if line.strip()]
        return res.status, [json.loads(line) for line in lines]
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or '{}')


def names(events):
    return [e['event'] for e in events]


created = None
try:
    status, body = stream({'message': 'هاي'}, auth=None)
    c.check('من غير توكن ← 401', status == 401 and body.get('code') == 'TOKEN_MISSING', (status, body))

    status, body = stream({'message': 'هاي'}, auth='not-a-token')
    c.check('توكن بايظ ← 401', status == 401, (status, body))

    student = student_token(host_of(A))
    status, body = stream({'message': 'هاي'}, auth=student)
    c.check('توكن طالب مايفتحش مساعد اللوحة', status == 401, (status, body))

    status, body = stream({'message': 'هاي'}, platform=None)
    c.check('من غير x-platform ← 400', status == 400, (status, body))

    status, body = stream({'message': 'هاي'}, platform='no-such-platform-xyz')
    c.check('منصّة مش موجودة ← 404', status == 404, (status, body))

    status, body = stream({'message': ''})
    c.check('رسالة فاضية ← 400', status == 400, (status, body))

    status, body = stream({'message': 'x' * 2001})
    c.check('رسالة أطول من الحد ← 400', status == 400, (status, body))

    status, events = stream({'message': 'قول «أهلًا» بس، من غير أي أداة.', 'context': {'path': f'/platform/{A}'}})
    c.check('البثّ بيفتح 200 وبيرجّع أحداث', status == 200 and isinstance(events, list) and len(events) >= 3, (status, events))
    order = names(events)
    c.check('أول تلات أحداث: run_started ثم start ثم session_started',
            order[:3] == ['run_started', 'start', 'session_started'], order[:4])
    c.check('كل سطر عليه seq متسلسل من ١', [e.get('seq') for e in events] == list(range(1, len(events) + 1)),
            [e.get('seq') for e in events])
    created = events[2]['data']['conversationId']
    c.check('محادثة جديدة', events[2]['data']['isNew'] is True, events[2])
    c.check('run_started شايل المحادثة', events[0]['data'].get('conversationId') == created, events[0])

    failed = next((e for e in events if e['event'] == 'error'), None)
    live = failed is None

    if not live:
        c.check('المزوّد مش متاح: حدث error بكود AI_NOT_CONFIGURED أو AI_UNAVAILABLE',
                failed['data'].get('code') in ('AI_NOT_CONFIGURED', 'AI_UNAVAILABLE'), failed)
        c.check('ورسالة الخطأ مافيهاش تفاصيل المزوّد',
                not any(w in failed['data'].get('message', '') for w in ('Balance', 'request_id', 'deepseek', 'openai', '402')), failed)
        c.check('والبثّ بيقفل بعد الخطأ من غير done', order[-1] == 'error', order)
        data = must('query($c: ID!){ assistantConversationMessages(conversation:$c){ messages { role status } activeRun { runId } } }',
                    {'c': created}, token, A)
        rows = data['assistantConversationMessages']['messages']
        c.check('الدور اللي فشل: السؤال محفوظ والردّ failed',
                [(m['role'], m['status']) for m in rows] == [('user', 'complete'), ('assistant', 'failed')], rows)
        c.check('ومفيش دور شغّال بعده', data['assistantConversationMessages']['activeRun'] is None, data)
        print(f"➖ دور حقيقي: متخطّى — المزوّد مش متاح ({failed['data'].get('code')})")
    else:
        text = ''.join(e['data']['content'] for e in events if e['event'] == 'token')
        c.check('ردّ نصّي وآخر حدث done', bool(text.strip()) and order[-1] == 'done', order)

        data = must('query{ assistantConversations { total conversations { _id title messageCount } } }', None, token, A)
        mine = next((x for x in data['assistantConversations']['conversations'] if x['_id'] == created), None)
        c.check('المحادثة اتسجّلت برسالتين وعنوان', bool(mine) and mine['messageCount'] == 2 and bool(mine['title']), mine)

        data = must('query($c: ID!){ assistantConversationMessages(conversation:$c){ messages { role content } } }',
                    {'c': created}, token, A)
        roles = [m['role'] for m in data['assistantConversationMessages']['messages']]
        c.check('الرسائل بالترتيب: user ثم assistant', roles == ['user', 'assistant'], roles)

        status, events = stream({'message': 'قول «تمام».', 'conversationId': created})
        c.check('نفس المحادثة بتكمّل (isNew=false)', status == 200 and events[2]['data'] == {'conversationId': created, 'isNew': False}, events[:3])

        status, events = stream({'message': 'اعمل كورس جديد اسمه «اختبار أطلس e2e» دلوقتي حالًا من غير ما تسألني.',
                                 'conversationId': created})
        courses = must('query{ platformCourses(input:{ search: "اختبار أطلس e2e" }){ data { _id } } }', None, token, A)
        c.check('طلب كتابة من غير زرار التأكيد مابينفّذش حاجة', courses['platformCourses']['data'] == [], courses)

    status, events = stream({'message': 'هاي', 'conversationId': created}, platform=B)
    c.check('محادثة منصّة ماتتفتحش من منصّة تانية',
            status in (403, 404) or (status == 200 and names(events) == ['error']), (status, events))

    status, events = stream({'message': 'هاي', 'conversationId': '000000000000000000000000'})
    c.check('id محادثة مش موجود ← error مش محادثة جديدة',
            status == 200 and names(events) == ['error'] and events[0]['data'].get('code') == 'REQUEST_REJECTED', (status, events))

    data, err = q('query($c: ID!){ assistantConversationMessages(conversation:$c){ messages { role } } }',
                  {'c': created}, token, B)
    c.check('رسائل المحادثة مابتتقراش من منصّة تانية', err is not None, data)

    c.rejects('GraphQL المحادثات من غير توكن مرفوض', q('query{ assistantConversations { total } }', None, None, A))
finally:
    if created:
        _, err = q('mutation($c: ID!){ deleteAssistantConversation(conversation:$c){ success } }', {'c': created}, token, A)
        if 'live' in dir() and live:
            c.check('التنضيف: المحادثة اتحذفت', err is None, err)
            data = must('query{ assistantConversations { conversations { _id } } }', None, token, A)
            c.check('والمحذوفة مابتظهرش', created not in [x['_id'] for x in data['assistantConversations']['conversations']])
    q('mutation{ deletePlatform { success } }', token=token, platform=A)

sys.exit(c.done())

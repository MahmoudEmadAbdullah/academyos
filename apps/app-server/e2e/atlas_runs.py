import json
import sys
import time
import urllib.error
import urllib.request
import uuid

from lib import API, Checks, e2e_platform, must, q, staff_token

REST = API.rsplit('/graphql', 1)[0] + '/v1/assistant'
LONG = 'اكتب فقرة من ثماني جمل عن أهمية التعليم الإلكتروني، من غير أي أداة ومن غير عناوين.'
SHORT = 'قل «تمام» فقط، من غير أي أداة.'

c = Checks()
token = staff_token()
A = f'e2e-runs-{int(time.time()) % 1000000}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Atlas Runs', 'subdomain': A}}, token)
B = e2e_platform(token)
created = set()


def headers(platform=A, key=None):
    h = {'content-type': 'application/json', 'x-client': 'platform-web', 'authorization': f'Bearer {token}'}
    if platform:
        h['x-platform'] = platform
    if key:
        h['idempotency-key'] = key
    return h


def lines_of(res, limit=None):
    out = []
    while True:
        raw = res.readline()
        if not raw:
            break
        if not raw.strip():
            continue
        line = json.loads(raw)
        if line['event'] == 'ping':
            continue
        out.append(line)
        if line['event'] == 'session_started':
            created.add(line['data']['conversationId'])
        if line['event'] in ('done', 'error') or (limit and len(out) >= limit):
            break
    res.close()
    return out


def post(message, conversation=None, key=None, limit=None, platform=A):
    body = {'message': message, **({'conversationId': conversation} if conversation else {})}
    req = urllib.request.Request(f'{REST}/chat/stream', data=json.dumps(body).encode(), headers=headers(platform, key), method='POST')
    try:
        return 200, lines_of(urllib.request.urlopen(req, timeout=180), limit)
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or '{}')


def follow(run_id, after=0, platform=A):
    url = f'{REST}/runs/{run_id}/stream' + (f'?after={after}' if after else '')
    req = urllib.request.Request(url, headers=headers(platform), method='GET')
    try:
        return 200, lines_of(urllib.request.urlopen(req, timeout=180))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or '{}')


def text_of(lines):
    return ''.join(line['data']['content'] for line in lines if line['event'] == 'token')


def messages(conversation):
    data = must('query($c: ID!){ assistantConversationMessages(conversation:$c){ messages { role content status } activeRun { runId lastSeq } } }',
                {'c': conversation}, token, A)['assistantConversationMessages']
    return data['messages'], data['activeRun']


def wait_idle(conversation, seconds=90):
    deadline = time.time() + seconds
    while time.time() < deadline:
        rows, active = messages(conversation)
        if not active:
            return rows
        time.sleep(1.5)
    return None


def credits():
    data, err = q('query{ atlasCredits { credits { used extra remaining } } }', None, token, A)
    return None if err else data['atlasCredits']['credits']


try:
    status, head = post(LONG, limit=4)
    c.check('POST بيبدأ بـrun_started بـrunId وseq ١', status == 200 and head and head[0]['event'] == 'run_started' and head[0]['seq'] == 1, head[:1])
    run_id = head[0]['data']['runId']
    conversation = head[0]['data']['conversationId']
    created.add(conversation)
    last = head[-1]['seq']

    _, active = messages(conversation)
    c.check('المحادثة شايلة activeRun بنفس الدور وهو شغّال', active and active['runId'] == run_id, active)

    status, rest = follow(run_id, after=last)
    seqs = [line['seq'] for line in rest]
    c.check('GET after بيكمّل من بعد آخر سطر', status == 200 and seqs and seqs[0] == last + 1, seqs[:3])
    c.check('من غير فراغات ولا تكرار', seqs == list(range(last + 1, last + 1 + len(seqs))), seqs)
    c.check('والسطور اللي كانت مكتوبة عليها replay', any(line.get('replay') for line in rest), rest[:2])
    c.check('وبيخلص بـdone', rest and rest[-1]['event'] == 'done', rest[-1:])

    status, full = follow(run_id)
    c.check('GET من غير after = الدور من أوّله (جهاز تاني)', status == 200 and full[0]['event'] == 'run_started' and full[-1]['event'] == 'done', [l['event'] for l in full[:2]])
    rows = wait_idle(conversation)
    c.check('السؤال والإجابة الكاملة في الرسايل',
            rows and [(m['role'], m['status']) for m in rows] == [('user', 'complete'), ('assistant', 'complete')] and rows[1]['content'].strip(),
            rows)

    before = credits()
    status, head = post(SHORT, conversation=conversation, limit=1)
    c.check('POST اتقفل بعد أول سطر', status == 200 and head[0]['event'] == 'run_started', head)
    rows = wait_idle(conversation)
    c.check('الإجابة اتكتبت ومحدّش كان بيقرا', rows and rows[-1]['role'] == 'assistant' and rows[-1]['status'] == 'complete' and rows[-1]['content'].strip(), rows and rows[-2:])
    found = None
    for _ in range(20):
        data, err = q('query{ notifications { items { type title link } } }', None, token, A)
        found = next((n for n in (data or {}).get('notifications', {}).get('items', []) if n['type'] == 'assistant.reply_ready'), None)
        if found:
            break
        time.sleep(1)
    c.check('إشعار «أطلس أنهى الردّ» وصل للي سأل', bool(found), err or found)
    c.check('ورابطه بيفتح المحادثة', bool(found) and found['link'] == f'/?atlas={conversation}', found)
    after = credits()
    if before and after:
        spent = (after['used'] - before['used']) + (before['extra'] - after['extra'])
        c.check('والكريدت اتخصم (قبل كده دور اتقفل كان بيعدّي مجّانًا)', spent > 0, (before, after))

    status, head = post(LONG, conversation=conversation, limit=1)
    busy_run = head[0]['data']['runId']
    status, body = post(SHORT, conversation=conversation)
    c.check('السؤال التاني بياخد 409 ATLAS_RUN_BUSY', status == 409 and body.get('code') == 'ATLAS_RUN_BUSY', (status, body))
    c.check('وبيقول رقم الدور الشغّال', (body.get('details') or {}).get('runId') == busy_run, body)

    data = must('mutation($r: String!){ stopAssistantRun(runId:$r){ stopped } }', {'r': busy_run}, token, A)
    c.check('stopAssistantRun بيقول اتوقّف', data['stopAssistantRun']['stopped'] is True, data)
    status, tail = follow(busy_run)
    c.check('البثّ بيخلص بـdone {stopped: true}', tail and tail[-1]['event'] == 'done' and tail[-1]['data'].get('stopped') is True, tail[-1:])
    charged = next((l['data'].get('charged') for l in tail if l['event'] == 'credits'), 0)
    c.check('والجزء اللي اتكتب اتحاسب (الـSDK بيبلع الإيقاف — الاستهلاك بالتقدير)', charged > 0, [l['event'] for l in tail[-3:]])
    rows = wait_idle(conversation)
    c.check('الردّ اتحفظ stopped', rows and rows[-1]['role'] == 'assistant' and rows[-1]['status'] == 'stopped', rows and rows[-1])
    data = must('mutation($r: String!){ stopAssistantRun(runId:$r){ stopped } }', {'r': busy_run}, token, A)
    c.check('إيقاف دور خلص = stopped:false', data['stopAssistantRun']['stopped'] is False, data)

    key = str(uuid.uuid4())
    status, first = post(SHORT, conversation=conversation, key=key, limit=1)
    status, again = post(SHORT, conversation=conversation, key=key)
    c.check('نفس المفتاح = نفس الدور (من غير 409 ولا دور تاني)',
            status == 200 and again and again[0]['event'] == 'run_started' and again[0]['data']['runId'] == first[0]['data']['runId'], (status, again[:1]))
    rows = wait_idle(conversation)
    c.check('ورسالة سؤال واحدة بس للمفتاح', rows and sum(1 for m in rows if m['role'] == 'user' and m['content'] == SHORT) == 2, [m['content'][:20] for m in (rows or [])])

    status, body = follow(run_id, platform=B)
    c.check('دور منصّة من منصّة تانية = 404', status in (403, 404), (status, body))
    status, body = follow('run_' + '0' * 24)
    c.check('دور مش موجود = 404 ATLAS_RUN_NOT_FOUND', status == 404 and body.get('code') == 'ATLAS_RUN_NOT_FOUND', (status, body))
    status, body = follow('../../etc')
    c.check('معرّف بشكل غلط = 404', status == 404, status)
    c.rejects('إيقاف دور من منصّة تانية مرفوض',
              q('mutation($r: String!){ stopAssistantRun(runId:$r){ stopped } }', {'r': run_id}, token, B))
finally:
    for conversation in created:
        q('mutation($c: ID!){ deleteAssistantConversation(conversation:$c){ success } }', {'c': conversation}, token, A)
    q('mutation{ deletePlatform { success } }', token=token, platform=A)

sys.exit(c.done())

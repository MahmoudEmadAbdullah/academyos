import json
import queue
import sys
import threading
import time
import urllib.error
import urllib.request

from lib import API, STUDENT2_EMAIL, Checks, e2e_platform, email_staff, host_of, must, q, staff_token, student_token, upload_receipt

c = Checks()
owner = staff_token()
OTHER = e2e_platform(owner)
STAMP = int(time.time()) % 10**6
P = f'e2e-ntf-{STAMP}'
HOST = host_of(P)

LIST = """query($u: Boolean){ notifications(unreadOnly:$u){ unread hasMore
  items { _id type title body link urgency readAt createdAt } } }"""
UNREAD = 'query{ unreadNotifications { unread } }'
MARK = 'mutation($i: ApiMarkNotificationsReadInput!){ markNotificationsRead(input:$i){ unread } }'
SAVE_ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }'
INVITE = 'mutation($i: ApiInviteMemberInput!){ inviteTeamMember(input:$i){ link } }'
ACCEPT = 'mutation($i: ApiInvitationRefInput!){ acceptTeamInvitation(input:$i){ platform } }'
CREATE = 'mutation($i: ApiCreateOrderInput!){ createOrder(input:$i){ order { _id code } } }'
PROOF = 'mutation($i: ApiSubmitPaymentProofInput!){ submitPaymentProof(input:$i){ order { status } } }'
APPROVE = 'mutation($o: ID!){ approveOrder(order:$o){ order { status } } }'


def a(query, variables=None, token=owner, platform=P):
    return must(query, variables, token, platform)


def items(token, platform=P):
    return must(LIST, {'u': None}, token, platform)['notifications']['items']


def wait_for(token, kind, code, seconds=20):
    deadline = time.time() + seconds
    while time.time() < deadline:
        found = [n for n in items(token) if n['type'] == kind and code in n['body']]
        if found:
            return found[0]
        time.sleep(1)
    return None


def localized(token, locale):
    body = json.dumps({'query': LIST, 'variables': {'u': None}}).encode()
    headers = {'content-type': 'application/json', 'authorization': f'Bearer {token}', 'x-platform': P, 'x-locale': locale}
    try:
        data = json.loads(urllib.request.urlopen(urllib.request.Request(API, body, headers)).read())
    except urllib.error.HTTPError as error:
        data = json.loads(error.read())
    return data['data']['notifications']['items']


STREAM_URL = API.rsplit('/graphql', 1)[0] + '/v1/notifications/stream'
STUDENT_STREAM_URL = API.rsplit('/graphql', 1)[0] + '/v1/notifications/student-stream'
S_LIST = 'query($h: String!){ studentNotifications(host:$h){ unread items { _id type title body link urgency readAt } } }'
S_UNREAD = 'query($h: String!){ studentUnreadNotifications(host:$h){ unread } }'
S_MARK = 'mutation($i: ApiMarkStudentNotificationsReadInput!){ markStudentNotificationsRead(input:$i){ unread } }'


class Stream:

    def __init__(self, token, last_id=None, url=None):
        headers = {'authorization': f'Bearer {token}', 'accept': 'text/event-stream'}
        if last_id:
            headers['last-event-id'] = last_id
        self.response = urllib.request.urlopen(urllib.request.Request(url or STREAM_URL, headers=headers), timeout=60)
        self.events = queue.Queue()
        threading.Thread(target=self._read, daemon=True).start()

    def _read(self):
        event, eid, data = 'message', None, []
        try:
            for raw in self.response:
                line = raw.decode().rstrip('\n')
                if not line:
                    if data:
                        self.events.put((event, eid, json.loads('\n'.join(data))))
                    event, eid, data = 'message', None, []
                elif line.startswith('event: '):
                    event = line[7:]
                elif line.startswith('id: '):
                    eid = line[4:]
                elif line.startswith('data: '):
                    data.append(line[6:])
        except Exception:
            pass

    def wait(self, kind, match=lambda data: True, seconds=20):
        deadline = time.time() + seconds
        while time.time() < deadline:
            try:
                event, eid, data = self.events.get(timeout=max(0.1, deadline - time.time()))
            except queue.Empty:
                break
            if event == kind and match(data):
                return eid, data
        return None

    def close(self):
        self.response.close()


def stream_status(token, url=None):
    headers = {'authorization': f'Bearer {token}'} if token else {}
    try:
        with urllib.request.urlopen(urllib.request.Request(url or STREAM_URL, headers=headers), timeout=10) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code


must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Notifications', 'subdomain': P}}, owner)

try:
    currencies = must('query{ currencies { data { _id currencyCode } } }')['currencies']['data']
    a('mutation($i: ApiUpdatePlatformInput!){ updatePlatform(input:$i){ success } }',
      {'i': {'currency': next(x['_id'] for x in currencies if x['currencyCode'].upper() == 'EGP')}})
    course = a('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id } } }', {'i': {'title': f'إشعارات {STAMP}'}})['createCourse']['course']
    a('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }', {'i': {'course': course['_id'], 'access': 'PAID'}})
    lesson = a('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
               {'i': {'course': course['_id'], 'title': 'درس', 'kind': 'TEXT'}})['createLesson']['lessons'][0]
    a('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }', {'i': {'lesson': lesson['_id'], 'body': 'محتوى'}})
    a('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course['_id']})

    wallet = a('mutation{ installPaymentProvider(provider:WALLET){ installation { _id } } }')['installPaymentProvider']['installation']
    a('mutation($i: ApiConfigurePaymentInput!){ configurePaymentInstallation(input:$i){ installation { configured } } }',
      {'i': {'installation': wallet['_id'], 'values': [
          {'key': 'walletName', 'value': 'فودافون كاش'}, {'key': 'number', 'value': '01055554444'}, {'key': 'accountName', 'value': 'أ. أحمد'}]}})
    a('mutation($i: ID!){ setPaymentInstallationEnabled(installation:$i, enabled:true){ installation { enabled } } }', {'i': wallet['_id']})
    offer = a('mutation($i: ApiSaveOfferInput!){ saveOffer(input:$i){ offer { _id } } }',
              {'i': {'title': 'شهر', 'scope': 'COURSE', 'course': course['_id'], 'priceMinor': 25000, 'durationDays': 30}})['saveOffer']['offer']

    role = a(SAVE_ROLE, {'i': {'title': 'e2e خزينة', 'actions': ['PLATFORM_PAYMENTS_READ', 'PLATFORM_PAYMENTS_REVIEW']}})['saveTeamRole']['role']
    cashier = email_staff('e2e-ntf-cashier@example.com', 'E2E Cashier')
    link = a(INVITE, {'i': {'identifier': 'e2e-ntf-cashier@example.com', 'role': role['_id']}})['inviteTeamMember']['link']
    must(ACCEPT, {'i': {'token': link.rsplit('/invite/', 1)[1]}}, cashier)

    def set_actions(actions):
        a(SAVE_ROLE, {'i': {'role': role['_id'], 'title': 'e2e خزينة', 'actions': actions}})

    def proof_for(student):
        order = must(CREATE, {'i': {'host': HOST, 'offer': offer['_id'], 'method': wallet['_id']}}, student)['createOrder']['order']
        must(PROOF, {'i': {'host': HOST, 'code': order['code'], 'senderNumber': '01099998888', 'amountMinor': 25000,
                           'receiptKey': upload_receipt(student, HOST, order['code'])}}, student)
        return order

    c.check('البداية: الجرس فاضي', must(UNREAD, token=owner, platform=P)['unreadNotifications']['unread'] == 0)

    c.check('البثّ من غير توكن مرفوض (401)', stream_status(None) == 401)
    c.check('وبتوكن طالب مرفوض', stream_status(student_token(HOST, email=STUDENT2_EMAIL)) == 401)
    live_owner, live_cashier = Stream(owner), Stream(cashier)
    c.check('البثّ بيبدأ بـ hello', bool(live_owner.wait('hello', seconds=10)))

    student = student_token(HOST, email=STUDENT2_EMAIL)
    order = proof_for(student)

    mine = wait_for(owner, 'order.needs_review', order['code'])
    c.check('المالك جاله «طلب بانتظار المراجعة»', bool(mine), items(owner))
    if mine:
        c.check('بالرابط النسبي والعاجل ومن غير قراءة', mine['link'] == '/payments/review' and mine['urgency'] == 'high' and mine['readAt'] is None, mine)
        c.check('النصّ بالعربي افتراضيًا', mine['title'] == 'طلب بانتظار المراجعة', mine['title'])
        english = next((n for n in localized(owner, 'en') if n['_id'] == mine['_id']), None)
        c.check('وبالإنجليزي مع x-locale: en', english and english['title'] == 'Order awaiting review' and order['code'] in english['body'], english)
        c.check('مفيش رقم المحفظة ولا رقم الطالب في النصّ', '01055554444' not in json.dumps(mine) and '01099998888' not in json.dumps(mine))

    pushed = live_owner.wait('notification', lambda data: order['code'] in data['body'])
    c.check('الإشعار وصل البثّ لحظيًّا بنفس معرّفه ونصّه', bool(pushed) and mine and pushed[0] == mine['_id'] == pushed[1]['_id']
            and pushed[1]['title'] == 'طلب بانتظار المراجعة' and pushed[1]['platform'], pushed)
    c.check('وبثّ العضو اللي معاه الصلاحية وصله', bool(live_cashier.wait('notification', lambda data: order['code'] in data['body'])))

    theirs = wait_for(cashier, 'order.needs_review', order['code'])
    c.check('العضو اللي معاه payments.review جاله', bool(theirs))
    c.check('المنصّة التانية مابتشوفهوش', all(order['code'] not in n['body'] for n in items(owner, OTHER)))

    if mine:
        must(MARK, {'i': {'ids': [mine['_id']]}}, cashier, P)
        c.check('عضو مايعلّمش إشعار غيره مقروء', next(n for n in items(owner) if n['_id'] == mine['_id'])['readAt'] is None)
        c.rejects('«اتقرا» من غير تحديد مرفوض', q(MARK, {'i': {}}, owner, P))

    student_live = Stream(student, url=f'{STUDENT_STREAM_URL}?host={HOST}')
    a(APPROVE, {'o': order['_id']})
    paid = wait_for(cashier, 'order.paid', order['code'])
    c.check('العضو جاله «تم دفع طلب»', bool(paid))
    time.sleep(2)
    c.check('والمالك اللي قبله بإيده ماجالوش', all(not (n['type'] == 'order.paid' and order['code'] in n['body']) for n in items(owner)))

    def student_items(token):
        return must(S_LIST, {'h': HOST}, token)['studentNotifications']['items']

    got = None
    for _ in range(20):
        got = next((n for n in student_items(student) if n['type'] == 'student.order_paid' and order['code'] in n['body']), None)
        if got:
            break
        time.sleep(1)
    c.check('الطالب جاله «تم تفعيل اشتراكك» برابط طلبه', bool(got) and got['title'] == 'تم تفعيل اشتراكك' and got['link'] == f"/account/orders/{order['code']}", got)
    pushed = student_live.wait('notification', lambda data: order['code'] in data['body'])
    c.check('ووصل بثّه لحظيًّا', bool(pushed) and got and pushed[0] == got['_id'], pushed)
    c.check('وعدّاده واحد', must(S_UNREAD, {'h': HOST}, student)['studentUnreadNotifications']['unread'] == 1)
    c.check('وجرس المالك مافيهوش إشعارات الطالب', all(n['type'] != 'student.order_paid' for n in items(owner)))
    c.check('بثّ الطالب على منصّة تانية مرفوض', stream_status(student, f'{STUDENT_STREAM_URL}?host={host_of(OTHER)}') in (401, 403, 404))
    c.check('ومن غير host مرفوض', stream_status(student, STUDENT_STREAM_URL) == 403)
    c.check('وبتوكن عضو مرفوض', stream_status(owner, f'{STUDENT_STREAM_URL}?host={HOST}') == 401)
    c.rejects('جرس الطالب بتوكن عضو مرفوض', q(S_LIST, {'h': HOST}, owner))
    if got:
        left = must(S_MARK, {'i': {'host': HOST, 'ids': [got['_id']]}}, student)['markStudentNotificationsRead']['unread']
        c.check('«اتقرا» للطالب بيصفّر عدّاده', left == 0)
        c.check('ووصل بثّه كحدث read', bool(student_live.wait('read', lambda data: got['_id'] in (data['ids'] or []))))
    student_live.close()

    before = must(UNREAD, token=cashier, platform=P)['unreadNotifications']['unread']
    set_actions(['PLATFORM_PAYMENTS_READ'])
    after = items(cashier)
    c.check('شيل payments.review خبّى إشعاراتها القديمة', all(n['type'] != 'order.needs_review' for n in after), after)
    c.check('وفضل «تم دفع طلب» (payments.read لسه معاه)', any(n['type'] == 'order.paid' for n in after), after)
    c.check('والعدّاد نقص معاها', must(UNREAD, token=cashier, platform=P)['unreadNotifications']['unread'] == before - 1)

    set_actions(['PLATFORM_COURSES_READ'])
    second_student = student_token(HOST, phone='01012345679')
    second = proof_for(second_student)
    c.check('المالك جاله الإثبات التاني', bool(wait_for(owner, 'order.needs_review', second['code'])))
    time.sleep(2)
    c.check('وبثّه ماوصلهوش', not live_cashier.wait('notification', lambda data: second['code'] in data['body'], seconds=3))
    c.check('وبثّ المالك وصله', bool(live_owner.wait('notification', lambda data: second['code'] in data['body'], seconds=10)))
    left_out = items(cashier)
    c.check('والعضو من غير الصلاحية ماجالوش', all(second['code'] not in n['body'] for n in left_out), left_out)
    c.check('ومن غير payments.read مابيشوفش أي إشعار طلبات', left_out == [], left_out)
    set_actions(['PLATFORM_PAYMENTS_READ'])

    a('mutation($o: ID!, $r: String!){ rejectOrder(order:$o, reason:$r){ order { status } } }', {'o': second['_id'], 'r': 'المبلغ ناقص'})
    rejected = None
    for _ in range(20):
        rejected = next((n for n in student_items(second_student) if n['type'] == 'student.order_rejected'), None)
        if rejected:
            break
        time.sleep(1)
    c.check('الطالب التاني جاله «تعذّر قبول طلبك» بالسبب', bool(rejected) and 'السبب: المبلغ ناقص.' in rejected['body'] and rejected['urgency'] == 'high', rejected)
    c.check('والطالب الأول ماجالوش', all(n['type'] != 'student.order_rejected' for n in student_items(student)))

    if mine:
        left = must(MARK, {'i': {'ids': [mine['_id']]}}, owner, P)['markNotificationsRead']['unread']
        c.check('«اتقرا» بالمعرّف بيرجّع العدّاد', left == must(UNREAD, token=owner, platform=P)['unreadNotifications']['unread'])
        c.check('والإشعار متعلّم', next(n for n in items(owner) if n['_id'] == mine['_id'])['readAt'] is not None)
        c.check('«اتقرا» وصل البثّ كحدث read بالمعرّف', bool(live_owner.wait('read', lambda data: mine['_id'] in (data['ids'] or []))))

    newest = items(owner)[0]['_id']
    live_owner.close()
    third = proof_for(student_token(HOST, email='e2e-ntf-third@example.com', phone='01012345670'))
    missed = wait_for(owner, 'order.needs_review', third['code'])
    resumed = Stream(owner, last_id=newest)
    caught = resumed.wait('notification', lambda data: third['code'] in data['body'], seconds=10)
    c.check('الفايت وصل أول ما البثّ رجع بـ Last-Event-ID', bool(caught) and missed and caught[0] == missed['_id'], caught)
    resumed.close()

    a(APPROVE, {'o': third['_id']})
    grouped = None
    for _ in range(20):
        grouped = next((n for n in items(cashier) if n['type'] == 'order.paid' and third['code'] in n['body']), None)
        if grouped:
            break
        time.sleep(1)
    paid_rows = [n for n in items(cashier) if n['type'] == 'order.paid']
    c.check('الدفع التاني اتجمّع مع الأول في سطر واحد', bool(grouped) and len(paid_rows) == 1 and grouped['title'] == 'طلبات جديدة مدفوعة' and '٢' in grouped['body'], paid_rows)

    PREFS = 'query{ notificationPreferences { preferences { type enabled locked } } }'
    SAVE_PREFS = 'mutation($d: [String!]!){ saveNotificationPreferences(disabled:$d){ preferences { type enabled } } }'
    prefs = {p['type']: p for p in must(PREFS, token=cashier)['notificationPreferences']['preferences']}
    c.check('التفضيلات فيها الأنواع والعاجل مقفول', prefs.get('order.needs_review', {}).get('locked') is True and prefs.get('order.paid', {}).get('locked') is False
            and 'student.order_paid' not in prefs, list(prefs))
    c.rejects('قفل نوع عاجل مرفوض', q(SAVE_PREFS, {'d': ['order.needs_review']}, cashier))
    c.rejects('نوع مش معروف مرفوض', q(SAVE_PREFS, {'d': ['order.hack']}, cashier))
    saved = {p['type']: p['enabled'] for p in must(SAVE_PREFS, {'d': ['order.paid']}, cashier)['saveNotificationPreferences']['preferences']}
    c.check('قفل «دفع طلب» اتحفظ', saved.get('order.paid') is False, saved)
    must(MARK, {'i': {'all': True}}, cashier, P)
    fourth = proof_for(student_token(HOST, email='e2e-ntf-fourth@example.com', phone='01012345672'))
    wait_for(owner, 'order.needs_review', fourth['code'])
    a(APPROVE, {'o': fourth['_id']})
    time.sleep(4)
    c.check('العضو اللي قفل «دفع طلب» ماجالوش', all(fourth['code'] not in n['body'] for n in items(cashier)), items(cashier)[:2])
    must(SAVE_PREFS, {'d': []}, cashier)

    acc = must('query{ accountNotifications { unread items { _id type } } accountUnreadNotifications { unread } }', token=owner)
    c.check('جرس الحساب شغّال من غير منصّة', acc['accountNotifications']['unread'] == acc['accountUnreadNotifications']['unread'], acc)
    c.check('ومافيهوش إشعارات المنصّات', all(not n['type'].startswith('order.') for n in acc['accountNotifications']['items']))
    c.rejects('«اتقرا» للحساب من غير تحديد مرفوض', q('mutation($i: ApiMarkNotificationsReadInput!){ markAccountNotificationsRead(input:$i){ unread } }', {'i': {}}, owner))
    c.check('«اتقرا الكل» بيصفّر', must(MARK, {'i': {'all': True}}, cashier, P)['markNotificationsRead']['unread'] == 0)
    c.check('وقايمة غير المقروء فاضية', must(LIST, {'u': True}, cashier, P)['notifications']['items'] == [])
    c.check('و«اتقرا» بتاع العضو ماوصلش بثّ المالك', not resumed.wait('read', seconds=2))
    live_cashier.close()
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=owner, platform=P)[1] is None)

sys.exit(c.done())

import datetime
import secrets
import sys

from lib import Checks, email_staff, host_of, must, q, staff_token, student_id, student_token

c = Checks()
owner = staff_token()
RUN = secrets.token_hex(3)
A = f'e2e-cards-{RUN}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Cards', 'subdomain': A}}, owner)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)

CARDS = 'query($i: ApiStudentCardsInput){ studentCards(input:$i){ skipped cards { _id name code version token svg groups { name } } } }'
SCAN = ('mutation($i: ApiScanStudentCardInput!){ scanStudentCard(input:$i){ error student { _id name code status } '
        'attendance { state rejection session title status lateMinutes } } }')
REISSUE = 'mutation($s: ID!){ reissueStudentCard(student:$s){ card { token version } } }'
ROSTER = 'query($s: ID!){ sessionAttendance(session:$s){ rows { student status source } } }'


def session(title, starts, group):
    am('mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }',
       {'i': {'title': title, 'group': group, 'startsAt': starts.isoformat(), 'durationMin': 60, 'mode': 'IN_PERSON', 'place': 'قاعة ١', 'remind': False}})
    rows = am('query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }',
              {'f': (starts - datetime.timedelta(minutes=1)).isoformat(), 't': (starts + datetime.timedelta(minutes=1)).isoformat()})['classSessions']['sessions']
    return next(row['_id'] for row in rows if row['title'] == title)


def scan(card, attend=None, run=a):
    variables = {'i': {'card': card} if attend is None else {'card': card, 'attend': attend}}
    data, error = run(SCAN, variables)
    return (data or {}).get('scanStudentCard'), error


def mine(sid, rows):
    return [row for row in rows if row['student'] == sid]


try:
    am('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': f'السبت {RUN}'}})
    group = next(g['_id'] for g in am('query{ studentGroups { groups { _id name } } }')['studentGroups']['groups'] if g['name'] == f'السبت {RUN}')
    add = 'mutation($i: ApiAddStudentInput!){ addStudent(input:$i){ student } }'
    s1 = am(add, {'i': {'name': 'أحمد البطاقة', 'email': f'e2e-card-1-{RUN}@example.com', 'group': group}})['addStudent']['student']
    s2 = am(add, {'i': {'name': 'بسمة البطاقة', 'email': f'e2e-card-2-{RUN}@example.com', 'group': group}})['addStudent']['student']
    s3 = am(add, {'i': {'name': 'كريم بلا مجموعة', 'email': f'e2e-card-3-{RUN}@example.com'}})['addStudent']['student']

    printed = am(CARDS, {'i': {'group': group}})['studentCards']
    cards = {row['_id']: row for row in printed['cards']}
    c.check('بطاقات المجموعة بس، بالترتيب بالاسم', list(cards) == [s1, s2], [row['name'] for row in printed['cards']])
    card1 = cards[s1]
    c.check('الكود أرقام بس وفيه رقم الطالب', card1['token'].isdigit() and card1['token'].startswith(card1['code']) and len(card1['code']) >= 5, card1['token'])
    c.check('صورة QR من السيرفر واسم المجموعة', card1['svg'].lstrip().startswith('<svg') and card1['groups'][0]['name'] == f'السبت {RUN}')
    one = am(CARDS, {'i': {'students': [s3]}})['studentCards']['cards']
    c.check('طالب بعينه برّه المجموعة', [row['_id'] for row in one] == [s3])
    card3 = one[0]

    MINE = 'query($h: String!){ myStudentCard(host:$h){ card { code version token } } }'
    host = host_of(A)
    learner = student_token(host, phone=None)
    me = student_id(host, learner)
    c.check('أكاديمية من غير حضوري = مفيش «بطاقتي»', must(MINE, {'h': host}, learner)['myStudentCard']['card'] is None)

    hit, _ = scan(card1['token'])
    c.check('المسح بيرجّع الطالب', hit and hit['student']['_id'] == s1 and not hit['error'], hit)
    c.check('مفيش حصّة دلوقتي = «لا توجد حصّة»', hit['attendance']['state'] == 'NONE', hit['attendance'])
    arabic = ''.join(chr(0x0660 + int(d)) for d in card1['token'])
    hit, _ = scan(f'{arabic[:6]} {arabic[6:]}')
    c.check('الأرقام الهندي والمسافات من القارئ', hit and hit['student'] and hit['student']['_id'] == s1, hit)
    forged = card1['token'][:-1] + str((int(card1['token'][-1]) + 1) % 10)
    hit, _ = scan(forged)
    c.check('توقيع غلط = غير صالحة من غير طالب', hit['error'] == 'INVALID' and hit['student'] is None, hit)
    hit, _ = scan(card1['code'])
    c.check('رقم الطالب لوحده مش بطاقة', hit['error'] == 'INVALID')

    now = datetime.datetime.now(datetime.timezone.utc)
    live = session('حصّة شغّالة', now - datetime.timedelta(minutes=5), group)
    next_one = session('حصّة بعدها', now + datetime.timedelta(minutes=10), group)
    mine_card = must(MINE, {'h': host}, learner)['myStudentCard']['card']
    printed_me = am(CARDS, {'i': {'students': [me]}})['studentCards']['cards'][0]
    c.check('«بطاقتي» = نفس البطاقة المطبوعة', mine_card and mine_card['token'] == printed_me['token'], (mine_card, printed_me['token']))
    hit, _ = scan(card1['token'])
    c.check('المسح سجّل حضور في الأقرب', hit['attendance']['state'] == 'RECORDED' and hit['attendance']['session'] == live and hit['attendance']['status'] == 'PRESENT', hit['attendance'])
    rows = mine(s1, am(ROSTER, {'s': live})['sessionAttendance']['rows'])
    c.check('السجلّ بمصدر البطاقة', len(rows) == 1 and rows[0]['source'] == 'CARD', rows)
    hit, _ = scan(card1['token'])
    c.check('المسح التاني للحصّة اللي بعدها', hit['attendance']['state'] == 'RECORDED' and hit['attendance']['session'] == next_one, hit['attendance'])
    hit, _ = scan(card1['token'])
    c.check('المسح التالت = متسجّل بالفعل', hit['attendance']['state'] == 'ALREADY', hit['attendance'])
    c.check('سجلّ واحد بس لكل حصّة', len(mine(s1, am(ROSTER, {'s': live})['sessionAttendance']['rows'])) == 1
            and len(mine(s1, am(ROSTER, {'s': next_one})['sessionAttendance']['rows'])) == 1)

    hit, _ = scan(card3['token'])
    c.check('طالب مش من جمهور الحصّة = «لا توجد حصّة»', hit['attendance']['state'] == 'NONE', hit['attendance'])
    hit, _ = scan(cards[s2]['token'], attend=False)
    c.check('«من غير حضور» مابيكتبش', hit['attendance']['state'] == 'SKIPPED' and not any(row['status'] for row in mine(s2, am(ROSTER, {'s': live})['sessionAttendance']['rows'])),
            hit['attendance'])

    fresh = am(REISSUE, {'s': s1})['reissueStudentCard']['card']
    hit, _ = scan(card1['token'])
    c.check('البطاقة القديمة «اتبدّلت»', hit['error'] == 'REPLACED' and hit['student'] is None, hit)
    hit, _ = scan(fresh['token'])
    am(REISSUE, {'s': me})
    c.check('البديلة بتغيّر «بطاقتي» كمان', must(MINE, {'h': host}, learner)['myStudentCard']['card']['version'] == 1)
    c.check('البديلة شغّالة بإصدار جديد', fresh['version'] == 1 and hit['student']['_id'] == s1, (fresh, hit))

    am('mutation($i: ApiSetStudentStatusInput!){ setStudentStatus(input:$i){ success } }', {'i': {'student': s2, 'status': 'SUSPENDED'}})
    hit, _ = scan(cards[s2]['token'])
    c.check('الموقوف بيتعرف ومابيتسجّلش', hit['student']['status'] == 'SUSPENDED' and hit['attendance']['state'] == 'SUSPENDED', hit)

    SAVE_ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }'
    role = am(SAVE_ROLE, {'i': {'title': 'e2e استقبال', 'actions': ['PLATFORM_TUITION_COLLECT']}})['saveTeamRole']['role']
    clerk_email = 'e2e-cards-clerk@example.com'
    clerk = email_staff(clerk_email, 'E2E Card Clerk')
    link = am('mutation($i: ApiInviteMemberInput!){ inviteTeamMember(input:$i){ link } }', {'i': {'identifier': clerk_email, 'role': role['_id']}})['inviteTeamMember']['link']
    must('mutation($i: ApiInvitationRefInput!){ acceptTeamInvitation(input:$i){ platform } }', {'i': {'token': link.rsplit('/invite/', 1)[1]}}, clerk)
    k = lambda query, variables=None: q(query, variables, clerk, A)
    hit, error = scan(fresh['token'], run=k)
    c.check('«التحصيل» بتمسح ومابتسجّلش حضور', not error and hit['attendance']['state'] == 'NOT_ALLOWED', (hit, error))
    c.check('«التحصيل» مابتعملش بطاقة بديلة', k(REISSUE, {'s': s1})[1] is not None)
    am(SAVE_ROLE, {'i': {'role': role['_id'], 'title': 'e2e استقبال', 'actions': ['PLATFORM_COURSES_READ']}})
    c.check('من غير صلاحية المسح مرفوض', scan(fresh['token'], run=k)[1] is not None)
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=owner, platform=A)[1] is None)

sys.exit(c.done())

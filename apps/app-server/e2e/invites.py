import sys
import time

from lib import Checks, STUDENT_EMAIL, e2e_platform, host_of, must, q, staff_token, student_id, student_token

INVITE = """mutation($i: ApiInviteStudentsInput!){ inviteStudents(input:$i){ invited added pending invalid } }"""
PENDING = 'query{ studentInvites { invites { _id email group { name } } } }'
GROUPS = 'query{ studentGroups { groups { _id name stats { members } } } }'
ACCESS = 'query($s: ID!){ studentAccess(student:$s){ groups { name } } }'

c = Checks()
token = staff_token()
A = e2e_platform(token)
B = 'e2e-courses-b'
HOST = host_of(A)
STAMP = int(time.time())
NEW, CANCELLED = f'e2e-inv-{STAMP}@example.com', f'e2e-inv-{STAMP}-x@example.com'
NAME = f'دعوات e2e {STAMP}'
group_id = None


def a(query, variables=None, platform=A):
    return q(query, variables, token, platform)


def groups_of(student_token_value):
    sid = student_id(HOST, student_token_value)
    return [g['name'] for g in must(ACCESS, {'s': sid}, token, A)['studentAccess']['groups']]


try:
    existing = student_token(HOST)
    must('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': NAME}}, token, A)
    group_id = next(g['_id'] for g in must(GROUPS, token=token, platform=A)['studentGroups']['groups'] if g['name'] == NAME)

    data, err = a(INVITE, {'i': {'group': group_id, 'emails': [STUDENT_EMAIL, NEW, f'  {NEW.upper()} ', 'مش بريد', 'a@b']}})
    r = (data or {}).get('inviteStudents')
    c.check('الكشف اتقبل رغم إن فيه بريد غلط', not err and r, err)
    c.check('المسجّل اتحطّ في المجموعة على طول (added=1)', r and r['added'] == 1, r)
    c.check('الجديد اتدعى مرّة واحدة رغم التكرار بحروف كبيرة ومسافات (invited=1)', r and r['invited'] == 1, r)
    c.check('الغلط رجع للمدرّس', r and sorted(r['invalid']) == sorted(['مش بريد', 'a@b']), r)
    c.check('الطالب المسجّل بقى في المجموعة فعلًا', NAME in groups_of(existing))

    pending = must(PENDING, token=token, platform=A)['studentInvites']['invites']
    mine = [row for row in pending if row['email'] == NEW]
    c.check('الدعوة في القايمة بمجموعتها، والمسجّل مش فيها',
            len(mine) == 1 and mine[0]['group']['name'] == NAME and all(row['email'] != STUDENT_EMAIL for row in pending), mine)

    r = must(INVITE, {'i': {'group': group_id, 'emails': [NEW]}}, token, A)['inviteStudents']
    c.check('رفع نفس البريد تاني: مفيش دعوة جديدة ولا بريد تاني (pending=1)', r['invited'] == 0 and r['pending'] == 1, r)

    c.rejects('مجموعة منصّة تانية مرفوضة', a(INVITE, {'i': {'group': group_id, 'emails': [NEW]}}, B))
    other = must(PENDING, token=token, platform=B)['studentInvites']['invites']
    c.check('منصّة تانية ماتشوفش دعوات دي', all(row['email'] != NEW for row in other), other)
    c.rejects('الطالب مايدعيش', q(INVITE, {'i': {'emails': [NEW]}}, existing, A))
    c.rejects('ولا يشوف الدعوات', q(PENDING, None, existing, A))
    c.rejects('كشف فاضي مرفوض', a(INVITE, {'i': {'emails': []}}))

    must(INVITE, {'i': {'group': group_id, 'emails': [CANCELLED]}}, token, A)
    invite_id = next(row['_id'] for row in must(PENDING, token=token, platform=A)['studentInvites']['invites'] if row['email'] == CANCELLED)
    c.rejects('منصّة تانية ماتلغيش الدعوة', a('mutation($i: ID!){ cancelStudentInvite(invite:$i){ success } }', {'i': invite_id}, B))
    must('mutation($i: ID!){ cancelStudentInvite(invite:$i){ success } }', {'i': invite_id}, token, A)
    gone = student_token(HOST, email=CANCELLED)
    c.check('اللي دعوته اتلغت دخل عادي ومش في المجموعة', NAME not in groups_of(gone))

    invited = student_token(HOST, email=NEW)
    c.check('المدعو دخل واتحطّ في المجموعة لوحده', NAME in groups_of(invited))
    left = must(PENDING, token=token, platform=A)['studentInvites']['invites']
    c.check('والدعوة اتقفلت (مش في المعلّقة)', all(row['email'] != NEW for row in left), left)
    members = next(g['stats']['members'] for g in must(GROUPS, token=token, platform=A)['studentGroups']['groups'] if g['_id'] == group_id)
    c.check('المجموعة فيها الاتنين', members == 2, members)

finally:
    if group_id:
        q('mutation($g: ID!){ deleteStudentGroup(group:$g){ success } }', {'g': group_id}, token, A)

sys.exit(c.done())

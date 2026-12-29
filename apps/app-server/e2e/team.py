import base64
import json
import sys
import time

from lib import CONTEXT, STAFF_PASSWORD, Checks, e2e_platform, email_staff, must, otp_code, q, staff_token

c = Checks()
owner = staff_token()
A = e2e_platform(owner)
B = 'e2e-courses-b'
RUN = int(time.time()) % 10**8
B_EMAIL = 'e2e-team-b@example.com'
C_PHONE = f'010{RUN:08d}'
C_EMAIL = f'e2e-team-c-{RUN}@example.com'

ROLES = 'query{ teamRoles { maxRoles roles { _id title actions system members editable assignable } } }'
SAVE_ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id title actions editable } } }'
DEL_ROLE = 'mutation($r: ID!){ deleteTeamRole(role:$r){ success } }'
MEMBERS = 'query{ teamMembers { members { _id name email phone roleId roleTitle owner self manageable } } }'
CHANGE = 'mutation($m: ID!, $r: ID!){ changeTeamMemberRole(member:$m, role:$r){ success } }'
REMOVE = 'mutation($m: ID!){ removeTeamMember(member:$m){ success } }'
INVITES = 'query{ teamInvitations { invitations { _id channel identifier roleTitle status invitedBy } } }'
INVITE = """mutation($i: ApiInviteMemberInput!){ inviteTeamMember(input:$i){ link emailed message
              invitation { _id channel identifier roleTitle status } } }"""
RESEND = 'mutation($i: ID!){ resendTeamInvitation(invitation:$i){ link emailed } }'
REVOKE = 'mutation($i: ID!){ revokeTeamInvitation(invitation:$i){ success } }'
PREVIEW = """query($t: String!){ invitationPreview(token:$t){ invitation {
               _id platformName platformSubdomain roleTitle actions channel maskedIdentifier status invitedBy } } }"""
MINE = 'query{ myInvitations { invitations { _id platformSubdomain roleTitle maskedIdentifier status } } }'
ACCEPT = 'mutation($i: ApiInvitationRefInput!){ acceptTeamInvitation(input:$i){ platform message } }'
DECLINE = 'mutation($i: ApiInvitationRefInput!){ declineTeamInvitation(input:$i){ success } }'
LEAVE = 'mutation{ leavePlatform { success } }'
MY_PLATFORMS = 'query{ myPlatforms { data { subdomain } } }'


def a(query, variables=None, token=owner, platform=A):
    return q(query, variables, token, platform)


def token_of(link):
    return link.rsplit('/invite/', 1)[1]


def code_of(error):
    return error or ''


def otp_id(jwt):
    payload = jwt.split('.')[1]
    return json.loads(base64.urlsafe_b64decode(payload + '=' * (-len(payload) % 4)))['otpId']


def phone_staff(phone, name):
    countries = must('query{ countries { data { _id code } } }')['countries']['data']
    egypt = next(x['_id'] for x in countries if (x.get('code') or '').upper() == 'EG')
    challenge = must('mutation($i: ApiCheckIdentifierInput!){ checkIdentifier(input:$i){ token } }',
                     {'i': {'type': 'PHONE', 'identifier': phone, 'country': egypt}})['checkIdentifier']['token']
    verified = must('mutation($i: ApiVerifyOtpInput!){ verifyOtp(input:$i){ token } }',
                    {'i': {'token': challenge, 'otp': otp_code(otp_id(challenge))}})['verifyOtp']['token']
    return must('mutation($i: ApiRegisterInput!){ register(input:$i){ tokens { accessToken } } }',
                {'i': {'token': verified, 'fullname': name, 'password': STAFF_PASSWORD, 'gender': 'MALE',
                       'dateOfBirth': '1995-01-01', 'context': CONTEXT}})['register']['tokens']['accessToken']


def cleanup():
    for row in (a(INVITES)[0] or {}).get('teamInvitations', {}).get('invitations', []):
        a(REVOKE, {'i': row['_id']})
    for row in (a(MEMBERS)[0] or {}).get('teamMembers', {}).get('members', []):
        if not row['owner']:
            a(REMOVE, {'m': row['_id']})
    for row in (a(ROLES)[0] or {}).get('teamRoles', {}).get('roles', []):
        if not row['system'] and row['title'].startswith('e2e'):
            a(DEL_ROLE, {'r': row['_id']})


cleanup()

try:
    b = email_staff(B_EMAIL, 'E2E Team B')
    cu = phone_staff(C_PHONE, 'E2E Team C')

    roles = must(ROLES, token=owner, platform=A)['teamRoles']
    system = next(x for x in roles['roles'] if x['system'])
    c.check('دور المالك نظامي: مابيتعدّلش ومابيتسندش', not system['editable'] and not system['assignable'] and system['members'] == 1, system)

    c.rejects('دور من غير صلاحيات مرفوض', a(SAVE_ROLE, {'i': {'title': 'e2e فاضي', 'actions': []}}))
    c.rejects('صلاحية مش معروفة مرفوضة', a(SAVE_ROLE, {'i': {'title': 'e2e غلط', 'actions': ['NOPE']}}))

    helper = must(SAVE_ROLE, {'i': {'title': 'e2e مساعد', 'actions': [
        'PLATFORM_COURSES_READ', 'PLATFORM_MEMBERS_READ', 'PLATFORM_MEMBERS_WRITE']}}, owner, A)['saveTeamRole']['role']
    cashier = must(SAVE_ROLE, {'i': {'title': 'e2e محاسب', 'actions': [
        'PLATFORM_PAYMENTS_READ', 'PLATFORM_PAYMENTS_REVIEW']}}, owner, A)['saveTeamRole']['role']
    c.check('دوران اتعملوا', helper['editable'] and len(helper['actions']) == 3, helper)
    c.rejects('اسم مكرّر مرفوض', a(SAVE_ROLE, {'i': {'title': 'e2e مساعد', 'actions': ['PLATFORM_COURSES_READ']}}))
    data, err = a(SAVE_ROLE, {'i': {'role': helper['_id'], 'title': 'e2e مساعد', 'description': 'يتابع', 'actions': [
        'PLATFORM_COURSES_READ', 'PLATFORM_MEMBERS_READ', 'PLATFORM_MEMBERS_WRITE']}})
    c.check('التعديل بنفس الاسم مايتحسبش تكرارًا', not err, err)

    c.rejects('منصّة تانية ماتعدّلش الدور', a(SAVE_ROLE, {'i': {'role': helper['_id'], 'title': 'x', 'actions': ['PLATFORM_COURSES_READ']}}, platform=B))
    c.rejects('ولا تحذفه', a(DEL_ROLE, {'r': helper['_id']}, platform=B))
    c.check('ومش شايفاه', all(x['_id'] != helper['_id'] for x in must(ROLES, token=owner, platform=B)['teamRoles']['roles']))

    c.rejects('معرّف مش بريد ولا تليفون مرفوض', a(INVITE, {'i': {'identifier': 'not-an-id', 'role': helper['_id']}}))
    c.rejects('رقم محلي لدولة مش معروفة مرفوض', a(INVITE, {'i': {'identifier': '0501234567', 'role': helper['_id']}}))
    c.rejects('الدعوة بدور المالك مرفوضة', a(INVITE, {'i': {'identifier': B_EMAIL, 'role': system['_id']}}))
    c.rejects('دور منصّة تانية مرفوض', a(INVITE, {'i': {'identifier': B_EMAIL, 'role': helper['_id']}}, platform=B))

    data, err = a(INVITE, {'i': {'identifier': f'  {B_EMAIL.upper()} ', 'role': helper['_id']}})
    invite_b = (data or {}).get('inviteTeamMember')
    c.check('دعوة بالبريد: اتطبّع، اتبعت، ورجع رابط',
            bool(invite_b) and invite_b['emailed'] and invite_b['invitation']['identifier'] == B_EMAIL and '/invite/' in invite_b['link'], err or invite_b)
    token_b = token_of(invite_b['link'])
    c.rejects('نفس الشخص تاني مرفوض', a(INVITE, {'i': {'identifier': B_EMAIL, 'role': cashier['_id']}}))
    listed = must(INVITES, token=owner, platform=A)['teamInvitations']['invitations']
    c.check('الدعوة في قايمة المنصّة معلّقة', any(x['identifier'] == B_EMAIL and x['status'] == 'PENDING' for x in listed), listed)
    c.check('ومش في قايمة منصّة تانية', all(x['identifier'] != B_EMAIL for x in must(INVITES, token=owner, platform=B)['teamInvitations']['invitations']))

    view = must(PREVIEW, {'t': token_b})['invitationPreview']['invitation']
    c.check('المعاينة عامّة: المنصّة والدور، والبريد مخفي',
            view['platformSubdomain'] == A and view['roleTitle'] == 'e2e مساعد' and view['status'] == 'PENDING'
            and view['maskedIdentifier'] == 'e***@example.com' and B_EMAIL not in json.dumps(view), view)
    c.rejects('رمز غلط: غير موجودة', q(PREVIEW, {'t': 'x' * 43}))

    data, err = q(ACCEPT, {'i': {'token': token_b}}, cu)
    c.check('حساب مامعهوش البريد المدعوّ مايقبلش حتى بالرابط', err is not None and 'موجّهة' in err, err or data)
    c.rejects('ولا بالـid', q(ACCEPT, {'i': {'id': view['_id']}}, cu))
    c.rejects('ولا يرفضها', q(DECLINE, {'i': {'id': view['_id']}}, cu))
    c.check('ومش في «دعواتي» عنده', must(MINE, token=cu)['myInvitations']['invitations'] == [])
    c.rejects('القبول من غير جلسة مرفوض', q(ACCEPT, {'i': {'token': token_b}}))

    mine = must(MINE, token=b)['myInvitations']['invitations']
    c.check('المدعوّ شايفها في «دعواتي»', any(x['_id'] == view['_id'] and x['platformSubdomain'] == A for x in mine), mine)
    c.check('وقبلها مش عضو', all(p['subdomain'] != A for p in must(MY_PLATFORMS, token=b)['myPlatforms']['data']))
    data, err = q(ACCEPT, {'i': {'token': token_b}}, b)
    c.check('القبول بالرمز', not err and data['acceptTeamInvitation']['platform'] == A, err)
    c.check('المنصّة ظهرت في منصّاته', any(p['subdomain'] == A for p in must(MY_PLATFORMS, token=b)['myPlatforms']['data']))
    c.rejects('القبول مرّة تانية مرفوض', q(ACCEPT, {'i': {'token': token_b}}, b))
    c.check('الدعوة خرجت من المعلّق', all(x['identifier'] != B_EMAIL for x in must(INVITES, token=owner, platform=A)['teamInvitations']['invitations']))
    c.rejects('دعوة عضو موجود مرفوضة', a(INVITE, {'i': {'identifier': B_EMAIL, 'role': cashier['_id']}}))

    data, err = q('query{ platformOffers { offers { _id } } }', None, b, A)
    c.check('معاه قراءة الكورسات: العروض بتفتح', not err, err)
    c.rejects('مامعهوش المدفوعات: الطلبات مقفولة', q('query{ ordersSummary { summary { paidCount } } }', None, b, A))
    c.rejects('مامعهوش تعديل الكورسات', q('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id } } }', {'i': {'title': 'x'}}, b, A))

    members = must(MEMBERS, token=b, platform=A)['teamMembers']['members']
    me = next(x for x in members if x['self'])
    boss = next(x for x in members if x['owner'])
    c.check('العضو شايف الفريق: المالك مش قابل للإدارة ولا هو نفسه', not boss['manageable'] and not me['manageable'] and me['email'] == B_EMAIL, members)

    c.rejects('مايعملش دورًا بصلاحية مش عنده', q(SAVE_ROLE, {'i': {'title': 'e2e تصعيد', 'actions': ['PLATFORM_COURSES_READ', 'PLATFORM_PAYMENTS_WRITE']}}, b, A))
    sub = must(SAVE_ROLE, {'i': {'title': 'e2e قارئ', 'actions': ['PLATFORM_COURSES_READ']}}, b, A)['saveTeamRole']['role']
    c.check('ويعمل دورًا من اللي عنده', sub['editable'], sub)
    c.rejects('مايعدّلش دوره هو', q(SAVE_ROLE, {'i': {'role': helper['_id'], 'title': 'e2e مساعد', 'actions': ['PLATFORM_COURSES_READ', 'PLATFORM_MEMBERS_READ', 'PLATFORM_MEMBERS_WRITE', 'PLATFORM_COURSES_WRITE']}}, b, A))
    c.rejects('مايعدّلش دورًا فيه صلاحيات مش عنده — حتى بتقليلها', q(SAVE_ROLE, {'i': {'role': cashier['_id'], 'title': 'e2e محاسب', 'actions': ['PLATFORM_COURSES_READ']}}, b, A))
    c.rejects('ولا يحذفه', q(DEL_ROLE, {'r': cashier['_id']}, b, A))
    c.rejects('مايدعوش بدور أعلى منه', q(INVITE, {'i': {'identifier': 'e2e-x@example.com', 'role': cashier['_id']}}, b, A))
    c.rejects('مايغيّرش دوره', q(CHANGE, {'m': me['_id'], 'r': sub['_id']}, b, A))
    c.rejects('مايشيلش نفسه من هنا', q(REMOVE, {'m': me['_id']}, b, A))
    c.rejects('مايشيلش المالك', q(REMOVE, {'m': boss['_id']}, b, A))
    c.rejects('ولا يغيّر دوره', q(CHANGE, {'m': boss['_id'], 'r': sub['_id']}, b, A))
    shown = {x['_id']: x for x in must(ROLES, token=b, platform=A)['teamRoles']['roles']}
    c.check('الواجهة بتاخد نفس الحكم: دوره مش قابل للتعديل، والمحاسب مش قابل للإسناد',
            not shown[helper['_id']]['editable'] and not shown[cashier['_id']]['assignable'] and shown[sub['_id']]['editable'], shown)

    invite_c = must(INVITE, {'i': {'identifier': C_EMAIL, 'role': sub['_id']}}, b, A)['inviteTeamMember']
    token_c = token_of(invite_c['link'])
    data, err = q(ACCEPT, {'i': {'token': token_c}}, cu)
    c.check('لسه ماعندوش البريد: مطلوب إضافته وتوثيقه', err is not None and 'توثيقه' in err, err or data)
    challenge = must('mutation($i: ApiAddIdentifierInput!){ addIdentifier(input:$i){ token } }',
                     {'i': {'type': 'EMAIL', 'identifier': C_EMAIL}}, cu)['addIdentifier']['token']
    c.rejects('البريد اتضاف بس لسه ماتوثّقش: برضه مرفوض', q(ACCEPT, {'i': {'token': token_c}}, cu))
    must('mutation($i: ApiConfirmIdentifierInput!){ confirmIdentifier(input:$i){ success } }',
         {'i': {'token': challenge, 'otp': otp_code(otp_id(challenge))}}, cu)
    data, err = q(ACCEPT, {'i': {'token': token_c}}, cu)
    c.check('بعد التوثيق: القبول بنفس الحساب، من غير تسجيل تاني', not err and data['acceptTeamInvitation']['platform'] == A, err)

    members = must(MEMBERS, token=owner, platform=A)['teamMembers']['members']
    row_c = next(x for x in members if x['email'] == C_EMAIL)
    row_b = next(x for x in members if x['email'] == B_EMAIL)
    c.check('العضو الجديد بدوره وتليفونه وبريده', row_c['roleTitle'] == 'e2e قارئ' and row_c['phone'].endswith(C_PHONE[1:]), row_c)

    must(CHANGE, {'m': row_b['_id'], 'r': cashier['_id']}, owner, A)
    data, err = q('query{ ordersSummary { summary { paidCount } } }', None, b, A)
    c.check('اتنقل للمحاسب: الطلبات فتحت بنفس الجلسة', not err, err)
    c.rejects('وإدارة الفريق اتقفلت', q(ROLES, None, b, A))
    c.rejects('والعروض كمان', q('query{ platformOffers { offers { _id } } }', None, b, A))
    c.rejects('منصّة تانية ماتغيّرش العضو', a(CHANGE, {'m': row_b['_id'], 'r': sub['_id']}, platform=B))

    data, err = a(DEL_ROLE, {'r': cashier['_id']})
    c.check('حذف دور عليه عضو مرفوض وبيقول السبب', err is not None and 'مُسنَد' in err, err or data)

    must(REMOVE, {'m': row_c['_id']}, owner, A)
    c.rejects('العضو المُزال اتقفل فورًا', q('query{ platformOffers { offers { _id } } }', None, cu, A))
    data, err = a(INVITE, {'i': {'identifier': C_PHONE, 'role': sub['_id']}})
    phone_invite = (data or {}).get('inviteTeamMember')
    c.check('دعوة بالتليفون: الرقم دولي، من غير بريد، برابط يتنسخ',
            bool(phone_invite) and not phone_invite['emailed'] and phone_invite['invitation']['identifier'] == '+2' + C_PHONE
            and phone_invite['invitation']['channel'] == 'PHONE', err or phone_invite)
    c.rejects('حساب تاني مايقبلش دعوة التليفون', q(ACCEPT, {'i': {'id': phone_invite['invitation']['_id']}}, b))
    mine = must(MINE, token=cu)['myInvitations']['invitations']
    c.check('صاحب الرقم شايفها في «دعواتي»', [x['_id'] for x in mine] == [phone_invite['invitation']['_id']], mine)

    old = token_of(phone_invite['link'])
    again = must(RESEND, {'i': phone_invite['invitation']['_id']}, owner, A)['resendTeamInvitation']
    c.rejects('بعد إعادة الإرسال الرابط القديم بطل', q(PREVIEW, {'t': old}))
    c.check('والجديد شغّال', must(PREVIEW, {'t': token_of(again['link'])})['invitationPreview']['invitation']['status'] == 'PENDING')
    data, err = q(ACCEPT, {'i': {'id': phone_invite['invitation']['_id']}}, cu)
    c.check('القبول بالـid من «دعواتي»', not err, err)

    gone = must(INVITE, {'i': {'identifier': 'e2e-revoked@example.com', 'role': sub['_id']}}, owner, A)['inviteTeamMember']
    c.rejects('منصّة تانية ماتلغيش الدعوة', a(REVOKE, {'i': gone['invitation']['_id']}, platform=B))
    must(REVOKE, {'i': gone['invitation']['_id']}, owner, A)
    c.check('الملغاة حالتها ملغاة في المعاينة', must(PREVIEW, {'t': token_of(gone['link'])})['invitationPreview']['invitation']['status'] == 'REVOKED')
    data, err = a(INVITE, {'i': {'identifier': 'e2e-revoked@example.com', 'role': sub['_id']}})
    c.check('وبعد الإلغاء يتدعى من جديد', not err, err)

    c.rejects('المالك مايغادرش', a(LEAVE))
    must(LEAVE, token=b, platform=A)
    c.check('العضو غادر: المنصّة راحت من منصّاته', all(p['subdomain'] != A for p in must(MY_PLATFORMS, token=b)['myPlatforms']['data']))
    c.rejects('ووصوله اتقفل', q('query{ ordersSummary { summary { paidCount } } }', None, b, A))

finally:
    cleanup()
    left = must(ROLES, token=owner, platform=A)['teamRoles']['roles']
    members = must(MEMBERS, token=owner, platform=A)['teamMembers']['members']
    c.check('التنضيف: المنصّة رجعت لمالكها بس', len(members) == 1 and all(x['system'] or not x['title'].startswith('e2e') for x in left), (members, left))

sys.exit(c.done())

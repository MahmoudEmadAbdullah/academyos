import json
import os
import secrets
import sys

from lib import STAFF_PASSWORD, Checks, email_staff, must, q, staff_token

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.teachers-seed.json')
if not os.path.exists(STATE):
    sys.exit('شغّل teachers_seed.py setup الأول')
seed = json.load(open(STATE, encoding='utf-8'))

c = Checks()
owner = staff_token()
A = seed['platform']
RUN = secrets.token_hex(2)
MEMBER_EMAIL = 'e2e-activity-member@example.com'

ACTIVITY = """query($i: ApiOverviewActivityInput!){ overviewActivity(input:$i){ hasMore students
  entries { _id type area count account subject context reason amountMinor support actor { name owner } changes { field before after } } } }"""
STATUS = 'mutation($i: ApiSetStudentStatusInput!){ setStudentStatus(input:$i){ success } }'
SAVE_ROLE = 'mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }'
INVITE = 'mutation($i: ApiInviteMemberInput!){ inviteTeamMember(input:$i){ link } }'
ACCEPT = 'mutation($i: ApiInvitationRefInput!){ acceptTeamInvitation(input:$i){ platform } }'
MEMBERS = 'query{ teamMembers { members { _id owner email } } }'


def activity(token, tab='TEAM', limit=30):
    return must(ACTIVITY, {'i': {'tab': tab, 'limit': limit}}, token, A)['overviewActivity']


role_id = None
member_id = None
student = None
try:
    for row in must(MEMBERS, None, owner, A)['teamMembers']['members']:
        if row.get('email') == MEMBER_EMAIL:
            q('mutation($m: ID!){ removeTeamMember(member:$m){ success } }', {'m': row['_id']}, owner, A)
    for row in must('query{ teamRoles { roles { _id title system } } }', None, owner, A)['teamRoles']['roles']:
        if not row['system'] and row['title'].startswith('e2e نشاط'):
            q('mutation($r: ID!){ deleteTeamRole(role:$r){ success } }', {'r': row['_id']}, owner, A)
    student = must('query{ platformStudents(input:{limit:1}){ data { _id } } }', None, owner, A)['platformStudents']['data'][0]

    must(STATUS, {'i': {'student': student['_id'], 'status': 'SUSPENDED'}}, owner, A)
    must(STATUS, {'i': {'student': student['_id'], 'status': 'ACTIVE'}}, owner, A)
    role_id = must(SAVE_ROLE, {'i': {'title': f'e2e نشاط {RUN}', 'actions': ['PLATFORM_STUDENTS_READ', 'PLATFORM_ATTENDANCE_READ']}}, owner, A)['saveTeamRole']['role']['_id']
    must(SAVE_ROLE, {'i': {'role': role_id, 'title': f'e2e نشاط {RUN}', 'actions': ['PLATFORM_STUDENTS_READ', 'PLATFORM_ATTENDANCE_READ', 'PLATFORM_ATTENDANCE_EDIT']}}, owner, A)

    mine = activity(owner)
    entries = mine['entries']
    status_rows = [row for row in entries if row['type'] == 'setStudentStatus']
    c.check('إيقاف الطالب في السجلّ باسمه وحالته', any(row['account'] and row['changes'] == [{'field': 'studentStatus', 'before': None, 'after': 'suspended'}] for row in status_rows), status_rows[:2])
    c.check('سطر المالك متعلّم «المالك» وقسمه الطلاب', status_rows and status_rows[0]['actor']['owner'] and status_rows[0]['area'] == 'students', status_rows[:1])
    role_rows = [row for row in entries if row['type'] == 'saveTeamRole' and row['subject'] == f'e2e نشاط {RUN}']
    added = [change for row in role_rows for change in row['changes'] if change['field'] == 'permission' and change['after'] == 'PLATFORM_ATTENDANCE_EDIT']
    c.check('تعديل الدور بالصلاحية اللي اتضافت (قسم الفريق)', added and all(row['area'] == 'team' for row in role_rows), role_rows[:2])
    c.check('الإنشاء والتعديل سطرين منفصلين (فيهم تفاصيل — مابيتجمّعوش)', len(role_rows) == 2, len(role_rows))
    c.check('المالك يشوف «حركة الطلاب»', mine['students'] is True)
    c.check('حركة الطلاب بترجع من غير خطأ', isinstance(activity(owner, 'STUDENTS')['entries'], list))
    c.check('مفيش عملية فاشلة ولا مفتوحة للكل (مثلًا «اتقرا»)', all(row['type'] not in ('markNotificationsRead', 'saveNotificationPreferences') for row in entries))

    member = email_staff(MEMBER_EMAIL, 'عضو سجلّ النشاط')
    link = must(INVITE, {'i': {'identifier': MEMBER_EMAIL, 'role': role_id}}, owner, A)['inviteTeamMember']['link']
    must(ACCEPT, {'i': {'token': link.rsplit('/invite/', 1)[1]}}, member)
    member_id = next(row['_id'] for row in must(MEMBERS, None, owner, A)['teamMembers']['members'] if row.get('email') == MEMBER_EMAIL)

    theirs = activity(member)
    types = {row['type'] for row in theirs['entries']}
    c.check('العضو يشوف عمليات الطلاب (عنده قراءتهم)', 'setStudentStatus' in types, sorted(types)[:10])
    c.check('العضو مابيشوفش تعديل الأدوار (الفريق للمالك بس)', 'saveTeamRole' not in types and 'inviteTeamMember' not in types, sorted(types))
    c.check('العضو مابيشوفش أقسامًا مالوش فيها صلاحية (الإعدادات)', not any(row['area'] == 'settings' for row in theirs['entries']), [row['type'] for row in theirs['entries'] if row['area'] == 'settings'])
    c.check('العضو بصلاحية الطلاب يشوف «حركة الطلاب»', theirs['students'] is True)
finally:
    if member_id:
        q('mutation($m: ID!){ removeTeamMember(member:$m){ success } }', {'m': member_id}, owner, A)
    if role_id:
        q('mutation($r: ID!){ deleteTeamRole(role:$r){ success } }', {'r': role_id}, owner, A)
    if student:
        q(STATUS, {'i': {'student': student['_id'], 'status': 'ACTIVE'}}, owner, A)

c.done()

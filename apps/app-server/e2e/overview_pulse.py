import json
import os
import random
import sys

from lib import CONTEXT, STAFF_PASSWORD, Checks, must, q, staff_token

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.teachers-seed.json')
if not os.path.exists(STATE):
    sys.exit('شغّل teachers_seed.py setup الأول')
seed = json.load(open(STATE, encoding='utf-8'))

c = Checks()
owner = staff_token()
A = seed['platform']
PHONE = '0109' + ''.join(random.choice('0123456789') for _ in range(7))
PULSE = """query{ overviewPulse { pulse {
  students { active recent } sessions { total done live upcoming next }
  attendanceToday { rate present marked } attendanceWeek { rate previousRate present marked }
  drawer { amountMinor count } unpaid { amountMinor count } collected { amountMinor rate } toGrade } } }"""
DESK = 'query{ todayDesk { sessions { _id title } tasks { attendanceMissing toGrade resultsReady guardianRequests } } }'
SESSIONS = 'query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id course { _id } } } }'
ROLE_TITLE = 'e2e رئيسية المدرّس'

role_id = None
member_id = None
try:
    for row in must('query{ teamRoles { roles { _id title system } } }', None, owner, A)['teamRoles']['roles']:
        if not row['system'] and row['title'] == ROLE_TITLE:
            for member in must('query{ teamMembers { members { _id roleId } } }', None, owner, A)['teamMembers']['members']:
                if member['roleId'] == row['_id']:
                    q('mutation($m: ID!){ removeTeamMember(member:$m){ success } }', {'m': member['_id']}, owner, A)
            q('mutation($r: ID!){ deleteTeamRole(role:$r){ success } }', {'r': row['_id']}, owner, A)

    pulse = must(PULSE, None, owner, A)['overviewPulse']['pulse']
    c.check('المالك: الطلاب والحصص والحضور', pulse['students'] and pulse['sessions'] and pulse['attendanceWeek'] and pulse['attendanceToday'], pulse)
    c.check('المالك: الدرج والمستحقّ والمحصّل (فلوس)', pulse['drawer'] is not None and pulse['unpaid'] is not None and pulse['collected'] is not None, pulse)
    c.check('حصص اليوم مجموعها متّسق', pulse['sessions']['done'] + pulse['sessions']['live'] + pulse['sessions']['upcoming'] == pulse['sessions']['total'], pulse['sessions'])
    week = pulse['attendanceWeek']
    c.check('نسبة الحضور = الحاضر ÷ المسجّل', (week['rate'] is None and not week['marked']) or abs(week['rate'] - week['present'] / week['marked']) < 1e-9, week)

    role_id = must('mutation($i: ApiSaveTeamRoleInput!){ saveTeamRole(input:$i){ role { _id } } }', {'i': {'title': ROLE_TITLE, 'actions': [
        'PLATFORM_COURSES_READ', 'PLATFORM_STUDENTS_READ', 'PLATFORM_EXAMS_READ', 'PLATFORM_EXAMS_GRADE', 'PLATFORM_SCHEDULE_READ',
        'PLATFORM_ATTENDANCE_READ', 'PLATFORM_ATTENDANCE_EDIT', 'PLATFORM_TUITION_COLLECT', 'PLATFORM_GUARDIAN_LINKS']}}, owner, A)['saveTeamRole']['role']['_id']
    physics = seed['courses']['phy3']['_id']
    code = must('mutation($i: ApiAddTeacherInput!){ addTeacher(input:$i){ code } }', {'i': {'name': 'أ. رئيسية', 'identifier': PHONE, 'role': role_id,
        'instructor': seed['instructors']['phy3'], 'courses': [physics]}}, owner, A)['addTeacher']['code']
    teacher = must('mutation($i: ApiActivateStaffCodeInput!){ activateStaffCode(input:$i){ tokens { accessToken } } }', {'i': {
        'code': code, 'identifier': PHONE, 'fullname': 'أ. رئيسية', 'password': STAFF_PASSWORD, 'gender': 'FEMALE',
        'dateOfBirth': '1990-05-01', 'context': CONTEXT}})['activateStaffCode']['tokens']['accessToken']
    member_id = next(row['_id'] for row in must('query{ teamMembers { members { _id roleId } } }', None, owner, A)['teamMembers']['members'] if row['roleId'] == role_id)

    mine, err = q(PULSE, None, teacher, A)
    c.check('كروت المدرّس بتفتح (مش STAFF_SCOPE)', not err, err)
    mine = (mine or {}).get('overviewPulse', {}).get('pulse', {})
    c.check('المدرّس: طلابه وحصصه وحضوره وتصحيحه', mine.get('students') and mine.get('sessions') is not None and mine.get('attendanceWeek') and mine.get('toGrade') is not None, mine)
    c.check('المدرّس: من غير أي فلوس حتى بصلاحية التحصيل في دوره', mine.get('drawer') is None and mine.get('unpaid') is None and mine.get('collected') is None, mine)
    c.check('طلاب المدرّس أقلّ من طلاب المنصّة أو مساويين', mine.get('students') and mine['students']['active'] <= pulse['students']['active'], (mine.get('students'), pulse['students']))

    desk, err = q(DESK, None, teacher, A)
    c.check('«حصص اليوم ومهامّي» بتفتح للمدرّس', not err, err)
    owner_desk = must(DESK, None, owner, A)['todayDesk']
    if desk:
        mine_ids = {row['_id'] for row in desk['todayDesk']['sessions'] or []}
        all_ids = {row['_id'] for row in owner_desk['sessions'] or []}
        c.check('حصص المدرّس جزء من حصص المنصّة', mine_ids <= all_ids, (len(mine_ids), len(all_ids)))
        c.check('حصص المدرّس أقلّ من حصص المنصّة (مقيّدة بكورسه)', not all_ids or len(mine_ids) < len(all_ids), (len(mine_ids), len(all_ids)))
        c.check('عدد الكارت = حصص «اليوم» غير الملغاة', mine['sessions']['total'] <= len(mine_ids), (mine['sessions'], len(mine_ids)))
        c.check('من غير طلبات الربط (إدارة)', desk['todayDesk']['tasks']['guardianRequests'] is None, desk['todayDesk']['tasks'])

    activity, err = q('query{ overviewActivity(input:{ tab: TEAM }){ students entries { _id } } }', None, teacher, A)
    c.check('«سجلّ النشاط» بيفتح للمدرّس ومن غير «حركة الطلاب»', not err and activity['overviewActivity']['students'] is False, err or activity)
finally:
    if member_id:
        q('mutation($m: ID!){ removeTeamMember(member:$m){ success } }', {'m': member_id}, owner, A)
    if role_id:
        q('mutation($r: ID!){ deleteTeamRole(role:$r){ success } }', {'r': role_id}, owner, A)

c.done()

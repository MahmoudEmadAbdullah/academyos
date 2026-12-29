import json
import os
import secrets
import sys

from lib import Checks, CONTEXT, must, otp_code, q, staff_token, student_token

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.teachers-seed.json')
if not os.path.exists(STATE):
    sys.exit('شغّل teachers_seed.py setup الأول')
seed = json.load(open(STATE, encoding='utf-8'))

c = Checks()
owner = staff_token()
A = seed['platform']
HOST = seed['host']
RUN = secrets.token_hex(3)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)
links = []

HOME = 'query($h: String!){ guardianHome(host:$h){ email pending children { link name } } }'
CHILD = """query($h: String!, $l: ID!){ guardianChild(host:$h, link:$l){ name today { title } attendance { present absent }
           courses { title total lessons { title coverage } } assessments { title state score } } }"""
LINKS = 'query($s: ApiGuardianLinkStatus, $st: ID){ guardianLinks(status:$s, student:$st){ pending links { _id student email status source claimed } } }'


def guardian(email):
    otp = must('mutation($i: ApiStartStudentAuthInput!){ startGuardianAuth(input:$i){ otpId } }', {'i': {'host': HOST, 'email': email}})['startGuardianAuth']['otpId']
    return must('mutation($i: ApiCompleteStudentAuthInput!){ completeGuardianAuth(input:$i){ tokens { accessToken } } }',
                {'i': {'host': HOST, 'otpId': otp, 'code': otp_code(otp), 'context': CONTEXT}})['completeGuardianAuth']['tokens']['accessToken']


def student_code(key):
    token = student_token(HOST, phone=None, email=seed['students'][key]['email'])
    return must('query($h: String!){ studentMe(host:$h){ student { studentCode } } }', {'h': HOST}, token)['studentMe']['student']['studentCode'], token


try:
    students_before = am('query{ platformStudents(input:{ limit: 1 }){ pagination { totalItems } } }')['platformStudents']['pagination']['totalItems']

    mom = f'e2e-guardian-mom-{RUN}@example.com'
    am('mutation($i: ApiAddGuardianLinkInput!){ addGuardianLink(input:$i){ success } }', {'i': {'student': seed['students']['s1']['account'], 'email': mom, 'name': 'وليّ أمر الاختبار'}})
    g1 = guardian(mom)
    home = must(HOME, {'h': HOST}, g1)['guardianHome']
    c.check('الإدارة ضافت بالبريد ← الابن ظاهر أول ما وليّ الأمر يدخل', [child['name'] for child in home['children']] == ['e2e-center-s1'] and home['email'] == mom, home)
    after = am('query{ platformStudents(input:{ limit: 1 }){ pagination { totalItems } } }')['platformStudents']['pagination']['totalItems']
    c.check('دخول وليّ الأمر مابيسجّلوش طالبًا', after == students_before, (students_before, after))
    s1_link = home['children'][0]['link']
    child = must(CHILD, {'h': HOST, 'l': s1_link}, g1)['guardianChild']
    c.check('صفحة الابن: الاسم والكورسات بدروسها', child['name'] == 'e2e-center-s1' and child['courses'] and all('lessons' in course for course in child['courses']), child['courses'][:1])
    unreleased = [row for row in child['assessments'] if row['state'] == 'submitted']
    c.check('اللي ماتعلنش مالوش درجة', all(row['score'] is None for row in unreleased), unreleased)

    c.rejects('جلسة وليّ الأمر مابتفتحش حساب الطالب', q('query($h: String!){ studentMe(host:$h){ student { _id } } }', {'h': HOST}, g1))
    c.rejects('ولا بتسجّل حضور باسم الابن', q('mutation($h: String!, $c: String!){ checkInAttendance(host:$h, code:$c){ success } }', {'h': HOST, 'c': 'x'}, g1))
    code1, s1 = student_code('s1')
    c.rejects('جلسة الطالب مابتفتحش صفحات وليّ الأمر', q(HOME, {'h': HOST}, s1))
    c.check('رقم الطالب بيتولّد مع «حسابي»', bool(code1) and len(code1) == 6, code1)

    dad = f'e2e-guardian-dad-{RUN}@example.com'
    g2 = guardian(dad)
    code2, _ = student_code('s2')
    REQ = 'mutation($i: ApiRequestGuardianLinkInput!){ requestGuardianLink(input:$i){ success message } }'
    wrong = must(REQ, {'i': {'host': HOST, 'studentCode': '000000', 'name': 'أب'}}, g2)['requestGuardianLink']
    right = must(REQ, {'i': {'host': HOST, 'studentCode': code2, 'name': 'أب'}}, g2)['requestGuardianLink']
    c.check('ردّ الطلب واحد سواء الرقم صحّ أو غلط', wrong == right, (wrong, right))
    home = must(HOME, {'h': HOST}, g2)['guardianHome']
    c.check('قبل الاعتماد: مفيش أسماء — عدد معلّق بس', home['children'] == [] and home['pending'] == 1, home)
    pending = [row for row in am(LINKS, {'s': 'PENDING'})['guardianLinks']['links'] if row['email'] == dad]
    c.check('الطلب ظاهر للإدارة معلّق', len(pending) == 1 and pending[0]['student'] == seed['students']['s2']['account'], pending)
    c.rejects('الرفض من غير سبب مرفوض', a('mutation($l: ID!){ decideGuardianLink(link:$l, approve:false){ success } }', {'l': pending[0]['_id']}))
    am('mutation($l: ID!){ decideGuardianLink(link:$l, approve:true){ success } }', {'l': pending[0]['_id']})
    c.rejects('البتّ مرّتين مرفوض', a('mutation($l: ID!){ decideGuardianLink(link:$l, approve:true){ success } }', {'l': pending[0]['_id']}))

    am('mutation($i: ApiAddGuardianLinkInput!){ addGuardianLink(input:$i){ success } }', {'i': {'student': seed['students']['s1']['account'], 'email': dad}})
    home = must(HOME, {'h': HOST}, g2)['guardianHome']
    names = sorted(child['name'] for child in home['children'])
    c.check('وليّ أمر بابنين', names == ['e2e-center-s1', 'e2e-center-s2'], home)
    rows = {row['student']: row for row in am(LINKS, {'s': 'APPROVED'})['guardianLinks']['links'] if row['email'] == dad}
    links.extend(row['_id'] for row in rows.values())
    s2_link = next(child['link'] for child in home['children'] if child['name'] == 'e2e-center-s2')
    c.rejects('السحب من غير سبب مرفوض', a('mutation($l: ID!){ revokeGuardianLink(link:$l, reason:" "){ success } }', {'l': rows[seed['students']['s2']['account']]['_id']}))
    am('mutation($l: ID!){ revokeGuardianLink(link:$l, reason:"طلب الطالب"){ success } }', {'l': rows[seed['students']['s2']['account']]['_id']})
    home = must(HOME, {'h': HOST}, g2)['guardianHome']
    c.check('بعد السحب: الابن اختفى من «أبنائي»', [child['name'] for child in home['children']] == ['e2e-center-s1'], home)
    c.rejects('وصفحته بالرابط القديم مقفولة', q(CHILD, {'h': HOST, 'l': s2_link}, g2))
    c.rejects('وليّ أمر تاني مايفتحش رابط مش بتاعه', q(CHILD, {'h': HOST, 'l': s2_link}, g1))

    mine = am(LINKS, {'s': None, 'st': seed['students']['s1']['account']})['guardianLinks']['links']
    links.extend(row['_id'] for row in mine if row['email'] == mom)
    c.check('روابط الطالب: الإدارة شايفاها بحالتها ومين دخل', any(row['email'] == mom and row['claimed'] and row['source'] == 'MANAGEMENT' for row in mine), mine)
finally:
    for link in set(links):
        a('mutation($l: ID!){ revokeGuardianLink(link:$l, reason:"تنظيف الاختبار"){ success } }', {'l': link})

sys.exit(c.done())

import datetime
import secrets
import sys
from zoneinfo import ZoneInfo

from lib import Checks, must, q, staff_token

c = Checks()
owner = staff_token()
RUN = secrets.token_hex(3)
A = f'e2e-sheet-{RUN}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Sheet', 'subdomain': A}}, owner)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)

SAVE = 'mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }'
LIST = 'query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }'
ADD = 'mutation($i: ApiAddStudentInput!){ addStudent(input:$i){ student } }'
SET = 'mutation($s: ID!, $st: [ID!]!, $v: ApiAttendanceStatus!, $r: String){ setAttendance(session:$s, students:$st, status:$v, reason:$r){ count } }'
SHEET = '''query($i: ApiAttendanceSheetInput!){ attendanceSheet(input:$i){ truncated
  sessions { _id course courseTitle instructorName closed } students { id name present late absent excused unmarked rate cells { session state } } } }'''

CAIRO = ZoneInfo('Africa/Cairo')
now = datetime.datetime.now(datetime.timezone.utc)
today = now.astimezone(CAIRO).date().isoformat()
first = today[:8] + '01'


def err_text(result):
    return str(result[1] or '')


def session(title, starts, course):
    am(SAVE, {'i': {'title': title, 'course': course, 'startsAt': starts.isoformat(), 'durationMin': 60, 'mode': 'IN_PERSON', 'place': 'قاعة ١', 'remind': False}})
    rows = am(LIST, {'f': (starts - datetime.timedelta(minutes=1)).isoformat(), 't': (starts + datetime.timedelta(minutes=1)).isoformat()})['classSessions']['sessions']
    return next(row['_id'] for row in rows if row['title'] == title)


def sheet(**over):
    return am(SHEET, {'i': {'from': first, 'to': today, **over}})['attendanceSheet']


try:
    create = 'mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id } } }'
    phy = am(create, {'i': {'title': f'فيزياء {RUN}'}})['createCourse']['course']['_id']
    math = am(create, {'i': {'title': f'رياضيات {RUN}'}})['createCourse']['course']['_id']
    for course in (phy, math):
        am('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }', {'i': {'course': course, 'access': 'PAID'}})
    s1 = am(ADD, {'i': {'name': 'أحمد الاختبار', 'email': f'e2e-sheet-1-{RUN}@example.com', 'course': phy}})['addStudent']['student']
    s2 = am(ADD, {'i': {'name': 'بسمة الاختبار', 'email': f'e2e-sheet-2-{RUN}@example.com', 'course': phy}})['addStudent']['student']
    s3 = am(ADD, {'i': {'name': 'جمال الاختبار', 'email': f'e2e-sheet-3-{RUN}@example.com', 'course': math}})['addStudent']['student']
    c.check('الطلاب اتضافوا', all([s1, s2, s3]))

    live = session('فيزياء الآن', now - datetime.timedelta(minutes=5), phy)

    c.check('✓ من غير سبب لطالب مالوش علامة', am(SET, {'s': live, 'st': [s1], 'v': 'PRESENT', 'r': None})['setAttendance']['count'] == 1)
    c.check('✗ من غير سبب لطالب مالوش علامة', am(SET, {'s': live, 'st': [s2], 'v': 'ABSENT', 'r': None})['setAttendance']['count'] == 1)
    same = a(SET, {'s': live, 'st': [s1], 'v': 'PRESENT', 'r': None})
    c.check('نفس الحالة تاني من غير سبب مش تعديل', same[1] is None, err_text(same)[:80])
    change = a(SET, {'s': live, 'st': [s2], 'v': 'EXCUSED', 'r': None})
    c.check('تغيير حالة مكتوبة من غير سبب مرفوض', 'سبب' in err_text(change), err_text(change)[:80])
    c.check('وبسبب مقبول', am(SET, {'s': live, 'st': [s2], 'v': 'EXCUSED', 'r': 'شهادة مرضية'})['setAttendance']['count'] == 1)
    outsider = a(SET, {'s': live, 'st': [s3], 'v': 'PRESENT', 'r': None})
    c.check('طالب مش من كشف الحصّة مرفوض', outsider[1] is not None, err_text(outsider)[:80])

    data = sheet()
    col = next((row for row in data['sessions'] if row['_id'] == live), None)
    c.check('الحصّة في الكشف بكورسها', col and col['course'] == phy and col['courseTitle'], col)
    c.check('مدرّس الكورس ظاهر مع الحصّة اليدوية', bool(col and col['instructorName']), col)
    by = {row['id']: row for row in data['students']}
    cell = lambda sid: next((x['state'] for x in by.get(sid, {}).get('cells', []) if x['session'] == live), None)
    c.check('الحالات في الخلايا', cell(s1) == 'present' and cell(s2) == 'excused', (cell(s1), cell(s2)))
    c.check('طالب كورس تاني مالوش خانة في الحصّة', s3 not in by or cell(s3) is None)
    c.check('النسبة: الحاضر ١٠٠٪ والعذر برّه المقام (null)', by[s1]['rate'] == 1 and by[s2]['rate'] is None and by[s2]['excused'] == 1, (by[s1], by[s2]))

    only = sheet(student=s1)['students']
    c.check('فلتر الطالب = هو بس (تقرير وليّ الأمر)', [row['id'] for row in only] == [s1], [row['id'] for row in only])
    c.check('فلتر الكورس', {row['_id'] for row in sheet(course=phy)['sessions']} == {live})
    c.check('كورس من غير حصص = فاضي', sheet(course=math)['sessions'] == [])

    long_range = a(SHEET, {'i': {'from': '2026-01-01', 'to': '2026-12-31'}})
    c.check('فترة أطول من ستّة أشهر مرفوضة', 'ستّة أشهر' in err_text(long_range), err_text(long_range)[:80])
    bad = a(SHEET, {'i': {'from': '2026-11', 'to': today}})
    c.check('تاريخ بشكل غلط مرفوض', bad[1] is not None)
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=owner, platform=A)[1] is None)

sys.exit(c.done())

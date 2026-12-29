import json
import secrets
import time
import urllib.request

from lib import (API, STUDENT2_EMAIL, Checks, e2e_platform, host_of, must, q, staff_token,
                 student_id, student_token)

PERF = """query($p: AnalyticsPeriod){ coursesPerformance(period:$p){ data { period courses {
            course { _id title slug status access }
            lessons viewers viewersNotEnrolled students started completed inProgress notStarted } } } }"""
LEARNERS = """query($i: ApiCourseLearnersProgressInput!){ courseLearnersProgress(input:$i){
                data { course { _id slug }
                       lessons { _id title kind started completed averagePercent }
                       learners { platformAccount name completedLessons lastActivityAt
                                  cells { lesson percent completed } } }
                pagination { page limit totalItems hasNext } } }"""
TRACK = 'mutation($i: ApiTrackEventsInput!){ trackEvents(input:$i){ success } }'
DONE = 'mutation($i: ApiCompleteLessonInput!){ completeLesson(input:$i){ completion { finished } } }'

c = Checks()
token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)
B = 'e2e-courses-b'
created = {'courses': [], 'grants': []}

new_id = lambda: secrets.token_urlsafe(16)
RUN = secrets.token_hex(4)


def view(slug, visitor, student=None):
    headers = {'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 (X11) e2e',
               'x-forwarded-for': f'10.{secrets.randbelow(200) + 20}.7.7'}
    if student:
        headers['authorization'] = f'Bearer {student}'
    event = {'id': new_id(), 'type': 'course_viewed', 'path': f'/courses/{slug}', 'entity': {'kind': 'course', 'id': slug}}
    body = {'query': TRACK, 'variables': {'i': {'host': HOST, 'visitor': visitor, 'session': new_id(), 'events': [event]}}}
    urllib.request.urlopen(urllib.request.Request(API, json.dumps(body).encode(), headers)).read()


def make_course(title, access, lessons):
    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': title}}, token, A)['createCourse']['course']
    created['courses'].append(course['_id'])
    ids = []
    for name in lessons:
        out = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id title } } }',
                   {'i': {'course': course['_id'], 'title': name, 'kind': 'TEXT'}}, token, A)['createLesson']
        lesson = next(l['_id'] for l in out['lessons'] if l['title'] == name)
        must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
             {'i': {'lesson': lesson, 'body': 'محتوى ' + name}}, token, A)
        ids.append(lesson)
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course['_id'], 'access': access}}, token, A)
    must('mutation($c: ID!, $p: Boolean!){ publishCourse(course:$c, publish:$p){ success } }',
         {'c': course['_id'], 'p': True}, token, A)
    return course, ids


def row_of(course_id, period='LAST_7_DAYS'):
    rows = must(PERF, {'p': period}, token, A)['coursesPerformance']['data']['courses']
    return next((row for row in rows if row['course']['_id'] == course_id), None)


def wait_for(course_id, viewers):
    deadline = time.time() + 25
    row = row_of(course_id)
    while row['viewers'] < viewers and time.time() < deadline:
        time.sleep(1)
        row = row_of(course_id)
    return row


try:
    free, (first, second, third) = make_course(f'perf free {RUN}', 'FREE', ['الأول', 'التاني', 'التالت'])
    paid, (locked,) = make_course(f'perf paid {RUN}', 'PAID', ['مقفول'])

    s1 = student_token(HOST)
    s2 = student_token(HOST, email=STUDENT2_EMAIL)
    id1, id2 = student_id(HOST, s1), student_id(HOST, s2)

    row = row_of(free['_id'])
    c.check('الكورس الجديد ظاهر بأصفار',
            row and (row['lessons'], row['started'], row['completed'], row['viewers']) == (3, 0, 0, 0), row)

    for lesson in (first, second, third):
        must(DONE, {'i': {'host': HOST, 'course': free['slug'], 'lesson': lesson}}, s1)
    must(DONE, {'i': {'host': HOST, 'course': free['slug'], 'lesson': first}}, s2)

    row = row_of(free['_id'])
    c.check('بدأوا: اتنين', row['started'] == 2, row)
    c.check('خلّصوا الكورس كله: واحد', row['completed'] == 1, row)
    c.check('بدأوا وماكمّلوش: واحد', row['inProgress'] == 1, row)
    c.check('المجاني: الطلاب هم اللي بدأوا', row['students'] == 2 and row['notStarted'] == 0, row)

    ghost = new_id()
    view(free['slug'], ghost)
    view(free['slug'], ghost)
    view(free['slug'], new_id())
    view(free['slug'], new_id(), s1)

    row = wait_for(free['_id'], 3)
    c.check('تلات زوّار مش أربع فتحات', row['viewers'] == 3, row)
    c.check('اتنين منهم مادخلوش', row['viewersNotEnrolled'] == 2, row)

    row = row_of(paid['_id'])
    c.check('مدفوع من غير تصاريح: مفيش طلاب', row['students'] == 0, row)

    granted = must('mutation($i: ApiGrantAccessInput!){ grantAccess(input:$i){ entitlement { _id } } }',
                   {'i': {'student': id2, 'scope': 'COURSE', 'course': paid['_id']}}, token, A)
    created['grants'].append(granted['grantAccess']['entitlement']['_id'])

    view(paid['slug'], new_id(), s2)
    view(paid['slug'], new_id(), s1)
    row = wait_for(paid['_id'], 2)
    c.check('صاحب التصريح طالب', row['students'] == 1, row)
    c.check('ولسه مابدأش', row['started'] == 0 and row['notStarted'] == 1, row)
    c.check('شاف ومعاه وصول مايتعدّش «ماحجزش»', row['viewers'] == 2 and row['viewersNotEnrolled'] == 1, row)

    out = must(LEARNERS, {'i': {'course': free['_id']}}, token, A)['courseLearnersProgress']
    lessons, learners = out['data']['lessons'], out['data']['learners']
    c.check('الدروس بترتيبها', [l['_id'] for l in lessons] == [first, second, third], lessons)
    c.check('الأول: اتنين فتحوه واتنين خلّصوه', (lessons[0]['started'], lessons[0]['completed']) == (2, 2), lessons[0])
    c.check('التالت: واحد بس', (lessons[2]['started'], lessons[2]['completed']) == (1, 1), lessons[2])
    c.check('متوسّط الدرس المقفول ١٠٠', lessons[0]['averagePercent'] == 100, lessons[0])
    c.check('طالبين في الجدول', out['pagination']['totalItems'] == 2 and len(learners) == 2, out['pagination'])

    by = {learner['platformAccount']: learner for learner in learners}
    c.check('اللي خلّص: تلات خانات مقفولة',
            id1 in by and by[id1]['completedLessons'] == 3 and all(cell['percent'] == 100 for cell in by[id1]['cells']), by.get(id1))
    c.check('اللي وقف: خانة واحدة والباقي مش موجود',
            id2 in by and [cell['lesson'] for cell in by[id2]['cells']] == [first], by.get(id2))
    c.check('آخر نشاط موجود', all(learner['lastActivityAt'] for learner in learners), learners)

    one = must(LEARNERS, {'i': {'course': free['_id'], 'limit': 1}}, token, A)['courseLearnersProgress']
    c.check('الصفحات: واحد وفيه تاني', len(one['data']['learners']) == 1 and one['pagination']['hasNext'], one['pagination'])
    c.check('الأنشط أولًا', one['data']['learners'][0]['platformAccount'] == id2, one['data']['learners'])
    c.check('وأرقام الدروس على كل الطلاب مش الصفحة', one['data']['lessons'][0]['started'] == 2, one['data']['lessons'][0])

    other = must(PERF, {'p': 'LAST_7_DAYS'}, token, B)['coursesPerformance']['data']['courses']
    c.check('منصّة تانية ماتشوفش الكورس', all(row['course']['_id'] != free['_id'] for row in other), other)
    c.rejects('ولا جدول طلابه', q(LEARNERS, {'i': {'course': free['_id']}}, token, B))
    c.rejects('الطالب مايقراش الأداء', q(PERF, {'p': 'LAST_7_DAYS'}, s1, A))
    c.rejects('ولا الجدول', q(LEARNERS, {'i': {'course': free['_id']}}, s1, A))
    c.rejects('من غير جلسة', q(PERF, {'p': 'LAST_7_DAYS'}, None, A))
    c.rejects('كورس مش موجود', q(LEARNERS, {'i': {'course': '0' * 24}}, token, A))
    c.rejects('حدّ الصفحة', q(LEARNERS, {'i': {'course': free['_id'], 'limit': 500}}, token, A))
finally:
    for grant in created['grants']:
        q('mutation($e: ID!){ revokeAccess(entitlement:$e){ success } }', {'e': grant}, token, A)
    for course in created['courses']:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course}, token, A)

raise SystemExit(c.done())

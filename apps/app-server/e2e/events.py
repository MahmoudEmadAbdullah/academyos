import time

from lib import Checks, e2e_platform, host_of, must, q, staff_token, student_token

ANALYTICS = """query($p: AnalyticsPeriod!){ platformAnalytics(period:$p){ data {
                 period from to
                 totals { counts { type count } revenueMinor }
                 previous { counts { type count } }
                 days { day counts { type count } } } } }"""
COMPLETE = """mutation($i: ApiCompleteLessonInput!){ completeLesson(input:$i){ progress { completedAt } } }"""

WATCHED = ['course_created', 'lesson_created', 'course_published', 'lesson_started',
           'lesson_completed', 'course_completed']


def counts(token, platform, period='LAST_7_DAYS'):
    data = must(ANALYTICS, {'p': period}, token, platform)['platformAnalytics']['data']
    return {row['type']: row['count'] for row in data['totals']['counts']}


def delta(now, before):
    return {key: now.get(key, 0) - before.get(key, 0) for key in WATCHED}


def settle(token, platform, before, expected, timeout=20):
    deadline = time.time() + timeout
    seen = {}
    while time.time() < deadline:
        seen = delta(counts(token, platform), before)
        if all(seen[key] >= value for key, value in expected.items()):
            break
        time.sleep(0.5)
    return seen


c = Checks()
token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)

B = 'e2e-courses-b'
if not any(p['subdomain'] == B for p in must('query{ myPlatforms { data { subdomain } } }', token=token)['myPlatforms']['data']):
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }',
         {'i': {'name': 'E2E Courses B', 'subdomain': B}}, token)

course_id = None

try:
    before = counts(token, A)
    before_b = counts(token, B)

    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': 'كورس أحداث e2e'}}, token, A)['createCourse']['course']
    course_id, SLUG = course['_id'], course['slug']

    lesson = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                  {'i': {'course': course_id, 'title': 'درس نصّي', 'kind': 'TEXT'}},
                  token, A)['createLesson']['lessons'][-1]['_id']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': lesson, 'body': 'محتوى الدرس'}}, token, A)
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course_id, 'access': 'FREE'}}, token, A)

    PUBLISH = 'mutation($c: ID!, $p: Boolean!){ publishCourse(course:$c, publish:$p){ success } }'
    must(PUBLISH, {'c': course_id, 'p': True}, token, A)

    seen = settle(token, A, before, {'course_created': 1, 'lesson_created': 1, 'course_published': 1})
    c.check('إنشاء كورس اتعدّ مرّة', seen['course_created'] == 1, seen)
    c.check('إنشاء درس اتعدّ مرّة', seen['lesson_created'] == 1, seen)
    c.check('النشر اتعدّ مرّة', seen['course_published'] == 1, seen)

    must(PUBLISH, {'c': course_id, 'p': False}, token, A)
    must(PUBLISH, {'c': course_id, 'p': True}, token, A)

    student = student_token(HOST)
    data, err = q(COMPLETE, {'i': {'host': HOST, 'course': SLUG, 'lesson': lesson}}, student)
    c.check('الطالب قفل الدرس', not err and data['completeLesson']['progress']['completedAt'], err)

    seen = settle(token, A, before, {'lesson_started': 1, 'lesson_completed': 1, 'course_completed': 1})
    c.check('بداية الدرس اتسجّلت', seen['lesson_started'] == 1, seen)
    c.check('إكمال الدرس اتسجّل', seen['lesson_completed'] == 1, seen)
    c.check('إتمام الكورس اتسجّل', seen['course_completed'] == 1, seen)

    must(COMPLETE, {'i': {'host': HOST, 'course': SLUG, 'lesson': lesson}}, student)
    must(COMPLETE, {'i': {'host': HOST, 'course': SLUG, 'lesson': lesson}}, student)
    time.sleep(3)
    seen = delta(counts(token, A), before)
    c.check('«خلّصت» مكرّرة ماتعدّتش', seen['lesson_completed'] == 1 and seen['course_completed'] == 1, seen)
    c.check('إعادة النشر ماتعدّتش', seen['course_published'] == 1, seen)

    seen_b = delta(counts(token, B), before_b)
    c.check('منصّة تانية ماشافتش حاجة', not any(seen_b.values()), seen_b)
    c.rejects('الطالب مايقراش التحليلات', q(ANALYTICS, {'p': 'LAST_7_DAYS'}, student, A))
    c.rejects('من غير توكن مرفوض', q(ANALYTICS, {'p': 'LAST_7_DAYS'}, None, A))
    c.rejects('من غير منصّة مرفوض', q(ANALYTICS, {'p': 'LAST_7_DAYS'}, token))

    week = must(ANALYTICS, {'p': 'LAST_7_DAYS'}, token, A)['platformAnalytics']['data']
    days = [row['day'] for row in week['days']]
    c.check('٧ أيام بالظبط حتى الفاضي منها', len(days) == 7, days)
    c.check('الأقدم أولًا', days == sorted(days), days)
    c.check('الحدود مطابقة للأيام', week['from'] == days[0] and week['to'] == days[-1], week['from'])
    today = {row['type']: row['count'] for row in week['days'][-1]['counts']}
    c.check('أحداث النهارده على يوم النهارده', today.get('course_created', 0) >= 1, today)

    month = must(ANALYTICS, {'p': 'LAST_30_DAYS'}, token, A)['platformAnalytics']['data']
    c.check('٣٠ يومًا', len(month['days']) == 30, len(month['days']))
    for period in ('MONTH_TO_DATE', 'YEAR_TO_DATE', 'LAST_90_DAYS'):
        data, err = q(ANALYTICS, {'p': period}, token, A)
        c.check(f'{period} بيرجع', not err and data['platformAnalytics']['data']['days'], err)

finally:
    if course_id:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)

raise SystemExit(c.done())

import sys

from lib import Checks, e2e_platform, host_of, must, q, staff_token, student_token

c = Checks()
token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)

B = 'e2e-courses-b'
if not any(p['subdomain'] == B for p in must('query{ myPlatforms { data { subdomain } } }', token=token)['myPlatforms']['data']):
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }',
         {'i': {'name': 'E2E Courses B', 'subdomain': B}}, token)

OUTLINE = """course { _id slug status access stats { lessons readyLessons } }
             sections { _id parent title position }
             lessons { _id section title kind position ready }"""

created = []


def a(query, variables=None, platform=A):
    return q(query, variables, token, platform)


def create_course(title, platform=A, slug=None):
    data = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                {'i': {'title': title, **({'slug': slug} if slug else {})}}, token, platform)
    course = data['createCourse']['course']
    created.append((platform, course['_id']))
    return course


def tree(op, variables, platform=A):
    data, err = a(f'mutation($i: {op[1]}!){{ {op[0]}(input:$i){{ {OUTLINE} }} }}', {'i': variables}, platform)
    return (data or {}).get(op[0]), err


def outline(course_id, platform=A):
    return must(f'query($c: ID!){{ platformCourse(course:$c){{ {OUTLINE} }} }}', {'c': course_id}, token, platform)['platformCourse']


SECTION = ('createCourseSection', 'ApiCreateCourseSectionInput')
LESSON = ('createLesson', 'ApiCreateLessonInput')
MOVE = ('moveCourseItem', 'ApiMoveCourseItemInput')
REORDER = ('reorderCourseItems', 'ApiReorderCourseItemsInput')


def publish(course_id, value=True, platform=A):
    return a('mutation($c: ID!, $p: Boolean!){ publishCourse(course:$c, publish:$p){ course { status } } }',
             {'c': course_id, 'p': value}, platform)


def update_course(course_id, **fields):
    return a('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ course { slug access cover } } }',
             {'i': {'course': course_id, **fields}})


def update_lesson(lesson_id, platform=A, **fields):
    return a('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ lesson { ready body } } }',
             {'i': {'lesson': lesson_id, **fields}}, platform)


try:
    ar = create_course('أساسيات الكيمياء')
    c.check('عنوان عربي → slug عشوائي قصير', ar['slug'].startswith('course-'), ar['slug'])

    en = create_course('Physics 101')
    c.check('عنوان لاتيني → slug منه', en['slug'] == 'physics-101', en['slug'])

    dup = create_course('Physics 101')
    c.check('نفس العنوان → slug برقم', dup['slug'] == 'physics-101-2', dup['slug'])

    c.rejects('slug مكرّر صريح مرفوض', a(
        'mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ success } }',
        {'i': {'title': 'x', 'slug': 'physics-101'}}))
    c.rejects('slug بحروف ممنوعة مرفوض', update_course(ar['_id'], slug='Bad Slug!'))
    c.rejects('غلاف مش من المكتبة مرفوض', update_course(ar['_id'], cover='https://evil.example/x.png'))
    ok = update_course(ar['_id'], cover='asset://hero-1')
    c.check('غلاف asset:// مقبول', ok[1] is None, ok[1])

    course = ar['_id']
    c.rejects('النشر من غير قرار وصول مرفوض', publish(course))

    update_course(course, access='FREE')
    c.rejects('النشر من غير دروس مرفوض', publish(course))

    out, _ = tree(LESSON, {'course': course, 'title': 'مقدّمة', 'kind': 'TEXT'})
    intro = out['lessons'][0]['_id']
    c.check('الدرس الجديد مش جاهز', out['lessons'][0]['ready'] is False)
    c.rejects('النشر بدرس فاضي مرفوض', publish(course))

    data, _ = update_lesson(intro, body='أهلًا بيكم في الكورس')
    c.check('الدرس النصّي بنص = جاهز', data['updateLesson']['lesson']['ready'] is True)
    c.rejects('الدرس النصّي مالوش ملف', update_lesson(intro, media='507f1f77bcf86cd799439011'))

    data, err = publish(course)
    c.check('النشر بعد الشروط نجح', not err and data['publishCourse']['course']['status'] == 'PUBLISHED', err)
    c.rejects('مسح قرار الوصول على كورس منشور مرفوض', update_course(course, access=None))
    data, err = update_course(course, access='PAID')
    c.check('تحويله مدفوع وهو منشور مسموح', not err, err)
    update_course(course, access='FREE')

    out, _ = tree(SECTION, {'course': course, 'title': 'الوحدة الأولى'})
    unit = next(s['_id'] for s in out['sections'] if s['title'] == 'الوحدة الأولى')
    out, _ = tree(SECTION, {'course': course, 'title': 'الباب الأول', 'parent': unit})
    chapter = next(s['_id'] for s in out['sections'] if s['title'] == 'الباب الأول')
    c.rejects('قسم تحت قسم فرعي مرفوض (عمق ٣)', tree(SECTION, {'course': course, 'title': 'x', 'parent': chapter}))

    out, _ = tree(SECTION, {'course': course, 'title': 'الوحدة التانية'})
    unit2 = next(s['_id'] for s in out['sections'] if s['title'] == 'الوحدة التانية')
    c.rejects('قسم فيه فرعي مايدخلش جوّه قسم', tree(MOVE, {'item': {'type': 'SECTION', 'id': unit}, 'target': unit2}))
    c.rejects('القسم مايتنقلش جوّه نفسه', tree(MOVE, {'item': {'type': 'SECTION', 'id': unit}, 'target': unit}))
    c.rejects('القسم مايتنقلش جوّه ابنه', tree(MOVE, {'item': {'type': 'SECTION', 'id': unit}, 'target': chapter}))

    out, _ = tree(LESSON, {'course': course, 'title': 'درس ١', 'kind': 'TEXT', 'section': chapter})
    out, _ = tree(LESSON, {'course': course, 'title': 'درس ٢', 'kind': 'VIDEO', 'section': chapter})
    in_chapter = [l for l in out['lessons'] if l['section'] == chapter]
    c.check('الدروس في الباب بالترتيب', [l['title'] for l in in_chapter] == ['درس ١', 'درس ٢'])
    update_lesson(in_chapter[0]['_id'], body='محتوى درس ١')

    root = [('LESSON', intro), ('SECTION', unit), ('SECTION', unit2)]
    c.rejects('ترتيب ناقص مرفوض', tree(REORDER, {'course': course, 'items': [{'type': t, 'id': i} for t, i in root[:2]]}))
    c.rejects('ترتيب بعنصر مكرّر مرفوض', tree(REORDER, {'course': course, 'items': [{'type': t, 'id': i} for t, i in root[:2] + root[:1]]}))
    out, err = tree(REORDER, {'course': course, 'items': [{'type': t, 'id': i} for t, i in reversed(root)]})
    order = sorted(
        [(s['position'], s['_id']) for s in out['sections'] if s['parent'] is None]
        + [(l['position'], l['_id']) for l in out['lessons'] if l['section'] is None]
    )
    c.check('الترتيب المعكوس اتطبّق على النوعين', [i for _, i in order] == [i for _, i in reversed(root)], err)

    data, err = a(f'mutation($s: ID!){{ deleteCourseSection(section:$s){{ {OUTLINE} }} }}', {'s': chapter})
    out = data['deleteCourseSection']
    moved = [l for l in out['lessons'] if l['title'] in ('درس ١', 'درس ٢')]
    c.check('دروس القسم المحذوف طلعت لأبوه', len(moved) == 2 and all(l['section'] == unit for l in moved), err)

    c.rejects('كورس منصّة مايتقريش من منصّة تانية',
              q('query($c: ID!){ platformCourse(course:$c){ success } }', {'c': course}, token, B))
    c.rejects('ولا يتعدّل منها', update_lesson(intro, platform=B, title='hacked'))
    c.rejects('ولا يتضاف فيه منها', tree(LESSON, {'course': course, 'title': 'x', 'kind': 'TEXT'}, platform=B))
    other = create_course('Other platform course', platform=B)
    out, _ = tree(SECTION, {'course': other['_id'], 'title': 'قسم منصّة B'}, platform=B)
    foreign = out['sections'][0]['_id']
    c.rejects('ولا قسم منصّة تانية يبقى هدف نقل',
              tree(MOVE, {'item': {'type': 'LESSON', 'id': intro}, 'target': foreign}))
    c.rejects('ولا قسم كورس تاني في نفس المنصّة',
              tree(MOVE, {'item': {'type': 'LESSON', 'id': intro},
                          'target': tree(SECTION, {'course': en['_id'], 'title': 's'})[0]['sections'][0]['_id']}))

    store = must('query($h: String!){ storeCourses(host:$h){ courses { slug cover stats { lessons } } } }', {'h': HOST})
    slugs = {x['slug']: x for x in store['storeCourses']['courses']}
    c.check('المنشور في المتجر', ar['slug'] in slugs)
    c.check('المسوّدة مش في المتجر', en['slug'] not in slugs)
    c.check('العدّ للجاهز بس (٢ من ٣)', slugs.get(ar['slug'], {}).get('stats', {}).get('lessons') == 2, slugs.get(ar['slug']))
    c.check('غلاف asset:// بيعدّي زي ما هو', slugs.get(ar['slug'], {}).get('cover') == 'asset://hero-1')

    page = must("""query($h: String!, $s: String!){ storeCourse(host:$h, slug:$s){
                     sections { _id title } lessons { _id title } } }""", {'h': HOST, 's': ar['slug']})['storeCourse']
    c.check('الدرس الفاضي مخفي', 'درس ٢' not in [l['title'] for l in page['lessons']])
    c.check('القسم الفاضي مخفي', 'الوحدة التانية' not in [s['title'] for s in page['sections']])
    c.rejects('slug مسوّدة = مش موجود', q('query($h: String!, $s: String!){ storeCourse(host:$h, slug:$s){ success } }',
                                             {'h': HOST, 's': en['slug']}))
    c.rejects('slug منصّة تانية = مش موجود', q('query($h: String!, $s: String!){ storeCourse(host:$h, slug:$s){ success } }',
                                                 {'h': host_of(B), 's': ar['slug']}))

    LESSON_Q = """query($h: String!, $c: String!, $l: ID!){ storeLesson(host:$h, course:$c, lesson:$l){
                    lesson { title body mediaPending } } }"""
    c.rejects('محتوى الدرس من غير جلسة مرفوض', q(LESSON_Q, {'h': HOST, 'c': ar['slug'], 'l': intro}))

    student = student_token(HOST)
    data, err = q(LESSON_Q, {'h': HOST, 'c': ar['slug'], 'l': intro}, student)
    c.check('الطالب بيقرا الدرس النصّي', not err and data['storeLesson']['lesson']['body'] == 'أهلًا بيكم في الكورس', err)

    empty = next(l['_id'] for l in outline(course)['lessons'] if l['title'] == 'درس ٢')
    c.rejects('الدرس الفاضي مايتفتحش', q(LESSON_Q, {'h': HOST, 'c': ar['slug'], 'l': empty}, student))
    c.rejects('درس بـslug كورس غلط مايتفتحش', q(LESSON_Q, {'h': HOST, 'c': en['slug'], 'l': intro}, student))
    c.rejects('توكن منصّة مايفتحش دروس منصّة تانية', q(LESSON_Q, {'h': host_of(B), 'c': ar['slug'], 'l': intro}, student))

    publish(course, False)
    c.rejects('بعد الإخفاء: الكورس مش موجود', q('query($h: String!, $s: String!){ storeCourse(host:$h, slug:$s){ success } }',
                                                  {'h': HOST, 's': ar['slug']}))
    c.rejects('بعد الإخفاء: الدرس مش موجود', q(LESSON_Q, {'h': HOST, 'c': ar['slug'], 'l': intro}, student))

finally:
    for platform, course_id in created:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, platform)

    left = must('query{ platformCourses { data { _id } } }', token=token, platform=A)['platformCourses']['data']
    c.check('التنضيف: مفيش كورسات فاضلة', not left, left)

    again = create_course('Physics 101')
    c.check('الـslug المحذوف اتحرّر', again['slug'] == 'physics-101', again['slug'])
    q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': again['_id']}, token, A)

sys.exit(c.done())

import sys
import time

from lib import Checks, must, q, staff_token

c = Checks()
token = staff_token()
STAMP = int(time.time()) % 10**6
A = f'e2e-drive-{STAMP}'
B = f'e2e-drive-b-{STAMP}'
for sub, name in ((A, 'E2E Drive'), (B, 'E2E Drive B')):
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': name, 'subdomain': sub}}, token)

SAVE = 'mutation($i: ApiSaveCourseCategoryInput!){ saveCourseCategory(input:$i){ category { _id } } }'
CREATE = 'mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id categories } } }'
COURSES = 'query($i: ApiFindCoursesInput){ platformCourses(input:$i){ data { _id title categories } } }'
UPDATE = 'mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }'
MOVE = 'mutation($c: [ID!]!, $ids: [ID!]!){ moveCoursesToCategory(courses:$c, categories:$ids){ success } }'
COUNT = 'query{ courseCategories { totalCourses uncategorized categories { _id courses } } }'


def folder(name, parent=None, platform=A):
    return must(SAVE, {'i': {'name': name, 'parent': parent}}, token, platform)['saveCourseCategory']['category']['_id']


def course(title, categories=None, platform=A):
    values = {'title': f'{title} {STAMP}'}
    if categories is not None:
        values['categories'] = categories
    return must(CREATE, {'i': values}, token, platform)['createCourse']['course']


def ids(**filters):
    rows = must(COURSES, {'i': {'limit': 100, **filters}}, token, A)['platformCourses']['data']
    return [row['_id'] for row in rows]


def total(platform=A):
    return must(COUNT, token=token, platform=platform)['courseCategories']['totalCourses']


try:
    stage = folder('المرحلة الثانوية')
    grade1 = folder('الأول الثانوي', stage)
    grade3 = folder('الثالث الثانوي', stage)
    foreign = folder('مجلّد منصّة تانية', platform=B)

    physics = course('فيزياء', [grade3])
    c.check('الكورس اتعمل جوّه الصف', physics['categories'] == [grade3], physics)
    wide = course('التفكير العلمي', [stage])

    before = total()
    c.rejects('تصنيف منصّة تانية مرفوض', q(CREATE, {'i': {'title': f'x {STAMP}', 'categories': [foreign]}}, token, A))
    c.rejects('معرّف غير صالح مرفوض', q(CREATE, {'i': {'title': f'y {STAMP}', 'categories': ['nope']}}, token, A))
    c.rejects('أكتر من ٣ مرفوض', q(CREATE, {'i': {'title': f'z {STAMP}', 'categories': [stage, grade1, grade3, stage + 'x']}}, token, A))
    c.check('والرفض قبل الإنشاء — مفيش كورس زيادة', total() == before, (before, total()))

    c.check('مجلّد المرحلة: المباشر بس', ids(category=stage, exactCategory=True) == [wide['_id']], ids(category=stage, exactCategory=True))
    c.check('المرحلة من غير exact بتجيب صفوفها (زي ما كان)', set(ids(category=stage)) == {wide['_id'], physics['_id']})
    c.check('الصف = هو والمربوط بالمرحلة كلها', set(ids(category=grade3)) == {physics['_id'], wide['_id']})
    c.check('الجذر فاضي (كل الكورسات في مجلّدات)', ids(uncategorized=True) == [])

    time.sleep(1.1)
    must(UPDATE, {'i': {'course': wide['_id'], 'description': 'تعديل'}}, token, A)
    c.check('recent: آخر ما اتعدّل أول', ids(recent=True, limit=3)[0] == wide['_id'], ids(recent=True, limit=3))

    must(MOVE, {'c': [wide['_id'], physics['_id']], 'ids': [grade1]}, token, A)
    c.check('النقل استبدال للكل', set(ids(category=grade1, exactCategory=True)) == {wide['_id'], physics['_id']})
    c.check('والمكان القديم فضي', ids(category=grade3, exactCategory=True) == [] and ids(category=stage, exactCategory=True) == [])
    must(MOVE, {'c': [physics['_id']], 'ids': []}, token, A)
    c.check('[] = الجذر', physics['_id'] in ids(uncategorized=True))

    c.rejects('كورس منصّة تانية مرفوض', q(MOVE, {'c': [wide['_id'], course('غريب', platform=B)['_id']], 'ids': [grade3]}, token, A))
    c.check('والرفض كله أو لا شيء — الكورس السليم مااتنقلش', wide['_id'] in ids(category=grade1, exactCategory=True))
    c.rejects('مجلّد منصّة تانية مرفوض', q(MOVE, {'c': [wide['_id']], 'ids': [foreign]}, token, A))

    c.rejects('المنصّة التانية مابتنقلش كورسات الأولى', q(MOVE, {'c': [wide['_id']], 'ids': [foreign]}, token, B))
    c.rejects('ولا لمجلّدات الأولى', q(MOVE, {'c': [course('بتاعي', platform=B)['_id']], 'ids': [grade1]}, token, B))

    counts = {row['_id']: row['courses'] for row in must(COUNT, token=token, platform=A)['courseCategories']['categories']}
    c.check('عدّادات المجلّدات بعد النقل', counts[grade1] == 1 and counts[grade3] == 0 and counts[stage] == 1, counts)
finally:
    for sub in (A, B):
        c.check(f'تنظيف: {sub} اتمسحت', q('mutation{ deletePlatform { success } }', token=token, platform=sub)[1] is None)

sys.exit(c.done())

import sys
import time
from datetime import datetime, timedelta, timezone

from lib import (Checks, STUDENT2_EMAIL, e2e_platform, host_of, must, q, staff_token,
                 student_id, student_token)

c = Checks()
token = staff_token()
A = e2e_platform(token)
B = 'e2e-courses-b'
HOST, HOST_B = host_of(A), host_of(B)

iso = lambda delta: (datetime.now(timezone.utc) + delta).isoformat()
created = {'courses': [], 'groups': [], 'grants': []}


def a(query, variables=None, platform=A):
    return q(query, variables, token, platform)


def make_course(title, access, lessons):
    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': title}}, token, A)['createCourse']['course']
    created['courses'].append(course['_id'])
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course['_id'], 'access': access}}, token, A)
    ids = []
    for lesson_title, preview in lessons:
        out = must("""mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id title } } }""",
                   {'i': {'course': course['_id'], 'title': lesson_title, 'kind': 'TEXT'}}, token, A)['createLesson']
        lesson = next(l['_id'] for l in out['lessons'] if l['title'] == lesson_title)
        must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
             {'i': {'lesson': lesson, 'body': f'محتوى {lesson_title}', 'preview': preview}}, token, A)
        ids.append(lesson)
    return course, ids


ACCESS = 'query($h: String!, $s: String!){ storeCourseAccess(host:$h, slug:$s){ access { allowed reason endsAt } } }'
LESSON = 'query($h: String!, $c: String!, $l: ID!){ storeLesson(host:$h, course:$c, lesson:$l){ lesson { body } } }'
REDEEM = 'mutation($h: String!, $c: String!){ redeemJoinCode(host:$h, code:$c){ group } }'
GRANT = 'mutation($i: ApiGrantAccessInput!){ grantAccess(input:$i){ entitlement { _id endsAt scope } } }'
CODE = 'mutation($i: ApiCreateJoinCodeInput!){ createJoinCode(input:$i){ code { _id code uses maxUses active } } }'
MEMBERS = 'mutation($i: ApiSetGroupMembersInput!){ setGroupMembers(input:$i){ affected } }'


def access(student, slug, host=HOST):
    data, err = q(ACCESS, {'h': host, 's': slug}, student)
    return (data or {}).get('storeCourseAccess', {}).get('access'), err


def grant(**fields):
    data, err = a(GRANT, {'i': fields})
    if data:
        created['grants'].append(data['grantAccess']['entitlement']['_id'])
    return data, err


try:
    paid, (locked, preview) = make_course('Paid E2E', 'PAID', [('درس مقفول', False), ('درس معاينة', True)])
    free, (free_lesson,) = make_course('Free E2E', 'FREE', [('درس مجاني', False)])

    data, err = a('mutation($c: ID!){ publishCourse(course:$c, publish:true){ course { status } } }', {'c': paid['_id']})
    c.check('الكورس المدفوع بقى بيتنشر', not err, err)
    a('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': free['_id']})

    s1 = student_token(HOST)
    s2 = student_token(HOST, email=STUDENT2_EMAIL)
    s1_id, s2_id = student_id(HOST, s1), student_id(HOST, s2)

    acc, _ = access(s1, paid['slug'])
    c.check('من غير تصريح: مقفول (NONE)', acc and not acc['allowed'] and acc['reason'] == 'NONE', acc)
    c.rejects('درس الكورس المدفوع مقفول', q(LESSON, {'h': HOST, 'c': paid['slug'], 'l': locked}, s1))
    data, err = q(LESSON, {'h': HOST, 'c': paid['slug'], 'l': preview}, s1)
    c.check('درس المعاينة مفتوح من غير تصريح', not err and data['storeLesson']['lesson']['body'], err)
    data, err = q(LESSON, {'h': HOST, 'c': free['slug'], 'l': free_lesson}, s1)
    c.check('الكورس المجاني مفتوح', not err, err)
    acc, _ = access(s1, free['slug'])
    c.check('المجاني سببه FREE', acc and acc['reason'] == 'FREE', acc)

    a('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': 'E2E سنتر', 'color': '#2563eb'}})
    groups = must('query{ studentGroups { groups { _id name stats { members grants activeCodes } } } }', token=token, platform=A)['studentGroups']['groups']
    group = next(g for g in groups if g['name'] == 'E2E سنتر')
    created['groups'].append(group['_id'])
    c.rejects('اسم مجموعة مكرّر مرفوض', a('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': 'E2E سنتر'}}))
    c.rejects('لون غلط مرفوض', a('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': 'x', 'color': 'blue'}}))

    data, err = grant(group=group['_id'], scope='COURSE', course=paid['_id'], endsAt=iso(timedelta(days=30)))
    c.check('منح المجموعة الكورس لـ٣٠ يوم', not err, err)

    c.rejects('كود من غير استعمالات مرفوض', a(CODE, {'i': {'group': group['_id'], 'maxUses': 0, 'expiresAt': iso(timedelta(days=1))}}))
    c.rejects('كود منتهي من الأول مرفوض', a(CODE, {'i': {'group': group['_id'], 'maxUses': 5, 'expiresAt': iso(timedelta(days=-1))}}))
    one = a(CODE, {'i': {'group': group['_id'], 'maxUses': 1, 'expiresAt': iso(timedelta(days=1))}})[0]['createJoinCode']['code']
    c.check('الكود ٨ حروف من غير الملتبسة', len(one['code']) == 8 and not set(one['code']) & set('01OIL'), one['code'])

    data, err = q(REDEEM, {'h': HOST, 'c': one['code']}, s1)
    c.check('الطالب دخل بالكود', not err and data['redeemJoinCode']['group'] == 'E2E سنتر', err)
    acc, _ = access(s1, paid['slug'])
    c.check('بعد الكود: مفتوح (ENTITLED) بتاريخ انتهاء', acc and acc['allowed'] and acc['reason'] == 'ENTITLED' and acc['endsAt'], acc)
    data, err = q(LESSON, {'h': HOST, 'c': paid['slug'], 'l': locked}, s1)
    c.check('والدرس المقفول اتفتح', not err, err)

    q(REDEEM, {'h': HOST, 'c': one['code']}, s1)
    detail = must('query($g: ID!){ studentGroup(group:$g){ codes { code uses active } } }', {'g': group['_id']}, token, A)['studentGroup']
    used = next(x for x in detail['codes'] if x['code'] == one['code'])
    c.check('الكود مرتين من نفس الطالب مابيحرقش استعمال', used['uses'] == 1, used)
    c.check('الكود اللي اتملى بقى مش شغّال', used['active'] is False, used)
    c.rejects('طالب تاني على كود متملي مرفوض', q(REDEEM, {'h': HOST, 'c': one['code']}, s2))
    c.rejects('كود غلط مرفوض', q(REDEEM, {'h': HOST, 'c': 'ZZZZZZZZ'}, s2))

    many = a(CODE, {'i': {'group': group['_id'], 'maxUses': 50, 'expiresAt': iso(timedelta(days=1))}})[0]['createJoinCode']['code']
    c.rejects('الكود مايتصرفش على منصّة تانية', q(REDEEM, {'h': HOST_B, 'c': many['code']}, student_token(HOST_B, email=STUDENT2_EMAIL)))
    messy = many['code'].lower()[:4] + '-' + many['code'].lower()[4:]
    data, err = q(REDEEM, {'h': HOST, 'c': messy}, s2)
    c.check('الكود بحروف صغيرة وشرطة مقبول', not err, err)

    a(MEMBERS, {'i': {'group': group['_id'], 'students': [s2_id], 'member': False}})
    acc, _ = access(s2, paid['slug'])
    c.check('اتشال من المجموعة ← اتقفل فورًا', acc and not acc['allowed'], acc)

    a('mutation($c: ID!){ disableJoinCode(code:$c){ success } }', {'c': many['_id']})
    c.rejects('كود مقفول مابيدخّلش', q(REDEEM, {'h': HOST, 'c': many['code']}, s2))

    c.rejects('تصريح لطالب ومجموعة مع بعض مرفوض', grant(student=s2_id, group=group['_id'], scope='ALL'))
    c.rejects('تصريح منتهي من الأول مرفوض', grant(student=s2_id, scope='ALL', endsAt=iso(timedelta(days=-1))))
    c.rejects('تصريح COURSE من غير كورس مرفوض', grant(student=s2_id, scope='COURSE'))

    data, err = grant(student=s2_id, scope='ALL')
    c.check('تصريح كل الكورسات من غير نهاية', not err, err)
    acc, _ = access(s2, paid['slug'])
    c.check('ALL بيغطّي الكورس ومن غير نهاية', acc and acc['allowed'] and acc['endsAt'] is None, acc)
    mine = must('query($h: String!){ myCourses(host:$h){ courses { course { slug } endsAt } } }', {'h': HOST}, s2)['myCourses']['courses']
    c.check('«كورساتي» فيها المدفوع بس', [m['course']['slug'] for m in mine] == [paid['slug']], mine)

    access_view = must('query($s: ID!){ studentAccess(student:$s){ groups { name } grants { scope } } }', {'s': s2_id}, token, A)['studentAccess']
    c.check('studentAccess بيعرض التصريح المباشر', [g['scope'] for g in access_view['grants']] == ['ALL'], access_view)

    a('mutation($e: ID!){ revokeAccess(entitlement:$e){ success } }', {'e': data['grantAccess']['entitlement']['_id']})
    acc, _ = access(s2, paid['slug'])
    c.check('الإلغاء بيقفل فورًا', acc and not acc['allowed'], acc)
    c.rejects('إلغاء نفس التصريح تاني مرفوض', a('mutation($e: ID!){ revokeAccess(entitlement:$e){ success } }', {'e': data['grantAccess']['entitlement']['_id']}))

    grant(student=s2_id, scope='COURSE', course=paid['_id'], endsAt=iso(timedelta(seconds=4)))
    acc, _ = access(s2, paid['slug'])
    c.check('تصريح ٤ ثواني: مفتوح دلوقتي', acc and acc['allowed'], acc)
    time.sleep(5)
    acc, _ = access(s2, paid['slug'])
    c.check('بعد ما خلص: اتقفل من غير أي عملية', acc and not acc['allowed'], acc)

    c.rejects('مجموعة منصّة مايتقريش من منصّة تانية', a('query($g: ID!){ studentGroup(group:$g){ success } }', {'g': group['_id']}, platform=B))
    c.rejects('ولا يتمنح لها من منصّة تانية', a(GRANT, {'i': {'group': group['_id'], 'scope': 'ALL'}}, platform=B))
    s2_on_b = student_id(HOST_B, student_token(HOST_B, email=STUDENT2_EMAIL))
    data, err = a(MEMBERS, {'i': {'group': group['_id'], 'students': [s2_on_b], 'member': True}})
    c.check('طالب منصّة تانية مايتضافش لمجموعة هنا', not err and data['setGroupMembers']['affected'] == 0, (data, err))
    c.rejects('ولا يتمنح كورس منصّة تانية', a(GRANT, {'i': {'student': s2_on_b, 'scope': 'ALL'}}))

    a('mutation($g: ID!){ deleteStudentGroup(group:$g){ success } }', {'g': group['_id']})
    created['groups'].remove(group['_id'])
    acc, _ = access(s1, paid['slug'])
    c.check('حذف المجموعة قفل على أعضائها', acc and not acc['allowed'], acc)
    me = must('query($s: ID!){ studentAccess(student:$s){ groups { name } } }', {'s': s1_id}, token, A)['studentAccess']
    c.check('والطالب اتشال منها', me['groups'] == [], me)

finally:
    for grant_id in created['grants']:
        q('mutation($e: ID!){ revokeAccess(entitlement:$e){ success } }', {'e': grant_id}, token, A)
    for group_id in created['groups']:
        q('mutation($g: ID!){ deleteStudentGroup(group:$g){ success } }', {'g': group_id}, token, A)
    for course_id in created['courses']:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)

    left = must('query{ studentGroups { groups { name } } }', token=token, platform=A)['studentGroups']['groups']
    c.check('التنضيف: مفيش مجموعات فاضلة', not left, left)

sys.exit(c.done())

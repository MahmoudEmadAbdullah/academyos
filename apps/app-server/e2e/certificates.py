import time

from lib import STUDENT2_EMAIL, Checks, e2e_platform, host_of, must, q, staff_token, student_token

ISSUE = """mutation($i: ApiIssueCertificateInput!){ issueCertificate(input:$i){
             certificate { code rawCode studentNameAr studentNameEn courseTitle platformName issuedAt } } }"""
VERIFY = """query($c: String!){ certificate(code:$c){
              certificate { code rawCode studentNameAr studentNameEn courseTitle platformName issuedAt } } }"""
MINE = """query($h: String!){ myCertificates(host:$h){ certificates { rawCode courseTitle } } }"""
PROGRESS = """query($h: String!, $s: String!){ storeCourseProgress(host:$h, slug:$s){
                completion { finished } certificateCode } }"""
DONE = """mutation($i: ApiCompleteLessonInput!){ completeLesson(input:$i){ completion { finished } } }"""

c = Checks()
token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)
course_id = None

try:
    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': 'كورس الشهادة e2e'}}, token, A)['createCourse']['course']
    course_id, SLUG = course['_id'], course['slug']

    lessons = []
    for n in ('الدرس الأول', 'الدرس التاني'):
        lid = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                   {'i': {'course': course_id, 'title': n, 'kind': 'TEXT'}}, token, A)['createLesson']['lessons'][-1]['_id']
        must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
             {'i': {'lesson': lid, 'body': 'محتوى ' + n}}, token, A)
        lessons.append(lid)

    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course_id, 'access': 'FREE', 'certificate': False}}, token, A)
    must('mutation($c: ID!, $p: Boolean!){ publishCourse(course:$c, publish:$p){ success } }',
         {'c': course_id, 'p': True}, token, A)

    s1 = student_token(HOST)
    names = {'host': HOST, 'course': SLUG, 'nameAr': 'محمود عبد الستار', 'nameEn': 'Mahmoud Abdelsattar'}

    c.rejects('من غير إتمام: مفيش شهادة', q(ISSUE, {'i': names}, s1))

    must(DONE, {'i': {'host': HOST, 'course': SLUG, 'lesson': lessons[0]}}, s1)
    c.rejects('درس واحد من اتنين: لسه لأ', q(ISSUE, {'i': names}, s1))

    done = must(DONE, {'i': {'host': HOST, 'course': SLUG, 'lesson': lessons[1]}}, s1)['completeLesson']
    c.check('خلّص الكورس', done['completion']['finished'], done)

    c.rejects('كورس شهادته مقفولة مابيصدرش', q(ISSUE, {'i': names}, s1))

    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course_id, 'certificate': True}}, token, A)

    c.rejects('من غير اسم عربي', q(ISSUE, {'i': {**names, 'nameAr': ''}}, s1))
    c.rejects('من غير اسم إنجليزي', q(ISSUE, {'i': {**names, 'nameEn': '   '}}, s1))

    data, err = q(ISSUE, {'i': names}, s1)
    cert = (data or {}).get('issueCertificate', {}).get('certificate')
    c.check('الشهادة اتصدرت', not err and cert, err)
    c.check('الاسمين زي ما الطالب كتبهم',
            cert and cert['studentNameAr'] == names['nameAr'] and cert['studentNameEn'] == names['nameEn'], cert)
    c.check('عنوان الكورس لقطة', cert and cert['courseTitle'] == 'كورس الشهادة e2e', cert)
    c.check('اسم المنصّة المانحة', cert and cert['platformName'], cert)
    c.check('الكود ١٢ حرف بلا شُرَط', cert and len(cert['rawCode']) == 12, cert)
    c.check('والمعروض بشُرَط', cert and cert['code'] == '-'.join([cert['rawCode'][i:i+4] for i in range(0, 12, 4)]), cert)

    code, issued = cert['rawCode'], cert['issuedAt']

    again = must(ISSUE, {'i': names}, s1)['issueCertificate']['certificate']
    c.check('الإصدار تاني بنفس الكود', again['rawCode'] == code, (code, again['rawCode']))
    c.check('والتاريخ ما اتغيّرش', again['issuedAt'] == issued, (issued, again['issuedAt']))

    mine = must(MINE, {'h': HOST}, s1)['myCertificates']['certificates']
    c.check('شهادة واحدة مش اتنين', len([x for x in mine if x['rawCode'] == code]) == 1, mine)

    fixed = must(ISSUE, {'i': {**names, 'nameAr': 'محمود عبد الستار محمد'}}, s1)['issueCertificate']['certificate']
    c.check('الاسم اتصحّح', fixed['studentNameAr'] == 'محمود عبد الستار محمد', fixed)
    c.check('والكود زي ما هو', fixed['rawCode'] == code, fixed)

    pub, err = q(VERIFY, {'c': code})
    got = (pub or {}).get('certificate', {}).get('certificate')
    c.check('التحقّق شغّال من غير أي جلسة', not err and got and got['rawCode'] == code, err or got)
    c.check('بيرجّع الاسمين والكورس والمنصّة',
            got and got['studentNameEn'] == names['nameEn'] and got['courseTitle'] and got['platformName'], got)
    c.check('مابيرجّعش أي حقل تاني',
            got and set(got) == {'code', 'rawCode', 'studentNameAr', 'studentNameEn', 'courseTitle', 'platformName', 'issuedAt'},
            list(got or {}))

    lower = must(VERIFY, {'c': '-'.join([code[i:i+4].lower() for i in range(0, 12, 4)])})['certificate']['certificate']
    c.check('الكود بشُرَط وحروف صغيرة بيشتغل', lower['rawCode'] == code, lower)
    c.rejects('كود غلط ← مش موجود', q(VERIFY, {'c': 'ZZZZZZZZZZZZ'}))
    c.rejects('كود فاضي ← مش موجود', q(VERIFY, {'c': ''}))

    prog = must(PROGRESS, {'h': HOST, 's': SLUG}, s1)['storeCourseProgress']
    c.check('التقدّم بيرجّع كود الشهادة', prog['certificateCode'] == code, prog)

    s2 = student_token(HOST, email=STUDENT2_EMAIL)
    c.rejects('طالب ماخلّصش مايستلمش', q(ISSUE, {'i': {**names, 'nameAr': 'تاني', 'nameEn': 'Two'}}, s2))
    prog2 = must(PROGRESS, {'h': HOST, 's': SLUG}, s2)['storeCourseProgress']
    c.check('وشهادته null', prog2['certificateCode'] is None, prog2)
    c.check('ومابيشوفش شهادات غيره', not must(MINE, {'h': HOST}, s2)['myCertificates']['certificates'])
finally:
    if course_id:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)

raise SystemExit(c.done())

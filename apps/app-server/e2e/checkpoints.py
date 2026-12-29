import os
import sys
import time
import urllib.error
import urllib.request

from lib import API, STUDENT2_EMAIL, Checks, e2e_platform, host_of, must, q, staff_token, student_token

VIDEO = os.environ.get('VIDEO', os.path.expanduser('~/.cache/academyos-e2e/sample-video.mp4'))

SAVE = """mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){
            lesson { checkpoints { _id atSec question options correct } } } }"""
LESSON = """query($h: String!, $c: String!, $l: ID!){ storeLesson(host:$h, course:$c, lesson:$l){
              lesson { checkpoints { _id atSec question options passed } } } }"""
ANSWER = """mutation($i: ApiAnswerCheckpointInput!){ answerCheckpoint(input:$i){ correct passed attempts message } }"""
REPORT = """query($l: ID!){ lessonCheckpointAnswers(lesson:$l){ students {
              student { _id name phone } answers { checkpoint attempts passed choices { option text correct } } } } }"""
RECORD = """mutation($i: ApiRecordLessonProgressInput!){ recordLessonProgress(input:$i){
              progress { watchedSec durationSec lastPositionSec completedAt } } }"""


def put(url, body, content_type):
    req = urllib.request.Request(url, body, {'content-type': content_type}, method='PUT')
    return urllib.request.urlopen(req, timeout=120).status


def question(at, text='٢ + ٢ = ؟', options=('٣', '٤', '٥'), correct=1, **extra):
    return {'atSec': at, 'question': text, 'options': list(options), 'correct': correct, **extra}


c = Checks()
token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)
course_id = media_id = None


def save(lesson, checkpoints):
    return q(SAVE, {'i': {'lesson': lesson, 'checkpoints': checkpoints}}, token, A)


def answer(student, lesson, checkpoint, choice):
    return q(ANSWER, {'i': {'host': HOST, 'course': SLUG, 'lesson': lesson, 'checkpoint': checkpoint,
                            'answer': choice}}, student)


def beat(student, lesson, ranges, position):
    data, err = q(RECORD, {'i': {'host': HOST, 'course': SLUG, 'lesson': lesson, 'position': position,
                                 'ranges': [{'start': s, 'end': e} for s, e in ranges]}}, student)
    return (data or {}).get('recordLessonProgress', {}).get('progress'), err


def seen(student, lesson):
    return must(LESSON, {'h': HOST, 'c': SLUG, 'l': lesson}, student)['storeLesson']['lesson']['checkpoints']


try:
    body = open(VIDEO, 'rb').read()
    upload = must('mutation($i: ApiCreateMediaUploadInput!){ createMediaUpload(input:$i){ uploadUrl media { _id } } }',
                  {'i': {'filename': 'checkpoints.mp4', 'mimetype': 'video/mp4', 'sizeInBytes': len(body)}},
                  token, A)['createMediaUpload']
    media_id = upload['media']['_id']
    put(upload['uploadUrl'], body, 'video/mp4')
    must('mutation($i: ApiConfirmMediaUploadInput!){ confirmMediaUpload(input:$i){ success } }',
         {'i': {'media': media_id}}, token, A)

    started = time.time()
    stream = None
    while time.time() - started < 300:
        stream = must('query($id: ID!){ media(id:$id){ media { durationSec stream { status durationSec } } } }',
                      {'id': media_id}, token, A)['media']['media']['stream']
        if stream['status'] != 'PROCESSING':
            break
        time.sleep(2)
    c.check(f'الفيديو اتغلّف ({int(time.time() - started)}s)', stream['status'] == 'READY', stream)
    DURATION = stream['durationSec']

    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': 'كورس أسئلة e2e'}}, token, A)['createCourse']['course']
    course_id, SLUG = course['_id'], course['slug']

    video = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                 {'i': {'course': course_id, 'title': 'درس الفيديو', 'kind': 'VIDEO'}}, token, A)['createLesson']['lessons'][0]['_id']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': video, 'media': media_id}}, token, A)
    text = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                {'i': {'course': course_id, 'title': 'درس نصّي', 'kind': 'TEXT'}}, token, A)['createLesson']['lessons'][-1]['_id']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': text, 'body': 'محتوى'}}, token, A)

    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course_id, 'access': 'FREE'}}, token, A)
    must('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course_id}, token, A)

    c.rejects('أسئلة على درس نصّي مرفوضة', save(text, [question(5)]))
    c.rejects('إجابة صح برّه الاختيارات مرفوضة', save(video, [question(5, correct=3)]))
    c.rejects('اختيارين بنفس النص مرفوضين', save(video, [question(5, options=('٤', '٤'))]))
    c.rejects('اختيار واحد مش سؤال', save(video, [question(5, options=('٤',), correct=0)]))
    c.rejects('سؤال بعد آخر الفيديو مرفوض', save(video, [question(int(DURATION) + 5)]))
    c.rejects('سؤالين لازقين في بعض مرفوضين', save(video, [question(5), question(7, text='تاني')]))

    LAST = int(DURATION) - 1
    data, err = save(video, [question(LAST, text='آخر سؤال', options=('أ', 'ب'), correct=0), question(5)])
    saved = (data or {}).get('updateLesson', {}).get('lesson', {}).get('checkpoints') or []
    c.check('سؤالين اتحفظوا', not err and len(saved) == 2, err or saved)
    c.check('مرتّبين بالوقت', [row['atSec'] for row in saved] == [5, LAST], saved)
    c.check('المدرّس شايف الإجابة الصح', saved and saved[0]['correct'] == 1, saved)
    FIRST_ID, LAST_ID = saved[0]['_id'], saved[1]['_id']

    s1 = student_token(HOST)
    rows = seen(s1, video)
    c.check('الطالب شايف السؤالين من غير ما يكون جاوب', len(rows) == 2 and not any(row['passed'] for row in rows), rows)
    c.rejects('`correct` مش في نوع الطالب أصلًا',
              q('query($h: String!, $c: String!, $l: ID!){ storeLesson(host:$h, course:$c, lesson:$l){ lesson { checkpoints { correct } } } }',
                {'h': HOST, 'c': SLUG, 'l': video}, s1))

    p, err = beat(s1, video, [(0, 10)], 10)
    c.check('نبضة عدّت السؤال: اتحسب لحد السؤال بس (5)', p and p['watchedSec'] == 5, err or p)
    c.check('«كمّل من مكانك» مابيعدّيش السؤال', p and p['lastPositionSec'] == 5, p)

    c.rejects('السؤال التاني قبل الأول مرفوض', answer(s1, video, LAST_ID, 0))
    c.rejects('اختيار برّه القايمة مرفوض', answer(s1, video, FIRST_ID, 9))
    c.rejects('سؤال مش في الدرس مرفوض', answer(s1, video, '0' * 24, 0))

    data, err = answer(s1, video, FIRST_ID, 0)
    r = (data or {}).get('answerCheckpoint')
    c.check('إجابة غلط: مش صح ومش مقفول', r and not r['correct'] and not r['passed'] and r['attempts'] == 1, err or r)
    c.check('رد الغلط مافيهوش الإجابة الصح', r and '٤' not in r['message'], r)

    p, _ = beat(s1, video, [(0, 10)], 10)
    c.check('بعد الغلط: المشاهدة لسه واقفة عند السؤال', p and p['watchedSec'] == 5, p)

    data, err = answer(s1, video, FIRST_ID, 1)
    r = (data or {}).get('answerCheckpoint')
    c.check('إجابة صح: اتقفل والمحاولات اتنين', r and r['correct'] and r['passed'] and r['attempts'] == 2, err or r)

    data, _ = answer(s1, video, FIRST_ID, 0)
    r = (data or {}).get('answerCheckpoint')
    c.check('إجابة تانية على المقفول: لسه مقفول والمحاولات مازادتش', r and r['passed'] and r['attempts'] == 2, r)
    c.check('الدرس بقى بيقول إن الأول متجاوب', [row['passed'] for row in seen(s1, video)] == [True, False])

    time.sleep((LAST - 5) / 2 + 1.5)
    p, err = beat(s1, video, [(0, DURATION)], DURATION)
    c.check(f'المشاهدة وصلت لآخر سؤال وبس ({LAST})', p and p['watchedSec'] == LAST, err or p)
    c.check('النسبة عدّت ٩٥٪', p and p['watchedSec'] / p['durationSec'] >= 0.95, p)
    c.check('ومع ذلك مش مكتمل — فيه سؤال مش مجاوَب', p and p['completedAt'] is None, p)

    data, err = answer(s1, video, LAST_ID, 0)
    c.check('آخر سؤال اتقفل', not err and data['answerCheckpoint']['passed'], err)
    time.sleep(1.5)
    p, err = beat(s1, video, [(0, DURATION)], DURATION)
    c.check('بعد آخر سؤال: الدرس اتقفل', p and p['completedAt'], err or p)

    s2 = student_token(HOST, email=STUDENT2_EMAIL)
    c.check('طالب تاني: مفيش سؤال متجاوب', not any(row['passed'] for row in seen(s2, video)))
    c.rejects('ومايقدرش يبدأ بالسؤال التاني', answer(s2, video, LAST_ID, 0))

    answer(s2, video, FIRST_ID, 2)
    rows = must(REPORT, {'l': video}, token, A)['lessonCheckpointAnswers']['students']
    by_phone = {row['student']['phone']: row for row in rows}
    c.check('التقرير فيه الطالبين اللي جاوبوا', len(rows) == 2, rows)
    one = next((row for row in rows if len(row['answers']) == 2), None)
    first = next((x for x in (one or {}).get('answers', []) if x['checkpoint'] == FIRST_ID), None)
    c.check('الأول: محاولتين على السؤال الأول واتقفل', first and first['attempts'] == 2 and first['passed'], first)
    c.check('واختياراته بالترتيب: غلط «٣» ثم صح «٤»',
            first and [(x['text'], x['correct']) for x in first['choices']] == [('٣', False), ('٤', True)], first)
    c.check('الإجابة على سؤال مقفول ماتسجّلتش (اتنين مش تلاتة)', first and len(first['choices']) == 2, first)
    two = next((row for row in rows if len(row['answers']) == 1), None)
    c.check('التاني: محاولة غلط «٥» ولسه ماعدّاش',
            two and two['answers'][0]['attempts'] == 1 and not two['answers'][0]['passed']
            and two['answers'][0]['choices'][0]['text'] == '٥', two)
    c.check('كل صف باسم الطالب ورقمه', all(row['student']['name'] and row['student']['phone'] for row in rows), by_phone.keys())
    c.rejects('الطالب مايقراش تقرير المدرّس', q(REPORT, {'l': video}, s1, A))
    c.rejects('موظّف منصّة تانية مايقراش إجابات الدرس ده', q(REPORT, {'l': video}, token, 'e2e-courses-b'))

    data, err = save(video, [question(6, text='صياغة أوضح', id=FIRST_ID),
                             question(LAST, text='آخر سؤال', options=('أ', 'ب'), correct=0)])
    edited = (data or {}).get('updateLesson', {}).get('lesson', {}).get('checkpoints') or []
    c.check('السؤال المعدَّل فضل بنفس الـid', edited and edited[0]['_id'] == FIRST_ID and edited[0]['atSec'] == 6, err or edited)
    c.check('والسؤال اللي اتبعت من غير id خد id جديد', edited and edited[1]['_id'] != LAST_ID, edited)
    rows = seen(s1, video)
    c.check('اللي جاوب المعدَّل لسه متجاوب، والجديد لأ', [row['passed'] for row in rows] == [True, False], rows)
    c.check('الطالب شايف الصياغة الجديدة', rows[0]['question'] == 'صياغة أوضح', rows)

    data, err = save(video, [])
    c.check('`[]` بتمسح الأسئلة', not err and data['updateLesson']['lesson']['checkpoints'] == [], err)
    c.check('والطالب مابقاش شايف أسئلة', seen(s1, video) == [])

finally:
    if course_id:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)
    if media_id:
        q('mutation($id: ID!){ deleteMedia(id:$id){ media { _id } } }', {'id': media_id}, token, A)

sys.exit(c.done())

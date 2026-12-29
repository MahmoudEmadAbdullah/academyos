import os
import time
import urllib.error
import urllib.request

from lib import (API, STUDENT2_EMAIL, Checks, e2e_platform, host_of, must, q, staff_token,
                 student_token)

VIDEO = os.environ.get('VIDEO', os.path.expanduser('~/.cache/academyos-e2e/sample-video.mp4'))
API_ORIGIN = API.rsplit('/graphql', 1)[0]

RECORD = """mutation($i: ApiRecordLessonProgressInput!){ recordLessonProgress(input:$i){
              progress { watchedSec durationSec lastPositionSec completedAt }
              completion { total completed ratio finished } } }"""
COMPLETE = """mutation($i: ApiCompleteLessonInput!){ completeLesson(input:$i){
                progress { completedAt } completion { total completed finished } } }"""
PROGRESS = """query($h: String!, $s: String!){ storeCourseProgress(host:$h, slug:$s){
                lessons { lesson watchedSec completedAt } completion { total completed ratio finished } } }"""


def beat(student, host, slug, lesson, ranges, position):
    return q(RECORD, {'i': {'host': host, 'course': slug, 'lesson': lesson, 'position': position,
                            'ranges': [{'start': s, 'end': e} for s, e in ranges]}}, student)


def fetch(url, data=None, method=None, headers=None):
    url = url.replace('http://localhost:4000', API_ORIGIN)
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    try:
        res = urllib.request.urlopen(req, timeout=60)
        return res.status, res.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


c = Checks()
token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)

B = 'e2e-courses-b'
if not any(p['subdomain'] == B for p in must('query{ myPlatforms { data { subdomain } } }', token=token)['myPlatforms']['data']):
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }',
         {'i': {'name': 'E2E Courses B', 'subdomain': B}}, token)
HOST_B = host_of(B)

course_id = media_id = None

try:
    body = open(VIDEO, 'rb').read()
    upload = must('mutation($i: ApiCreateMediaUploadInput!){ createMediaUpload(input:$i){ uploadUrl media { _id } } }',
                  {'i': {'filename': 'progress.mp4', 'mimetype': 'video/mp4', 'sizeInBytes': len(body)}},
                  token, A)['createMediaUpload']
    media_id = upload['media']['_id']
    fetch(upload['uploadUrl'], body, 'PUT', {'content-type': 'video/mp4'})
    must('mutation($i: ApiConfirmMediaUploadInput!){ confirmMediaUpload(input:$i){ success } }',
         {'i': {'media': media_id}}, token, A)

    started = time.time()
    stream = None
    while time.time() - started < 300:
        stream = must('query($id: ID!){ media(id:$id){ media { stream { status durationSec } } } }',
                      {'id': media_id}, token, A)['media']['media']['stream']
        if stream['status'] != 'PROCESSING':
            break
        time.sleep(2)
    c.check(f'الفيديو اتغلّف ({int(time.time() - started)}s)', stream['status'] == 'READY', stream)
    DURATION = stream['durationSec']
    c.check('المدّة معروفة', DURATION and DURATION > 0, DURATION)

    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': 'كورس تقدّم e2e'}}, token, A)['createCourse']['course']
    course_id, SLUG = course['_id'], course['slug']

    video_lesson = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                        {'i': {'course': course_id, 'title': 'درس الفيديو', 'kind': 'VIDEO'}},
                        token, A)['createLesson']['lessons'][0]['_id']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': video_lesson, 'media': media_id}}, token, A)

    text_lesson = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                       {'i': {'course': course_id, 'title': 'درس نصّي', 'kind': 'TEXT'}},
                       token, A)['createLesson']['lessons'][-1]['_id']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': text_lesson, 'body': 'محتوى الدرس النصّي'}}, token, A)

    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course_id, 'access': 'FREE'}}, token, A)
    must('mutation($c: ID!, $p: Boolean!){ publishCourse(course:$c, publish:$p){ success } }',
         {'c': course_id, 'p': True}, token, A)

    s1 = student_token(HOST)
    data, err = beat(s1, HOST, SLUG, video_lesson, [(0, 3), (0, 3), (1, 4)], 4)
    p = (data or {}).get('recordLessonProgress', {}).get('progress')
    c.check('نبضة بفترات متداخلة اتقبلت', not err and p, err)
    c.check('المتداخل اتحسب مرّة (4 مش 10)', p and p['watchedSec'] == 4, p)
    c.check('المدّة اتسجّلت لقطة', p and p['durationSec'] == DURATION, p)
    c.check('لسه مش مكتمل', p and p['completedAt'] is None, p)

    time.sleep(2)
    data, err = beat(s1, HOST, SLUG, video_lesson, [(DURATION - 1, DURATION)], DURATION)
    p = (data or {}).get('recordLessonProgress', {}).get('progress')
    c.check('قفزة للآخر: الوقت زاد ثانية بس', p and p['watchedSec'] == 5, p)
    c.check('قفزة للآخر مش إتمام', p and p['completedAt'] is None, p)
    c.check('المؤشّر اتسجّل للمتابعة', p and p['lastPositionSec'] == DURATION, p)

    time.sleep(1)
    data, err = beat(s1, HOST, SLUG, video_lesson, [(0, DURATION * 50)], 0)
    p = (data or {}).get('recordLessonProgress', {}).get('progress')
    c.check('فترة أطول من الفيديو اتقصّت على المدّة', p and p['watchedSec'] <= DURATION, p)
    c.check('«الفيديو كله» في نبضة واحدة مابيقفلش الدرس', p and p['completedAt'] is None, p)

    s2 = student_token(HOST, email=STUDENT2_EMAIL)
    data, err = beat(s2, HOST, SLUG, video_lesson, [(0, DURATION)], DURATION)
    p = (data or {}).get('recordLessonProgress', {}).get('progress')
    c.check('«شفت الفيديو كله» في أول نبضة: اتقصّ', p and p['watchedSec'] < DURATION, p)
    c.check('وبالتالي مش مكتمل', p and p['completedAt'] is None, p)
    first = p['watchedSec']

    time.sleep(6)
    data, err = beat(s2, HOST, SLUG, video_lesson, [(0, DURATION)], DURATION)
    p = (data or {}).get('recordLessonProgress', {}).get('progress')
    c.check('بعد وقت حقيقي: الباقي اترد (المشغّل بيبعت تراكمي)', p and p['watchedSec'] > first, (first, p))
    c.check('ووصل الإتمام', p and p['completedAt'] is not None, p)

    data, _ = beat(s2, HOST, SLUG, video_lesson, [(0, 1)], 1)
    p = data['recordLessonProgress']['progress']
    c.check('الإتمام مابيترفعش', p['completedAt'] is not None, p)

    c.rejects('«خلّصت» ممنوعة على الفيديو',
              q(COMPLETE, {'i': {'host': HOST, 'course': SLUG, 'lesson': video_lesson}}, s2))
    c.rejects('النبضة ممنوعة على الدرس النصّي',
              beat(s2, HOST, SLUG, text_lesson, [(0, 5)], 5))

    data, err = q(COMPLETE, {'i': {'host': HOST, 'course': SLUG, 'lesson': text_lesson}}, s2)
    done = (data or {}).get('completeLesson')
    c.check('«خلّصت» بتقفل الدرس النصّي', not err and done and done['progress']['completedAt'], err or done)
    c.check('الكورس كله اتقفل (درسين من درسين)', done and done['completion']['finished'], done)

    stamp = done['progress']['completedAt']
    again = must(COMPLETE, {'i': {'host': HOST, 'course': SLUG, 'lesson': text_lesson}}, s2)['completeLesson']
    c.check('«خلّصت» مرّتين مابتغيّرش التاريخ', again['progress']['completedAt'] == stamp, (stamp, again))

    mine = must(PROGRESS, {'h': HOST, 's': SLUG}, s1)['storeCourseProgress']
    theirs = must(PROGRESS, {'h': HOST, 's': SLUG}, s2)['storeCourseProgress']
    c.check('كل طالب بيشوف تقدّمه هو', mine['completion']['completed'] == 0 and theirs['completion']['completed'] == 2,
            (mine['completion'], theirs['completion']))
    c.check('تقدّم الطالبين منفصل', mine['lessons'][0]['watchedSec'] < theirs['completion']['total'] * DURATION,
            (mine['lessons'], theirs['completion']))
    c.check('الطالب الأول لسه ما قفلش حاجة', all(row['completedAt'] is None for row in mine['lessons']), mine['lessons'])

    c.rejects('توكن منصّة أ مايسجّلش تقدّم على منصّة ب',
              beat(s1, HOST_B, SLUG, video_lesson, [(0, 2)], 2))
    c.rejects('توكن منصّة أ مايقراش تقدّم منصّة ب',
              q(PROGRESS, {'h': HOST_B, 's': SLUG}, s1))
    c.rejects('من غير توكن: مرفوض', beat(None, HOST, SLUG, video_lesson, [(0, 2)], 2))

    must('mutation($c: ID!, $p: Boolean!){ publishCourse(course:$c, publish:$p){ success } }',
         {'c': course_id, 'p': False}, token, A)
    c.rejects('كورس اتخفى ← النبضة مرفوضة', beat(s1, HOST, SLUG, video_lesson, [(0, 2)], 2))
finally:
    if course_id:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)
    if media_id:
        q('mutation($id: ID!){ deleteMedia(id:$id){ success } }', {'id': media_id}, token, A)

raise SystemExit(c.done())

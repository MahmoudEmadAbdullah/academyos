import os
import re
import subprocess
import tempfile
import time
import urllib.error
import urllib.request

from lib import API, Checks, bucket_keys, e2e_platform, host_of, must, q, staff_token, student_id, student_token

VIDEO = os.environ.get('VIDEO', os.path.expanduser('~/.cache/academyos-e2e/sample-video.mp4'))
BUCKET = 'my-bucket'
API_ORIGIN = API.rsplit('/graphql', 1)[0]


def fetch(url, data=None, method=None, headers=None):
    url = url.replace('http://localhost:4000', API_ORIGIN)
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    try:
        res = urllib.request.urlopen(req, timeout=60)
        return res.status, {k.lower(): v for k, v in res.headers.items()}, res.read()
    except urllib.error.HTTPError as e:
        return e.code, {k.lower(): v for k, v in e.headers.items()}, e.read()


def code(url):
    status, _, body = fetch(url)
    if os.environ.get('VERBOSE') and status != 200:
        print('   ↳', status, body[:160])
    return status


def stored(prefix):
    return bucket_keys(prefix, BUCKET)


c = Checks()
token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)


def a(query, variables=None):
    return q(query, variables, token, A)


MEDIA = 'media(id:$id){ media { _id status fileUrl durationSec stream { status durationSec heights error } } }'
course_id = media_id = None

BEFORE = {line.split()[-1] for line in stored('private/') if '/media/' in line}

try:
    body = open(VIDEO, 'rb').read()

    data = must('mutation($i: ApiCreateMediaUploadInput!){ createMediaUpload(input:$i){ uploadUrl media { _id } } }',
                {'i': {'filename': 'lesson.mp4', 'mimetype': 'video/mp4', 'sizeInBytes': len(body)}}, token, A)
    upload = data['createMediaUpload']
    media_id = upload['media']['_id']
    c.check('مفتاح الفيديو تحت private/', '/private/platforms/' in upload['uploadUrl'], upload['uploadUrl'][:90])
    c.check('PUT الفيديو', fetch(upload['uploadUrl'], body, 'PUT', {'content-type': 'video/mp4'})[0] == 200)

    must('mutation($i: ApiConfirmMediaUploadInput!){ confirmMediaUpload(input:$i){ success } }', {'i': {'media': media_id}}, token, A)
    media = must(f'query($id: ID!){{ {MEDIA} }}', {'id': media_id}, token, A)['media']['media']
    c.check('بعد التأكيد: بيتغلّف', media['stream'] and media['stream']['status'] == 'PROCESSING', media['stream'])
    c.check('رابط المدرّس للأصل موقّع (مش عام)', 'X-Amz-Signature' in media['fileUrl'], media['fileUrl'][:80])

    started = time.time()
    while time.time() - started < 300:
        media = must(f'query($id: ID!){{ {MEDIA} }}', {'id': media_id}, token, A)['media']['media']
        if media['stream']['status'] != 'PROCESSING':
            break
        time.sleep(2)
    stream = media['stream']
    c.check(f'التغليف خلص ({int(time.time() - started)}s)', stream['status'] == 'READY', stream)
    c.check('جودتين 720 و360 من أصل 720', stream['heights'] == [720, 360], stream['heights'])
    c.check('المدة من الملف (20s)', stream['durationSec'] == 20, stream['durationSec'])
    folder = f'private/platforms/'
    hls = [line for line in stored(folder) if '/hls/' in line]
    c.check('الأجزاء في التخزين', any(line.endswith('.ts') for line in hls), len(hls))
    c.check('المفتاح مش في التخزين', not any('key' in line.split('/hls/')[-1] for line in hls))

    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': 'كورس فيديو e2e'}}, token, A)['createCourse']['course']
    course_id = course['_id']
    lesson_tree = must("""mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id title } } }""",
                       {'i': {'course': course_id, 'title': 'الدرس الأول', 'kind': 'VIDEO'}}, token, A)
    lesson_id = lesson_tree['createLesson']['lessons'][0]['_id']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': lesson_id, 'media': media_id}}, token, A)
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course_id, 'access': 'FREE'}}, token, A)
    must('mutation($c: ID!, $p: Boolean!){ publishCourse(course:$c, publish:$p){ success } }', {'c': course_id, 'p': True}, token, A)

    student = student_token(HOST)
    LESSON = """query($h: String!, $c: String!, $l: ID!){ storeLesson(host:$h, course:$c, lesson:$l){
                  lesson { mediaPending playback { manifestUrl expiresAt watermark } } } }"""
    data, err = q(LESSON, {'h': HOST, 'c': course['slug'], 'l': lesson_id}, student)
    lesson = (data or {}).get('storeLesson', {}).get('lesson', {})
    playback = lesson.get('playback')
    c.check('storeLesson بيرجّع رابط تشغيل', not err and playback and not lesson['mediaPending'], err or lesson)
    c.check('العلامة المائية = رقم الطالب', playback and playback['watermark'].endswith('1012345678'), playback)

    manifest = playback['manifestUrl']
    status, headers, master = fetch(manifest)
    master = master.decode()
    c.check('القايمة الرئيسية', status == 200 and '720p/index.m3u8' in master and '360p/index.m3u8' in master, status)
    c.check('CORS مفتوح للمشغّل', headers.get('access-control-allow-origin') == '*', headers.get('access-control-allow-origin'))
    c.check('القايمة مابتتخزّنش', 'no-store' in headers.get('cache-control', ''), headers.get('cache-control'))

    rendition_url = manifest.rsplit('/', 1)[0] + '/720p/index.m3u8'
    status, _, playlist = fetch(rendition_url)
    playlist = playlist.decode()
    segments = [line for line in playlist.splitlines() if line and not line.startswith('#')]
    key_line = next((line for line in playlist.splitlines() if line.startswith('#EXT-X-KEY')), '')
    c.check('قايمة الجودة', status == 200 and len(segments) >= 3, status)
    c.check('مشفّرة AES-128 والمفتاح على الـendpoint', 'METHOD=AES-128' in key_line and 'URI="../key"' in key_line, key_line)
    c.check('كل جزء برابط موقّع', all('X-Amz-Signature' in s for s in segments), segments[:1])

    key_url = manifest.rsplit('/', 1)[0] + '/key'
    status, headers, key = fetch(key_url)
    c.check('المفتاح ١٦ بايت', status == 200 and len(key) == 16, (status, len(key)))
    c.check('المفتاح no-store', 'no-store' in headers.get('cache-control', ''))

    status, _, segment = fetch(segments[0])
    iv = re.search(r'IV=0x([0-9a-fA-F]+)', key_line).group(1)
    c.check('الجزء الخام مش TS (مشفّر)', status == 200 and segment[:1] != b'\x47', (status, segment[:4]))
    with tempfile.NamedTemporaryFile() as enc:
        enc.write(segment)
        enc.flush()
        plain = subprocess.run(['openssl', 'aes-128-cbc', '-d', '-K', key.hex(), '-iv', iv, '-in', enc.name],
                               capture_output=True).stdout
    c.check('بالمفتاح بيتفك لـMPEG-TS', len(plain) > 188 * 3 and all(plain[i] == 0x47 for i in range(0, 188 * 3, 188)),
            plain[:4])

    broken = manifest.replace('/stream/', '/stream/x')
    c.check('توكن متلاعب بيه ← 403', fetch(broken.rsplit('/', 1)[0] + '/key')[0] == 403)
    c.check('توكن الدخول مش توكن تشغيل', fetch(f'{API_ORIGIN}/v1/stream/{student}/key')[0] == 403)

    pa = student_id(HOST, student)
    SET = 'mutation($i: ApiSetStudentStatusInput!){ setStudentStatus(input:$i){ success } }'
    must(SET, {'i': {'student': pa, 'status': 'SUSPENDED'}}, token, A)
    c.check('طالب اتوقف ← المفتاح مرفوض (نفس التوكن)', code(key_url) in (401, 403))
    c.check('طالب اتوقف ← القايمة مرفوضة', code(manifest) in (401, 403))
    must(SET, {'i': {'student': pa, 'status': 'ACTIVE'}}, token, A)
    c.check('رجع نشط: الرابط القديم لسه مقفول (جلسته اتقفلت)', code(key_url) in (401, 403))

    student = student_token(HOST)
    fresh = q(LESSON, {'h': HOST, 'c': course['slug'], 'l': lesson_id}, student)[0]['storeLesson']['lesson']['playback']
    fresh_key = fresh['manifestUrl'].rsplit('/', 1)[0] + '/key'
    c.check('دخول جديد ← رابط جديد بيشتغل', code(fresh_key) == 200)

    must('mutation($c: ID!, $p: Boolean!){ publishCourse(course:$c, publish:$p){ success } }', {'c': course_id, 'p': False}, token, A)
    c.check('الكورس اتخفى ← المفتاح 403', code(fresh_key) == 403)
finally:
    if course_id:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)
    if media_id:
        q('mutation($id: ID!){ deleteMedia(id:$id){ success } }', {'id': media_id}, token, A)
        time.sleep(1)
        left = [line for line in stored('private/') if '/media/' in line and line.split()[-1] not in BEFORE]
        c.check('الحذف شال الأصل ومجلد HLS', not left, left[:3])

c.done()

import re
import sys
import zlib
import urllib.error
import urllib.parse
import urllib.request

from lib import API, STUDENT2_EMAIL, Checks, e2e_platform, host_of, must, q, staff_token, student_id, student_token

API_ORIGIN = API.rsplit('/graphql', 1)[0]
FILENAME = 'شيت الدرس الأول.pdf'
def make_pdf(pages=2):
    objects = [b'<</Type/Catalog/Pages 2 0 R>>',
               b'<</Type/Pages/Kids[' + b' '.join(b'%d 0 R' % (3 + i) for i in range(pages)) + b']/Count %d>>' % pages]
    objects += [b'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>' for _ in range(pages)]
    out, offsets = b'%PDF-1.4\n', []
    for number, body in enumerate(objects, 1):
        offsets.append(len(out))
        out += b'%d 0 obj' % number + body + b'endobj\n'
    xref = len(out)
    out += b'xref\n0 %d\n0000000000 65535 f \n' % (len(objects) + 1)
    out += b''.join(b'%010d 00000 n \n' % offset for offset in offsets)
    return out + b'trailer<</Size %d/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF\n' % (len(objects) + 1, xref)


def stamps_in(pdf, text):
    needle = text.encode().hex().upper().encode()
    count = 0
    for chunk in re.findall(rb'stream\r?\n(.*?)endstream', pdf, re.S):
        try:
            count += zlib.decompress(chunk.strip(b'\r\n')).count(needle)
        except zlib.error:
            pass
    return count


PDF = make_pdf()
PHONE = '+201012345678'

LESSON = """query($h: String!, $c: String!, $l: ID!){ storeLesson(host:$h, course:$c, lesson:$l){
              lesson { kind mediaPending playback { manifestUrl }
                       download { url expiresAt name mimetype sizeInBytes } } } }"""


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


opener = urllib.request.build_opener(NoRedirect)


def hit(url):
    url = url.replace('http://localhost:4000', API_ORIGIN)
    try:
        res = opener.open(urllib.request.Request(url), timeout=30)
        return res.status, {k.lower(): v for k, v in res.headers.items()}, res.read()
    except urllib.error.HTTPError as e:
        return e.code, {k.lower(): v for k, v in e.headers.items()}, e.read()


def upload(token, platform, name=FILENAME, body=PDF, mimetype='application/pdf'):
    out = must("""mutation($i: ApiCreateMediaUploadInput!){ createMediaUpload(input:$i){
                    uploadUrl media { _id } } }""",
               {'i': {'filename': name, 'mimetype': mimetype, 'sizeInBytes': len(body)}},
               token, platform)['createMediaUpload']
    req = urllib.request.Request(out['uploadUrl'], body, {'content-type': mimetype}, method='PUT')
    urllib.request.urlopen(req, timeout=30)
    must('mutation($i: ApiConfirmMediaUploadInput!){ confirmMediaUpload(input:$i){ success } }',
         {'i': {'media': out['media']['_id']}}, token, platform)
    key = urllib.parse.unquote(urllib.parse.urlparse(out['uploadUrl']).path).split('/', 2)[2]
    return {'_id': out['media']['_id'], 'path': key}


def lesson_for(student, host, slug, lesson):
    return q(LESSON, {'h': host, 'c': slug, 'l': lesson}, student)


c = Checks()
token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)
course_id = None
media_ids = []

try:
    media = upload(token, A)
    media_ids.append(media['_id'])
    c.check('المستند اترفع تحت private/', media['path'].startswith('private/platforms/'), media['path'])

    urls = must('query($id: ID!){ media(id:$id){ media { fileUrl } } }', {'id': media['_id']}, token, A)['media']['media']
    c.check('المدرّس بياخد رابطًا موقّعًا في المكتبة', 'X-Amz-Signature' in urls['fileUrl'], urls)

    course = must('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                  {'i': {'title': 'كورس ملفات e2e'}}, token, A)['createCourse']['course']
    course_id, SLUG = course['_id'], course['slug']
    lesson = must('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                  {'i': {'course': course_id, 'title': 'شيت', 'kind': 'FILE'}}, token, A)['createLesson']['lessons'][0]['_id']
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': lesson, 'media': media['_id']}}, token, A)
    must('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
         {'i': {'course': course_id, 'access': 'PAID'}}, token, A)
    must('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course_id}, token, A)

    s1 = student_token(HOST)
    c.rejects('طالب من غير وصول مابياخدش الدرس', lesson_for(s1, HOST, SLUG, lesson))

    grant = must('mutation($i: ApiGrantAccessInput!){ grantAccess(input:$i){ entitlement { _id } } }',
                 {'i': {'student': student_id(HOST, s1), 'scope': 'COURSE', 'course': course_id}},
                 token, A)['grantAccess']['entitlement']['_id']

    data, err = lesson_for(s1, HOST, SLUG, lesson)
    content = (data or {}).get('storeLesson', {}).get('lesson') or {}
    download = content.get('download')
    c.check('درس الملف بيرجّع download', not err and download, err or content)
    c.check('ومش معلّق ولا ليه تشغيل فيديو', content.get('mediaPending') is False and content.get('playback') is None, content)
    c.check('الاسم اسم المدرّس مش مفتاح التخزين', download and download['name'] == FILENAME, download)
    c.check('النوع والحجم صح', download and download['mimetype'] == 'application/pdf' and download['sizeInBytes'] == len(PDF), download)
    c.check('الرابط على الـAPI مش على التخزين',
            download and '/v1/files/' in download['url'] and 'X-Amz' not in download['url'] and 'private/' not in download['url'],
            download)

    status, headers, body = hit(download['url'])
    c.check('فتح الرابط = الملف نفسه (200) مش تحويل لرابط تخزين', status == 200 and 'location' not in headers, (status, headers.get('location')))
    c.check('بنوع PDF ومابيتخزّنش', headers.get('content-type') == 'application/pdf' and 'no-store' in headers.get('cache-control', ''), headers)
    c.check('ملف PDF سليم ومختلف عن الأصل', body.startswith(b'%PDF') and body != PDF, len(body))
    c.check('الأصل مافيهوش الرقم', stamps_in(PDF, PHONE) == 0)
    stamps = stamps_in(body, PHONE)
    c.check(f'رقم الطالب مطبوع على الصفحتين — شبكة مش علامة واحدة ({stamps} مرّة)', stamps >= 10, stamps)
    c.check('من غير اسم ملف جاهز للحفظ', 'filename' not in headers.get('content-disposition', ''), headers.get('content-disposition'))

    s2 = student_token(HOST, email=STUDENT2_EMAIL, phone='01155556666')
    grant2 = must('mutation($i: ApiGrantAccessInput!){ grantAccess(input:$i){ entitlement { _id } } }',
                  {'i': {'student': student_id(HOST, s2), 'scope': 'COURSE', 'course': course_id}},
                  token, A)['grantAccess']['entitlement']['_id']
    theirs = hit(must(LESSON, {'h': HOST, 'c': SLUG, 'l': lesson}, s2)['storeLesson']['lesson']['download']['url'])[2]
    c.check('كل طالب نسخته برقمه: نسخة التاني مافيهاش رقم الأول',
            stamps_in(theirs, '+201155556666') >= 10 and stamps_in(theirs, PHONE) == 0,
            (stamps_in(theirs, '+201155556666'), stamps_in(theirs, PHONE)))
    must('mutation($e: ID!){ revokeAccess(entitlement:$e){ success } }', {'e': grant2}, token, A)

    file_token = download['url'].rsplit('/', 1)[1]
    c.check('توكن بايظ مرفوض (403)', hit(f'{API_ORIGIN}/v1/files/not-a-token')[0] == 403)
    c.check('توكن متعدَّل مرفوض (403)', hit(f'{API_ORIGIN}/v1/files/{file_token[:-3]}abc')[0] == 403)
    c.check('توكن الملف مايفتحش مسار الفيديو (403)',
            hit(f'{API_ORIGIN}/v1/stream/{file_token}/master.m3u8')[0] == 403)

    c.rejects('طالب تاني اتشال وصوله مابياخدش رابطًا', lesson_for(s2, HOST, SLUG, lesson))

    other = upload(token, A, name='نسخة تانية.pdf', body=make_pdf(3))
    media_ids.append(other['_id'])
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': lesson, 'media': other['_id']}}, token, A)
    c.check('الرابط القديم وقف بعد تبديل الملف (403)', hit(download['url'])[0] == 403)

    fresh = must(LESSON, {'h': HOST, 'c': SLUG, 'l': lesson}, s1)['storeLesson']['lesson']['download']
    status, headers, body = hit(fresh['url'])
    c.check('الرابط الجديد شغّال وعلى الملف الجديد', status == 200 and fresh['name'] == 'نسخة تانية.pdf', (status, fresh))

    broken = upload(token, A, name='تالف.pdf', body=b'%PDF-1.4 not really a pdf')
    media_ids.append(broken['_id'])
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': lesson, 'media': broken['_id']}}, token, A)
    bad = must(LESSON, {'h': HOST, 'c': SLUG, 'l': lesson}, s1)['storeLesson']['lesson']['download']
    status, _, body = hit(bad['url'])
    c.check('PDF تالف: مرفوض (422) مش بيتبعت خام', status == 422 and not body.startswith(b'%PDF'), (status, body[:60]))

    note = upload(token, A, name='ملاحظات.txt', body='ملاحظات الدرس'.encode(), mimetype='text/plain')
    media_ids.append(note['_id'])
    must('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
         {'i': {'lesson': lesson, 'media': note['_id']}}, token, A)
    fresh = must(LESSON, {'h': HOST, 'c': SLUG, 'l': lesson}, s1)['storeLesson']['lesson']['download']
    status, headers, _ = hit(fresh['url'])
    location = headers.get('location', '')
    params = urllib.parse.parse_qs(urllib.parse.urlparse(location).query)
    c.check('ملف نصّي: تحويل 302 لرابط موقّع عمره دقيقة',
            status == 302 and 'X-Amz-Signature' in location and params.get('X-Amz-Expires') == ['60'], (status, location[:100]))
    c.check('بالاسم العربي', urllib.parse.quote('ملاحظات.txt') in params.get('response-content-disposition', [''])[0])

    must('mutation($e: ID!){ revokeAccess(entitlement:$e){ success } }', {'e': grant}, token, A)
    c.check('الرابط وقف بعد إلغاء الوصول (403)', hit(fresh['url'])[0] == 403)
    c.rejects('والدرس نفسه اتقفل', lesson_for(s1, HOST, SLUG, lesson))

finally:
    if course_id:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)
    for media_id in media_ids:
        q('mutation($id: ID!){ deleteMedia(id:$id){ media { _id } } }', {'id': media_id}, token, A)

sys.exit(c.done())

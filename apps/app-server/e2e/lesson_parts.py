import json
import os
import secrets
import sys
import urllib.error
import urllib.request

from lib import Checks, must, q, staff_token, student_token

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.teachers-seed.json')
if not os.path.exists(STATE):
    sys.exit('شغّل teachers_seed.py setup الأول')
seed = json.load(open(STATE, encoding='utf-8'))

c = Checks()
owner = staff_token()
A = seed['platform']
HOST = seed['host']
RUN = secrets.token_hex(3)
COURSE = seed['courses']['phy3']
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)
created = {'lesson': None, 'media': []}

UPDATE = 'mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ lesson { _id kind ready attachments { media title } } } }'
STORE = """query($h: String!, $c: String!, $l: ID!){ storeLesson(host:$h, course:$c, lesson:$l){
  lesson { kind attachments { id name mimetype url } } } }"""


def pdf(text):
    stream = f'BT /F1 18 Tf 72 720 Td ({text}) Tj ET'.encode()
    objs = [
        b'<< /Type /Catalog /Pages 2 0 R >>',
        b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
        b'<< /Length ' + str(len(stream)).encode() + b' >>\nstream\n' + stream + b'\nendstream',
        b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ]
    out, offsets = b'%PDF-1.4\n', []
    for i, obj in enumerate(objs, 1):
        offsets.append(len(out))
        out += f'{i} 0 obj\n'.encode() + obj + b'\nendobj\n'
    xref = len(out)
    out += f'xref\n0 {len(objs) + 1}\n0000000000 65535 f \n'.encode()
    out += b''.join(f'{o:010d} 00000 n \n'.encode() for o in offsets)
    out += f'trailer << /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF'.encode()
    return out


def upload(name):
    body = pdf(name)
    up = am('mutation($i: ApiCreateMediaUploadInput!){ createMediaUpload(input:$i){ uploadUrl media { _id } } }',
            {'i': {'filename': f'{name}.pdf', 'mimetype': 'application/pdf', 'sizeInBytes': len(body)}})['createMediaUpload']
    urllib.request.urlopen(urllib.request.Request(up['uploadUrl'], data=body, method='PUT', headers={'content-type': 'application/pdf'}), timeout=60)
    am('mutation($i: ApiConfirmMediaUploadInput!){ confirmMediaUpload(input:$i){ success } }', {'i': {'media': up['media']['_id']}})
    created['media'].append(up['media']['_id'])
    return up['media']['_id']


def status(url):
    origin = os.environ.get('API', 'http://localhost:4000/graphql').rsplit('/graphql', 1)[0]
    url = origin + '/' + url.split('/', 3)[3]
    try:
        with urllib.request.urlopen(url, timeout=60) as res:
            return res.status, res.headers.get('content-type', '')
    except urllib.error.HTTPError as error:
        return error.code, ''


try:
    title = f'درس بأجزاء {RUN}'
    outline = am('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id title kind ready } } }',
                 {'i': {'course': COURSE['_id'], 'title': title, 'kind': 'TEXT'}})['createLesson']['lessons']
    lesson = next(row for row in outline if row['title'] == title)
    created['lesson'] = lesson['_id']
    c.check('درس جديد من غير محتوى مش جاهز', lesson['ready'] is False, lesson)

    notes, summary = upload(f'notes-{RUN}'), upload(f'summary-{RUN}')
    saved = am(UPDATE, {'i': {'lesson': lesson['_id'], 'attachments': [notes, summary, notes]}})['updateLesson']['lesson']
    c.check('الملفات بتخلّي الدرس جاهز من غير فيديو', saved['ready'] is True and saved['kind'] == 'TEXT', saved)
    c.check('المكرّر بيتشال والترتيب بيتحفظ', [row['media'] for row in saved['attachments']] == [notes, summary], saved['attachments'])
    saved = am(UPDATE, {'i': {'lesson': lesson['_id'], 'attachments': [summary, notes]}})['updateLesson']['lesson']
    c.check('إعادة الترتيب', [row['media'] for row in saved['attachments']] == [summary, notes])
    c.rejects('مستند مكان الفيديو مرفوض', a(UPDATE, {'i': {'lesson': lesson['_id'], 'media': notes}}))

    s1 = student_token(HOST, phone=None, email=seed['students']['s1']['email'])
    files = must(STORE, {'h': HOST, 'c': COURSE['slug'], 'l': lesson['_id']}, s1)['storeLesson']['lesson']['attachments']
    c.check('الطالب بيشوف ملفات الدرس بترتيبها', [row['name'] for row in files] == [f'summary-{RUN}.pdf', f'notes-{RUN}.pdf'], files)
    code, kind = status(files[1]['url'])
    c.check('ملف الدرس بيتفتح للطالب (PDF مختوم)', code == 200 and 'pdf' in kind, (code, kind))

    am(UPDATE, {'i': {'lesson': lesson['_id'], 'attachments': [summary]}})
    code, _ = status(files[1]['url'])
    c.check('ملف اتشال من الدرس: رابطه القديم بيترفض', code in (401, 403), code)
finally:
    if created['lesson']:
        a('mutation($l: ID!){ deleteLesson(lesson:$l){ success } }', {'l': created['lesson']})
    for media in created['media']:
        a('mutation($id: ID!){ deleteMedia(id:$id){ success } }', {'id': media})

sys.exit(c.done())

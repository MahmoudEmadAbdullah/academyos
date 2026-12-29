import json
import struct
import subprocess
import time
import urllib.error
import urllib.request
import zlib

from lib import Checks, E2E_SUBDOMAIN, bucket_has, bucket_policy, q, staff_token

BUCKET = 'my-bucket'
DASHBOARD = 'http://localhost:3000'


def png(width, height):
    rows = b''.join(
        b'\x00' + b''.join(bytes((x * 255 // width, y * 255 // height, 160)) for x in range(width))
        for y in range(height)
    )

    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xFFFFFFFF)

    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(rows, 6)) + chunk(b'IEND', b''))


def http(method, url, data=None, headers=None):
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    try:
        res = urllib.request.urlopen(req, timeout=30)
        return res.status, dict(res.headers), res.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


def stored(key):
    return bucket_has(key, BUCKET)


MEDIA = 'fragment M on ApiMedia { _id status file mimetype width height fileUrl previewUrl variants { width height url } }'
CREATE = 'mutation($i: ApiCreateMediaUploadInput!){ createMediaUpload(input:$i){ uploadUrl expiresInSec media { ...M } } } ' + MEDIA
CONFIRM = 'mutation($i: ApiConfirmMediaUploadInput!){ confirmMediaUpload(input:$i){ media { ...M } } } ' + MEDIA
GET = 'query($id: ID!){ media(id:$id){ media { ...M } } } ' + MEDIA
DELETE = 'mutation($id: ID!){ deleteMedia(id:$id){ media { _id } } }'

c = Checks()
token = staff_token()
created = []


def call(query, variables):
    return q(query, variables, token, E2E_SUBDOMAIN)


def upload(name, body, mimetype):
    data, err = call(CREATE, {'i': {'filename': name, 'mimetype': mimetype, 'sizeInBytes': len(body)}})
    if err:
        raise AssertionError(err)
    intent = data['createMediaUpload']
    created.append(intent['media']['_id'])
    status, _, _ = http('PUT', intent['uploadUrl'], body, {'content-type': mimetype, 'origin': DASHBOARD})
    return intent, status


def wait_variants(media_id, seconds=40):
    for _ in range(seconds * 2):
        media = call(GET, {'id': media_id})[0]['media']['media']
        if media['variants']:
            return media
        time.sleep(0.5)
    return media


def key_of(url):
    return url.split(f'/{BUCKET}/', 1)[1]


try:
    big = png(2000, 1200)
    intent, put = upload('logo.html', big, 'image/png')
    media = intent['media']
    key = key_of(media['fileUrl'])
    c.check('المسار تحت public/platforms/<id>/media', key.startswith('public/platforms/') and '/media/' in key, key)
    c.check('الامتداد من النوع مش من الاسم (logo.html ← .png)', key.endswith('.png'), key)
    c.check('مفيش scid:// في المسار', 'scid' not in key, key)
    c.check('PUT من الداشبورد على الرابط الموقّع', put == 200, put)

    confirmed, err = call(CONFIRM, {'i': {'media': media['_id'], 'width': 10, 'height': 10}})
    c.check('التأكيد ← READY', not err and confirmed['confirmMediaUpload']['media']['status'] == 'READY', err)

    processed = wait_variants(media['_id'])
    widths = [v['width'] for v in processed['variants']]
    c.check('نسخ 320 · 768 · 1600 من صورة 2000', widths == [320, 768, 1600], widths)
    c.check('الأبعاد الحقيقية بدل اللي المتصفّح قالها (10×10)',
            (processed['width'], processed['height']) == (2000, 1200), (processed['width'], processed['height']))
    c.check('النسبة محفوظة (768 ← 461)', processed['variants'][1]['height'] == 461, processed['variants'][1])
    c.check('previewUrl = أصغر نسخة', processed['previewUrl'] == processed['variants'][0]['url'], processed['previewUrl'])

    status, headers, body = http('GET', processed['variants'][0]['url'])
    c.check('النسخة بتتقري من غير توكن', status == 200, status)
    c.check('النسخة webp فعلًا', body[:4] == b'RIFF' and body[8:12] == b'WEBP', body[:12])
    c.check('كاش immutable على النسخ', 'immutable' in headers.get('Cache-Control', headers.get('cache-control', '')), headers)
    c.check('النسخة أصغر بكتير من الأصل', len(body) < len(big) / 4, (len(body), len(big)))
    c.check('الأصل نفسه بيتقري', http('GET', processed['fileUrl'])[0] == 200)

    small_intent, _ = upload('icon.png', png(200, 100), 'image/png')
    call(CONFIRM, {'i': {'media': small_intent['media']['_id']}})
    small = wait_variants(small_intent['media']['_id'])
    c.check('صورة 200 ← نسخة واحدة 200 (مفيش تكبير)', [v['width'] for v in small['variants']] == [200], small['variants'])

    c.rejects('نوع مش مدعوم (text/html)', call(CREATE, {'i': {'filename': 'x.html', 'mimetype': 'text/html', 'sizeInBytes': 10}}))
    c.rejects('صورة أكبر من 10MB', call(CREATE, {'i': {'filename': 'x.png', 'mimetype': 'image/png', 'sizeInBytes': 11 * 1024 * 1024}}))

    pending = call(CREATE, {'i': {'filename': 'never.png', 'mimetype': 'image/png', 'sizeInBytes': 500}})[0]['createMediaUpload']
    created.append(pending['media']['_id'])
    c.rejects('تأكيد قبل الرفع', call(CONFIRM, {'i': {'media': pending['media']['_id']}}))
    http('PUT', pending['uploadUrl'], b'x' * 900, {'content-type': 'image/png', 'origin': DASHBOARD})
    c.rejects('حجم غير المُعلن ← التأكيد بيرفض', call(CONFIRM, {'i': {'media': pending['media']['_id']}}))
    http('PUT', pending['uploadUrl'], b'x' * 500, {'content-type': 'text/html', 'origin': DASHBOARD})
    c.rejects('نوع غير المُعلن ← التأكيد بيرفض', call(CONFIRM, {'i': {'media': pending['media']['_id']}}))

    def preflight(origin):
        return http('OPTIONS', intent['uploadUrl'], None, {
            'origin': origin, 'access-control-request-method': 'PUT', 'access-control-request-headers': 'content-type'})

    allowed = preflight(DASHBOARD)[1]
    c.check('CORS بيسمح بالرفع من الداشبورد', allowed.get('Access-Control-Allow-Origin', allowed.get('access-control-allow-origin')) in (DASHBOARD, '*'), allowed)
    denied = preflight('https://evil.example')[1]
    origin = '/'.join(intent['uploadUrl'].split('/')[:3])
    if http('GET', f'{origin}/minio/health/live', None, {})[0] == 200:
        print('➖ CORS لكل origin: متخطّى على MinIO (إعداد على مستوى السيرفر)')
    else:
        c.check('CORS مابيسمحش بالرفع من origin غريب',
                (denied.get('Access-Control-Allow-Origin') or denied.get('access-control-allow-origin')) is None, denied)

    policy = bucket_policy(BUCKET)
    resources = [r for st in policy['Statement'] if st['Effect'] == 'Allow' for r in
                 (st['Resource'] if isinstance(st['Resource'], list) else [st['Resource']])]
    c.check('السياسة بتفتح public/* بس', resources == [f'arn:aws:s3:::{BUCKET}/public/*'], resources)

    keys = [key] + [key_of(v['url']) for v in processed['variants']]
    c.check('قبل الحذف: الأصل والنسخ في الـbucket', all(stored(k) for k in keys))
    call(DELETE, {'id': media['_id']})
    created.remove(media['_id'])
    c.check('بعد الحذف: الأصل والنسخ اتشالوا', not any(stored(k) for k in keys), [k for k in keys if stored(k)])
finally:
    for media_id in created:
        call(DELETE, {'id': media_id})

c.done()

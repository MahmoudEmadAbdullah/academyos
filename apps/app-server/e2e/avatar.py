import sys
import time
import urllib.error
import urllib.request

from lib import RECEIPT_PNG, Checks, bucket_has, q, must, staff_token, e2e_platform, host_of, student_token

c = Checks()
token = staff_token()

CREATE = 'mutation($i: ApiCreateAvatarUploadInput!){ createAvatarUpload(input:$i){ uploadUrl key expiresInSec } }'
CONFIRM = 'mutation($i: ApiConfirmAvatarUploadInput!){ confirmAvatarUpload(input:$i){ success user { _id avatar avatarUrl } } }'
ME = 'query{ me { user { _id avatar avatarUrl } } }'


def put(url, body, mimetype):
    req = urllib.request.Request(url, data=body, method='PUT', headers={'content-type': mimetype})
    try:
        return urllib.request.urlopen(req, timeout=30).status
    except urllib.error.HTTPError as e:
        return e.code


def get(url):
    try:
        res = urllib.request.urlopen(url, timeout=30)
        return res.status, res.read()
    except urllib.error.HTTPError as e:
        return e.code, b''


def upload(body=RECEIPT_PNG, mimetype='image/png'):
    slot = must(CREATE, {'i': {'mimetype': mimetype, 'sizeInBytes': len(body)}}, token)['createAvatarUpload']
    return slot, put(slot['uploadUrl'], body, mimetype)


me = must(ME, None, token)['me']['user']
USER = me['_id']

c.rejects('من غير جلسة مرفوض', q(CREATE, {'i': {'mimetype': 'image/png', 'sizeInBytes': 100}}))
c.rejects('نوع غير الصور مرفوض (PDF)', q(CREATE, {'i': {'mimetype': 'application/pdf', 'sizeInBytes': 100}}, token))
c.rejects('SVG مرفوض', q(CREATE, {'i': {'mimetype': 'image/svg+xml', 'sizeInBytes': 100}}, token))
c.rejects('أكبر من ٥ ميجا مرفوض', q(CREATE, {'i': {'mimetype': 'image/png', 'sizeInBytes': 5 * 1024 * 1024 + 1}}, token))
student = student_token(host_of(e2e_platform(token)))
c.rejects('توكن طالب مايرفعش صورة موظّف', q(CREATE, {'i': {'mimetype': 'image/png', 'sizeInBytes': 100}}, student))

slot, status = upload()
key = slot['key']
c.check('المفتاح تحت مجلد المستخدم نفسه في public', key.startswith(f'public/users/{USER}/avatar/') and key.endswith('.png'), key)
c.check('الرفع على الرابط الموقّع نجح', status == 200, status)

c.check('قبل التأكيد: الصورة لسه القديمة', must(ME, None, token)['me']['user']['avatar'] == me['avatar'])
data, err = q(CONFIRM, {'i': {'key': key}}, token)
user = (data or {}).get('confirmAvatarUpload', {}).get('user') or {}
c.check('التأكيد رجّع المستخدم بالصورة الجديدة', not err and user.get('avatar') == key.rsplit('/', 1)[1], err or user)
c.check('المخزَّن اسم الملف بس — مش مسار ولا رابط', '/' not in (user.get('avatar') or '/'), user.get('avatar'))
c.check('avatarUrl بيشاور على نفس الملف', (user.get('avatarUrl') or '').endswith(key), user.get('avatarUrl'))
status, body = get(user.get('avatarUrl') or 'http://invalid.invalid')
c.check('والرابط بيرجّع نفس الصورة من غير توكن', status == 200 and body == RECEIPT_PNG, status)
again = must(ME, None, token)['me']['user']
c.check('`me` بترجّع نفس الصورة بعد كده', again['avatar'] == user.get('avatar') and again['avatarUrl'] == user.get('avatarUrl'), again)

pending = must(CREATE, {'i': {'mimetype': 'image/png', 'sizeInBytes': len(RECEIPT_PNG)}}, token)['createAvatarUpload']
c.rejects('رابط ماترفعش عليه ← التأكيد مرفوض', q(CONFIRM, {'i': {'key': pending['key']}}, token))
foreign = key.replace(USER, '0' * 24)
c.rejects('مفتاح تحت مجلد مستخدم تاني مرفوض', q(CONFIRM, {'i': {'key': foreign}}, token))
c.rejects('مفتاح برّه مجلد الصور مرفوض', q(CONFIRM, {'i': {'key': f'public/platforms/x/media/{key.rsplit("/", 1)[1]}'}}, token))
c.rejects('مسار بيطلع لفوق مرفوض', q(CONFIRM, {'i': {'key': f'public/users/{USER}/avatar/../../x.png'}}, token))
c.check('بعد كل الرفض: الصورة زي ما هي', must(ME, None, token)['me']['user']['avatar'] == user.get('avatar'))

slot2, status = upload(RECEIPT_PNG + b'\x00', 'image/png')
c.check('رفع صورة تانية', status == 200, status)
must(CONFIRM, {'i': {'key': slot2['key']}}, token)
c.check('الصورة اتبدّلت', must(ME, None, token)['me']['user']['avatar'] == slot2['key'].rsplit('/', 1)[1])
time.sleep(2)
c.check('الجديدة في التخزين', bucket_has(slot2['key']))
c.check('والقديمة اتمسحت', not bucket_has(key), key)

sys.exit(c.done())

import json
import os
import subprocess
import urllib.error
import urllib.request

API = os.environ.get('API', 'http://localhost:4000/graphql')
MAIN_DOMAIN = os.environ.get('MAIN_DOMAIN', 'academyos.example')
HERE = os.path.dirname(os.path.abspath(__file__))

STAFF_EMAIL = 'e2e-staff@example.com'
STAFF_PASSWORD = 'e2e-Pass-2026'
STUDENT_EMAIL = 'e2e-student@example.com'
E2E_SUBDOMAIN = 'e2e-courses'
CONTEXT = {'deviceId': 'e2e'}


_E2E_INSTRUCTOR = {}


def _course_instructor(token, platform):
    key = (token, platform)
    if key not in _E2E_INSTRUCTOR:
        data, err = q('{ platformInstructors { instructors { _id } } }', None, token, platform)
        rows = (data or {}).get('platformInstructors', {}).get('instructors') if not err else None
        found = rows[0]['_id'] if rows else None
        if found is None and not err:
            data, err = q('mutation($i: ApiSaveInstructorInput!){ saveInstructor(input:$i){ instructor { _id } } }',
                          {'i': {'name': 'مدرّس e2e', 'title': None, 'bio': None, 'photo': None, 'subjects': [], 'visible': True}},
                          token, platform)
            found = None if err else data['saveInstructor']['instructor']['_id']
        _E2E_INSTRUCTOR[key] = found
    return _E2E_INSTRUCTOR[key]


def q(query, variables=None, token=None, platform=None):
    if 'createCourse(input' in query and variables and isinstance(variables.get('i'), dict) \
            and 'instructor' not in variables['i'] and token and platform:
        instructor = _course_instructor(token, platform)
        if instructor:
            variables = {**variables, 'i': {**variables['i'], 'instructor': instructor}}
    headers = {'content-type': 'application/json'}
    if token:
        headers['authorization'] = f'Bearer {token}'
    if platform:
        headers['x-platform'] = platform
    req = urllib.request.Request(
        API, json.dumps({'query': query, 'variables': variables or {}}).encode(), headers
    )
    try:
        body = json.loads(urllib.request.urlopen(req).read())
    except urllib.error.HTTPError as e:
        body = json.loads(e.read())
    errors = body.get('errors')
    return body.get('data'), (errors[0]['message'] if errors else None)


def must(query, variables=None, token=None, platform=None):
    data, err = q(query, variables, token, platform)
    if err:
        raise AssertionError(f'{err}\n{query.strip()[:120]}')
    return data


class Checks:
    def __init__(self):
        self.failed = 0

    def check(self, name, ok, detail=''):
        self.failed += not ok
        print(('✅' if ok else '❌'), name, '' if ok else detail)

    def rejects(self, name, result):
        self.check(name, result[1] is not None, f'اتقبل: {result[0]}')
        if result[1] and os.environ.get('VERBOSE'):
            print('   ↳', result[1])

    def done(self):
        print('\nفشل', self.failed) if self.failed else print('\nكله سليم')
        return 1 if self.failed else 0


def otp_code(key):
    return subprocess.run(
        ['node', os.path.join(HERE, 'otp-code.cjs'), key], capture_output=True, text=True
    ).stdout.strip()


def staff_token():
    login = """mutation($i: ApiLoginInput!){ login(input:$i){ tokens { accessToken } } }"""
    data, err = q(login, {'i': {'type': 'EMAIL', 'identifier': STAFF_EMAIL,
                                'password': STAFF_PASSWORD, 'context': CONTEXT}})
    if not err:
        return data['login']['tokens']['accessToken']

    challenge = must('mutation($i: ApiCheckIdentifierInput!){ checkIdentifier(input:$i){ token } }',
                     {'i': {'type': 'EMAIL', 'identifier': STAFF_EMAIL}})['checkIdentifier']['token']
    verified = must('mutation($i: ApiVerifyOtpInput!){ verifyOtp(input:$i){ token } }',
                    {'i': {'token': challenge, 'otp': otp_code(STAFF_EMAIL)}})['verifyOtp']['token']
    data = must("""mutation($i: ApiRegisterInput!){ register(input:$i){ tokens { accessToken } } }""",
                {'i': {'token': verified, 'fullname': 'E2E Staff', 'password': STAFF_PASSWORD,
                       'gender': 'MALE', 'dateOfBirth': '1995-01-01', 'context': CONTEXT}})
    return data['register']['tokens']['accessToken']


def email_staff(email, name):
    data, err = q('mutation($i: ApiLoginInput!){ login(input:$i){ tokens { accessToken } } }',
                  {'i': {'type': 'EMAIL', 'identifier': email, 'password': STAFF_PASSWORD, 'context': CONTEXT}})
    if not err:
        return data['login']['tokens']['accessToken']
    challenge = must('mutation($i: ApiCheckIdentifierInput!){ checkIdentifier(input:$i){ token } }',
                     {'i': {'type': 'EMAIL', 'identifier': email}})['checkIdentifier']['token']
    verified = must('mutation($i: ApiVerifyOtpInput!){ verifyOtp(input:$i){ token } }',
                    {'i': {'token': challenge, 'otp': otp_code(email)}})['verifyOtp']['token']
    return must('mutation($i: ApiRegisterInput!){ register(input:$i){ tokens { accessToken } } }',
                {'i': {'token': verified, 'fullname': name, 'password': STAFF_PASSWORD, 'gender': 'MALE',
                       'dateOfBirth': '1995-01-01', 'context': CONTEXT}})['register']['tokens']['accessToken']


def e2e_platform(token):
    data = must('query{ myPlatforms { data { subdomain } } }', token=token)
    if any(p['subdomain'] == E2E_SUBDOMAIN for p in data['myPlatforms']['data']):
        return E2E_SUBDOMAIN
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }',
         {'i': {'name': 'E2E Courses', 'subdomain': E2E_SUBDOMAIN}}, token)
    return E2E_SUBDOMAIN


def host_of(subdomain):
    return f'{subdomain}.{MAIN_DOMAIN}'


STUDENT2_EMAIL = 'e2e-student2@example.com'


def student_token(host, phone='01012345678', email=STUDENT_EMAIL):
    otp_id = must('mutation($i: ApiStartStudentAuthInput!){ startStudentAuth(input:$i){ otpId } }',
                  {'i': {'host': host, 'email': email}})['startStudentAuth']['otpId']
    token = must("""mutation($i: ApiCompleteStudentAuthInput!){ completeStudentAuth(input:$i){
                      tokens { accessToken } } }""",
                 {'i': {'host': host, 'otpId': otp_id, 'code': otp_code(otp_id),
                        'context': CONTEXT}})['completeStudentAuth']['tokens']['accessToken']
    if phone:
        must('mutation($i: ApiUpdateStudentPhoneInput!){ updateStudentPhone(input:$i){ success } }',
             {'i': {'host': host, 'phone': phone}}, token)
    return token


def student_id(host, token):
    return must('query($h: String!){ studentMe(host:$h){ student { _id } } }', {'h': host}, token)['studentMe']['student']['_id']


def _mc(*args):
    subprocess.run(['docker', 'exec', 'minio', 'mc', 'alias', 'set', 'local', 'http://127.0.0.1:9000',
                    os.environ.get('AWS_ACCESS_KEY_ID', 'test'), os.environ.get('AWS_SECRET_ACCESS_KEY', 'testtest')],
                   capture_output=True)
    return subprocess.run(['docker', 'exec', 'minio', 'mc', *args], capture_output=True, text=True)


def bucket_keys(prefix, bucket='my-bucket'):
    out = _mc('ls', '--recursive', '--json', f'local/{bucket}/').stdout
    keys = [json.loads(line).get('key') for line in out.splitlines() if line.strip().startswith('{')]
    return [key for key in keys if key and key.startswith(prefix)]


def bucket_has(key, bucket='my-bucket'):
    return _mc('stat', f'local/{bucket}/{key}').returncode == 0


def bucket_policy(bucket='my-bucket'):
    return json.loads(_mc('anonymous', 'get-json', f'local/{bucket}').stdout)


RECEIPT_PNG = bytes.fromhex(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489'
    '0000000d49444154789c6360000002000001e221bc330000000049454e44ae426082')


def upload_receipt(student, host, code, body=RECEIPT_PNG, mimetype='image/png'):
    out = must("""mutation($i: ApiCreatePaymentProofUploadInput!){ createPaymentProofUpload(input:$i){
                    uploadUrl receiptKey } }""",
               {'i': {'host': host, 'code': code, 'mimetype': mimetype, 'sizeInBytes': len(body)}},
               student)['createPaymentProofUpload']
    urllib.request.urlopen(urllib.request.Request(out['uploadUrl'], body, {'content-type': mimetype}, method='PUT'),
                           timeout=30)
    return out['receiptKey']

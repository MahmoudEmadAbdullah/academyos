import json
import os
import subprocess
import sys
import urllib.request

API = os.environ.get('API', 'http://localhost:4000/graphql')
HOST = 'sf-demo.academyos.example'
OTHER_HOST = 'abogabel.academyos.example'
EMAIL = 'e2e-phone@example.com'
HERE = os.path.dirname(os.path.abspath(__file__))

STUDENT = 'student { _id phone email }'


def q(query, variables=None, token=None):
    headers = {'content-type': 'application/json'}
    if token:
        headers['authorization'] = f'Bearer {token}'
    req = urllib.request.Request(
        API, json.dumps({'query': query, 'variables': variables or {}}).encode(), headers
    )
    try:
        body = json.loads(urllib.request.urlopen(req).read())
    except urllib.error.HTTPError as e:
        body = json.loads(e.read())
    errors = body.get('errors')
    return body.get('data'), (errors[0]['message'] if errors else None)


failed = 0


def check(name, ok, detail=''):
    global failed
    failed += not ok
    print(('✅' if ok else '❌'), name, '' if ok else detail)


def login(host):
    data, err = q(
        'mutation($i: ApiStartStudentAuthInput!){ startStudentAuth(input:$i){ otpId } }',
        {'i': {'host': host, 'email': EMAIL}},
    )
    assert not err, err
    otp_id = data['startStudentAuth']['otpId']
    code = subprocess.run(
        ['node', os.path.join(HERE, 'otp-code.cjs'), otp_id], capture_output=True, text=True
    ).stdout.strip()
    data, err = q(
        'mutation($i: ApiCompleteStudentAuthInput!){ completeStudentAuth(input:$i){ '
        + STUDENT + ' tokens { accessToken } } }',
        {'i': {'host': host, 'otpId': otp_id, 'code': code, 'context': {'deviceId': 'e2e'}}},
    )
    assert not err, err
    return data['completeStudentAuth']


UPDATE = 'mutation($i: ApiUpdateStudentPhoneInput!){ updateStudentPhone(input:$i){ ' + STUDENT + ' } }'

_, err = q(UPDATE, {'i': {'host': HOST, 'phone': '01012345678'}})
check('مرفوض من غير جلسة', err is not None)

auth = login(HOST)
token = auth['tokens']['accessToken']
check('completeStudentAuth فيه phone', 'phone' in auth['student'])

_, err = q(UPDATE, {'i': {'host': HOST, 'phone': '123'}}, token)
check('رقم غلط مرفوض', err is not None)

data, err = q(UPDATE, {'i': {'host': HOST, 'phone': '010 1234 5678'}}, token)
got = (data or {}).get('updateStudentPhone', {}).get('student', {}).get('phone')
check('محلّي بيتخزّن E.164', got == '+201012345678', f'{got} {err}')

data, err = q(UPDATE, {'i': {'host': HOST, 'phone': '٠١١٢٣٤٥٦٧٨٩'}}, token)
got = (data or {}).get('updateStudentPhone', {}).get('student', {}).get('phone')
check('أرقام عربي بتتقبل', got == '+201123456789', f'{got} {err}')

data, err = q('query($h:String!){ studentMe(host:$h){ ' + STUDENT + ' } }', {'h': HOST}, token)
got = (data or {}).get('studentMe', {}).get('student', {}).get('phone')
check('studentMe بيرجّع الرقم', got == '+201123456789', f'{got} {err}')

_, err = q(UPDATE, {'i': {'host': OTHER_HOST, 'phone': '01099999999'}}, token)
check('توكن منصّة مرفوض على منصّة تانية', err is not None)

print('\nفشل' if failed else '\nكله سليم', failed or '')
sys.exit(1 if failed else 0)

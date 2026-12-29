import sys

from lib import Checks, e2e_platform, host_of, must, otp_code, q, staff_token

EMAIL = 'e2e-devices@example.com'
ME = 'query($h: String!){ studentMe(host:$h){ student { _id } } }'


def login(host, device):
    otp_id = must('mutation($i: ApiStartStudentAuthInput!){ startStudentAuth(input:$i){ otpId } }',
                  {'i': {'host': host, 'email': EMAIL}})['startStudentAuth']['otpId']
    return must("""mutation($i: ApiCompleteStudentAuthInput!){ completeStudentAuth(input:$i){ tokens { accessToken } } }""",
                {'i': {'host': host, 'otpId': otp_id, 'code': otp_code(otp_id),
                       'context': {'deviceId': device}}})['completeStudentAuth']['tokens']['accessToken']


def alive(host, token):
    return q(ME, {'h': host}, token)[1] is None


c = Checks()
staff = staff_token()
A = e2e_platform(staff)
HOST, HOST_B = host_of(A), host_of('e2e-courses-b')

phone, laptop = login(HOST, 'dev-phone'), login(HOST, 'dev-laptop')
c.check('جهازين شغّالين مع بعض', alive(HOST, phone) and alive(HOST, laptop))

other = login(HOST_B, 'dev-phone')
c.check('دخول منصّة تانية من نفس الجهاز مابيقفلش جلسات الأولى', alive(HOST, phone) and alive(HOST, laptop) and alive(HOST_B, other))

laptop2 = login(HOST, 'dev-laptop')
c.check('دخول تاني من نفس الجهاز: الجهاز التاني لسه شغّال', alive(HOST, phone) and alive(HOST, laptop2))
c.check('وجلسة الجهاز نفسه القديمة اتبدّلت', not alive(HOST, laptop))

tablet = login(HOST, 'dev-tablet')
c.check('جهاز تالت دخل عادي', alive(HOST, tablet))
c.check('وأقدم جهاز اتقفل فورًا', not alive(HOST, phone))
c.check('والتاني لسه شغّال', alive(HOST, laptop2))
c.check('جلسة المنصّة التانية مالهاش دعوة', alive(HOST_B, other))

sys.exit(c.done())

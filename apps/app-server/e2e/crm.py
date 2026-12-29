import datetime
import json
import os
import subprocess
import sys
import time

import lib
from lib import CONTEXT, HERE, STAFF_PASSWORD, Checks, must, otp_code, q

c = Checks()
stamp = str(int(time.time()))
REGISTER = 'mutation($i: ApiRegisterInput!){ register(input:$i){ success user { _id } tokens { accessToken } } }'


def db(kind, key):
    out = subprocess.run(['node', os.path.join(HERE, 'crm-db.cjs'), kind, key], capture_output=True, text=True).stdout.strip()
    return json.loads(out) if out else None


def register(email):
    challenge = must('mutation($i: ApiCheckIdentifierInput!){ checkIdentifier(input:$i){ token } }',
                     {'i': {'type': 'EMAIL', 'identifier': email}})['checkIdentifier']['token']
    verified = must('mutation($i: ApiVerifyOtpInput!){ verifyOtp(input:$i){ token } }',
                    {'i': {'token': challenge, 'otp': otp_code(email)}})['verifyOtp']['token']
    return must(REGISTER, {'i': {'token': verified, 'fullname': f'CRM Tester {stamp}', 'password': STAFF_PASSWORD, 'gender': 'MALE',
                                 'dateOfBirth': '1995-01-01', 'context': {**CONTEXT, 'deviceId': f'e2e-crm-{stamp}', 'platform': 'WEB'},
                                 'attribution': {'heardFrom': 'colleague', 'segment': 'center', 'students': '50_200'}}})['register']


def contact_of(user_id, wait=8):
    for _ in range(wait):
        row = db('user', user_id)
        if row:
            return row
        time.sleep(1)
    return None


email = f'e2e-crm-{stamp}@example.com'
account = register(email)
user_id = account['user']['_id']
token = account['tokens']['accessToken']
row = contact_of(user_id)
c.check('حساب جديد ← عميل في الـCRM', row is not None)
if row is None:
    sys.exit(c.done())
c.check('المصدر تسجيل وبالبريد المتطبّع', row['source'] == 'signup' and row['email'] == email, (row['source'], row['email']))
c.check('ليه ميعاد أول تواصل (SLA)', row.get('slaDueAt') is not None)

REQUEST = 'mutation($i: ApiRequestSalesContactInput!){ requestSalesContact(input:$i){ success message } }'
c.rejects('«تواصلوا معي» من غير جلسة', q(REQUEST, {'i': {'topic': 'pricing'}}))
c.rejects('موضوع برّه القايمة', q(REQUEST, {'i': {'topic': 'free-text'}}, token))
first = q(REQUEST, {'i': {'topic': 'pricing'}}, token)
second = q(REQUEST, {'i': {'topic': 'setup_help'}}, token)
c.check('الطلب والتكرار ردّهم واحد', first[1] is None and second[1] is None and first[0] == second[0], (first, second))
row = db('user', user_id)
c.check('العميل بقى «مستنّي» بطلب واحد بس في اليوم', row.get('waitingSince') and len(row['inbounds']) == 1, row and len(row.get('inbounds', [])))

if not (os.environ.get('ADMIN_EMAIL') and os.environ.get('ADMIN_PASSWORD')):
    print('\n   ↳ من غير ADMIN_EMAIL/ADMIN_PASSWORD: الإسناد والتواصل والصفقات اتخطّوا')
    sys.exit(c.done())

lib.API = lib.API.replace('/graphql', '/admin/graphql')
admin = must('mutation($i: AdminLoginInput!){ login(input:$i){ tokens { accessToken } } }',
             {'i': {'type': 'EMAIL', 'identifier': os.environ['ADMIN_EMAIL'], 'password': os.environ['ADMIN_PASSWORD'], 'context': CONTEXT}})['login']['tokens']['accessToken']
me = must('{ me { user { _id } } }', token=admin)['me']['user']['_id']
contact_id = str(row['_id'])

TEAM = '{ crmTeam { data { settings { autoAssign activeReps } reps { id userId active } } } }'
team = must(TEAM, token=admin)['crmTeam']['data']
mine = next((rep for rep in team['reps'] if rep['userId'] == me), None)
added_rep = False
if mine is None:
    must('mutation($u: ID!){ addCrmRep(userId:$u){ success } }', {'u': me}, admin)
    added_rep = True
elif not mine['active']:
    must('mutation($id: ID!){ updateCrmRep(id:$id, input:{ active: true }){ success } }', {'id': mine['id']}, admin)
team = must(TEAM, token=admin)['crmTeam']['data']
mine = next(rep for rep in team['reps'] if rep['userId'] == me)
c.check('الأدمن في الفريق ونشط', mine['active'])
c.rejects('ضمّ نفس المشرف مرّتين', q('mutation($u: ID!){ addCrmRep(userId:$u){ success } }', {'u': me}, admin))

if not team['settings']['autoAssign']:
    c.check('التوزيع التلقائي مقفول ← العميل غير مسند', db('user', user_id).get('owner') is None)

CONTACTS = 'query($i: AdminCrmContactsInput){ crmContacts(input:$i){ data { total counts { pool waiting } rows { id owner { id } waitingSince lifecycle } } } }'
found = must(CONTACTS, {'i': {'view': 'all', 'search': email}}, admin)['crmContacts']['data']
c.check('البحث بالبريد بيلاقيه', found['total'] == 1 and found['rows'][0]['id'] == contact_id, found)
c.check('دورة العميل محسوبة: مسجّل من غير منصّة', found['rows'][0]['lifecycle'] == 'signed_up', found['rows'][0])
waiting = must(CONTACTS, {'i': {'view': 'waiting', 'search': email}}, admin)['crmContacts']['data']
c.check('تبويب «مستنّي» فيه العميل', waiting['total'] == 1)

ASSIGN = 'mutation($i: AdminCrmAssignInput!){ assignCrmContacts(input:$i){ data { assigned conflicted } } }'
c.rejects('إسناد لمستخدم مش في الفريق', q(ASSIGN, {'i': {'contactIds': [contact_id], 'owner': user_id}}, admin))
done = must(ASSIGN, {'i': {'contactIds': [contact_id], 'owner': me}}, admin)['assignCrmContacts']['data']
c.check('الإسناد اليدوي', done['assigned'] == 1, done)
c.check('المسؤول بقى الأدمن', str(db('user', user_id).get('owner')) == me)

DETAIL = '''query($id: ID!){ crmContact(id:$id){ data {
  contact { owner { id } firstTouchAt waitingSince openDeal { id stage } }
  qualification { segment students problem }
  history { field reason }
  activities { id kind outcome body editable edited }
  tasks { id kind dueAt }
  deals { id stage status lostReason }
} } }'''
detail = must(DETAIL, {'id': contact_id}, admin)['crmContact']['data']
c.check('السجلّ فيه الإسناد اليدوي', any(h['field'] == 'owner' and h['reason'] == 'إسناد يدوي' for h in detail['history']), detail['history'])

LOG = 'mutation($i: AdminCrmLogActivityInput!){ logCrmActivity(input:$i){ id } }'
c.rejects('تواصل من غير نتيجة', q(LOG, {'i': {'contactId': contact_id, 'kind': 'call'}}, admin))
c.rejects('ملاحظة فاضية', q(LOG, {'i': {'contactId': contact_id, 'kind': 'note'}}, admin))
tomorrow = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=1)).isoformat()
activity = must(LOG, {'i': {'contactId': contact_id, 'kind': 'call', 'outcome': 'connected', 'body': 'مهتمّ بباقة السنتر',
                             'nextTask': {'kind': 'follow_up', 'dueAt': tomorrow, 'title': 'إرسال العرض'}}}, admin)['logCrmActivity']['id']
detail = must(DETAIL, {'id': contact_id}, admin)['crmContact']['data']
c.check('أول تواصل اتسجّل و«مستنّي» اتمسح', detail['contact']['firstTouchAt'] and not detail['contact']['waitingSince'], detail['contact'])
c.check('الخطوة التالية اتعملت مهمّة', len(detail['tasks']) == 1 and detail['tasks'][0]['kind'] == 'follow_up', detail['tasks'])
c.check('النشاط قابل للتعديل لصاحبه', detail['activities'][0]['editable'])

must('mutation($id: ID!, $b: String!){ editCrmActivity(id:$id, body:$b){ success } }', {'id': activity, 'b': 'مهتمّ بباقة السنتر — طلب عرضًا'}, admin)
detail = must(DETAIL, {'id': contact_id}, admin)['crmContact']['data']
c.check('التعديل محفوظ بنسخته القديمة', detail['activities'][0]['edited'] and 'طلب عرضًا' in detail['activities'][0]['body'])

DEAL = 'mutation($i: AdminCrmCreateDealInput!){ createCrmDeal(input:$i){ id } }'
deal = must(DEAL, {'i': {'contactId': contact_id, 'kind': 'new'}}, admin)['createCrmDeal']['id']
c.rejects('صفقة تانية مفتوحة من نفس النوع', q(DEAL, {'i': {'contactId': contact_id, 'kind': 'new'}}, admin))

MOVE = 'mutation($id: ID!, $s: String!){ moveCrmDeal(id:$id, stage:$s){ success } }'
_, why = q(MOVE, {'id': deal, 's': 'qualified'}, admin)
c.check('«مؤهَّل» محتاج الاحتياج مكتوب', why is not None and 'التأهيل' in why, why)
must('mutation($id: ID!, $i: AdminCrmUpdateContactInput!){ updateCrmContact(id:$id, input:$i){ success } }',
     {'id': contact_id, 'i': {'segment': 'center', 'students': '50_200', 'problem': 'يريد نظام امتحانات'}}, admin)
must(MOVE, {'id': deal, 's': 'qualified'}, admin)
_, why = q(MOVE, {'id': deal, 's': 'trial_active'}, admin)
c.check('«تجربة نشطة» محتاجة كورس منشور', why is not None and 'كورس منشور' in why, why)
_, why = q(MOVE, {'id': deal, 's': 'proposal'}, admin)
c.check('القفز لعرض سعر بيفحص اللي قبله', why is not None, why)
c.check('الرجوع للخلف مسموح', q(MOVE, {'id': deal, 's': 'new'}, admin)[1] is None)
must(MOVE, {'id': deal, 's': 'qualified'}, admin)

PIPE = '{ crmPipeline { data { stage count deals { id } } } }'
pipeline = must(PIPE, token=admin)['crmPipeline']['data']
c.check('المسار: الصفقة في عمود واحد بس', sum(1 for col in pipeline for d in col['deals'] if d['id'] == deal) == 1)

task_id = detail['tasks'][0]['id']
_, why = q('mutation($id: ID!){ completeCrmTask(id:$id){ success } }', {'id': task_id}, admin)
c.check('قفل آخر مهمّة على صفقة مفتوحة ممنوع', why is not None and 'الخطوة التالية' in why, why)

LOSE = 'mutation($id: ID!, $i: AdminCrmLoseDealInput!){ loseCrmDeal(id:$id, input:$i){ success } }'
c.rejects('خسارة من غير سبب معروف', q(LOSE, {'id': deal, 'i': {'reason': 'whatever'}}, admin))
must(LOSE, {'id': deal, 'i': {'reason': 'not_now', 'note': 'بعد الامتحانات'}}, admin)
detail = must(DETAIL, {'id': contact_id}, admin)['crmContact']['data']
c.check('الصفقة «خسرنا» بسببها ومهمّتها اتلغت', detail['deals'][0]['status'] == 'lost' and detail['deals'][0]['lostReason'] == 'not_now' and not detail['tasks'], detail)

day = must('{ crmMyDay { data { stats { activitiesToday reachedToday pool } urgent { id } untouched { id } } } }', token=admin)['crmMyDay']['data']
c.check('«يومي»: التواصل محسوب', day['stats']['activitiesToday'] >= 1 and day['stats']['reachedToday'] >= 1, day['stats'])
report = must('{ crmReport { data { funnel { contacts touched reached } deals { lost lostByReason { reason count } } reps { userId } } } }', token=admin)['crmReport']['data']
c.check('التقرير: الدفعة فيها العميل ووصلنا له', report['funnel']['touched'] >= 1 and report['funnel']['reached'] >= 1, report['funnel'])
c.check('التقرير: الخسارة بسببها', any(r['reason'] == 'not_now' for r in report['deals']['lostByReason']), report['deals'])

must('mutation($id: ID!){ setCrmContactArchived(id:$id, archived:true){ success } }', {'id': contact_id}, admin)
archived = must(CONTACTS, {'i': {'view': 'all', 'search': email}}, admin)['crmContacts']['data']
c.check('المؤرشف برّه القايمة', archived['total'] == 0)
if added_rep:
    must('mutation($id: ID!){ updateCrmRep(id:$id, input:{ active: false }){ success } }', {'id': mine['id']}, admin)

sys.exit(c.done())

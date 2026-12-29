import json
import os
import secrets
import sys
import time
from datetime import datetime, timedelta, timezone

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
PHY = seed['courses']['phy3']
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)
iso = lambda delta: (datetime.now(timezone.utc) + delta).isoformat()
created = {'bank': None, 'exam': None}

EXAM = """query($e: ID!){ exam(exam:$e){ data { exam { _id status resultPolicy releaseAt resultsReleasedAt resultsOpen resultsWithdrawals { reason } }
          forms { questions { _id type } } } } }"""
STORE = 'query($h: String!, $e: ID!){ storeExam(host:$h, exam:$e){ data { _id result { score maxScore } attempt { status } } } }'
ATTEMPTS = 'query($i: ApiFindExamAttemptsInput!){ examAttempts(input:$i){ data { _id platformAccount status score corrections { from to reason } } } }'
GRADE = 'mutation($i: ApiGradeAnswerInput!){ gradeExamAnswer(input:$i){ success } }'


def detail():
    return am(EXAM, {'e': created['exam']})['exam']['data']


def take(token):
    started = must('mutation($h: String!, $e: ID!){ startExam(host:$h, exam:$e){ data { questions { _id type options { _id text } } } } }',
                   {'h': HOST, 'e': created['exam']}, token)['startExam']['data']
    for question in started['questions']:
        answer = {'exam': created['exam'], 'question': question['_id']}
        if question['type'] == 'MCQ':
            answer['option'] = next(option['_id'] for option in question['options'] if option['text'] == 'أ')
        else:
            answer['text'] = 'القوة تساوي الكتلة في العجلة'
        must('mutation($h: String!, $i: ApiSaveExamAnswerInput!){ saveExamAnswer(host:$h, input:$i){ success } }', {'h': HOST, 'i': answer}, token)
    must('mutation($h: String!, $e: ID!){ submitExam(host:$h, exam:$e){ data { _id } } }', {'h': HOST, 'e': created['exam']}, token)


def result(token):
    return must(STORE, {'h': HOST, 'e': created['exam']}, token)['storeExam']['data']['result']


try:
    created['bank'] = am('mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }',
                         {'i': {'name': f'بنك نتائج e2e {RUN}', 'course': PHY['_id']}})['saveQuestionBank']['id']
    for n in range(2):
        am('mutation($i: ApiSaveQuestionInput!){ saveQuestion(input:$i){ id } }',
           {'i': {'bank': created['bank'], 'type': 'MCQ', 'difficulty': 'EASY', 'score': 2, 'text': f'سؤال {n} {RUN}', 'options': ['أ', 'ب', 'ج'], 'correctIndex': 1}})
    am('mutation($i: ApiSaveQuestionInput!){ saveQuestion(input:$i){ id } }',
       {'i': {'bank': created['bank'], 'type': 'ESSAY', 'difficulty': 'HARD', 'score': 3, 'text': f'اشرح قانون نيوتن {RUN}', 'modelAnswer': 'F=ma',
              'rubric': [{'text': 'العلاقة', 'score': 2}, {'text': 'الصيغة', 'score': 1}]}})
    created['exam'] = am('mutation($i: ApiSaveExamInput!){ saveExam(input:$i){ id } }', {'i': {
        'title': f'امتحان نتائج {RUN}', 'audience': 'COURSE', 'course': PHY['_id'], 'gradingMode': 'MANUAL', 'resultPolicy': 'MANUAL', 'reveal': 'SCORE',
        'blueprint': {'bank': created['bank'], 'forms': 1, 'slots': [{'type': 'MCQ', 'difficulty': 'EASY', 'count': 2}, {'type': 'ESSAY', 'difficulty': 'HARD', 'count': 1}]},
        'opensAt': iso(timedelta(minutes=-1)), 'closesAt': iso(timedelta(hours=1)), 'shuffleQuestions': False}})['saveExam']['id']
    am('mutation($e: ID!){ generateExamForms(exam:$e){ success } }', {'e': created['exam']})
    am('mutation($e: ID!){ publishExam(exam:$e){ success } }', {'e': created['exam']})

    s1 = student_token(HOST, phone=None, email=seed['students']['s1']['email'])
    s2 = student_token(HOST, phone=None, email=seed['students']['s2']['email'])
    take(s1)
    take(s2)
    am('mutation($e: ID!){ closeExam(exam:$e){ success } }', {'e': created['exam']})

    stats = am("""query($e: ID!){ examStats(exam:$e){ data { pending forms { smallSample } questions { type wrong commonMistake { text count } } } } }""",
               {'e': created['exam']})['examStats']['data']
    mcq = [row for row in stats['questions'] if row['type'] == 'MCQ']
    c.check('الخطأ الشائع: «أ» بعدد اللي اختاروه', all(row['wrong'] == 2 and row['commonMistake'] == {'text': 'أ', 'count': 2} for row in mcq), mcq)
    c.check('عيّنة صغيرة بتتقال', stats['forms'][0]['smallSample'] is True, stats['forms'])
    c.check('«قيد التصحيح» = اللي فيهم مقالي من غير درجة', stats['pending'] == 2, stats['pending'])

    am('mutation($e: ID!){ releaseExamResults(exam:$e){ success } }', {'e': created['exam']})
    c.check('بعد الإعلان: مقالي لسه من غير درجة = مفيش نتيجة (مش صفر)', result(s1) is None, result(s1))
    essay = next(question['_id'] for question in detail()['forms'][0]['questions'] if question['type'] == 'ESSAY')
    attempts = {row['platformAccount']: row for row in am(ATTEMPTS, {'i': {'exam': created['exam']}})['examAttempts']['data']}
    mine = attempts[seed['students']['s1']['account']]
    am(GRADE, {'i': {'exam': created['exam'], 'attempt': mine['_id'], 'question': essay, 'score': 2}})
    seen = result(s1)
    c.check('بعد تصحيح المقالي: النتيجة ظهرت', seen and seen['score'] == 2 and seen['maxScore'] == 7, seen)
    c.check('اللي مقاليه لسه: مستخبّية', result(s2) is None)

    overview = am("""query{ learningOverview(period: LAST_7_DAYS){ totals { pending } exams { exam graded pending open }
                  students { platformAccount average } } }""")['learningOverview']
    mine_row = next((row for row in overview['exams'] if row['exam'] == created['exam']), None)
    c.check('المتابعة التعليمية: الامتحان بالمصحّح وقيد التصحيح', mine_row and mine_row['graded'] == 1 and mine_row['pending'] == 1 and mine_row['open'], mine_row)
    c.check('المتابعة التعليمية: الطالب تحت الحدّ ظاهر', any(row['platformAccount'] == seed['students']['s1']['account'] for row in overview['students']), overview['students'])

    _, err = a(GRADE, {'i': {'exam': created['exam'], 'attempt': mine['_id'], 'question': essay, 'score': 3}})
    c.check('تعديل درجة شافها الطالب من غير سبب مرفوض', err and 'سبب' in err, err)
    am(GRADE, {'i': {'exam': created['exam'], 'attempt': mine['_id'], 'question': essay, 'score': 3, 'reason': 'مراجعة نقطة الصيغة'}})
    row = {r['platformAccount']: r for r in am(ATTEMPTS, {'i': {'exam': created['exam']}})['examAttempts']['data']}[seed['students']['s1']['account']]
    c.check('التعديل اتسجّل بالقديمة والجديدة والسبب', row['corrections'] == [{'from': 2, 'to': 3, 'reason': 'مراجعة نقطة الصيغة'}], row['corrections'])
    c.check('والطالب شايف الجديدة', result(s1)['score'] == 3)

    c.rejects('السحب من غير سبب مرفوض', a('mutation($e: ID!){ withdrawExamResults(exam:$e, reason:"  "){ success } }', {'e': created['exam']}))
    am('mutation($e: ID!){ withdrawExamResults(exam:$e, reason:"خطأ في نموذج الإجابة"){ success } }', {'e': created['exam']})
    exam = detail()['exam']
    c.check('السحب خفى النتيجة واتسجّل', result(s1) is None and not exam['resultsOpen'] and exam['resultsWithdrawals'] == [{'reason': 'خطأ في نموذج الإجابة'}], exam)

    c.rejects('ميعاد إعلان في الماضي مرفوض', a('mutation($e: ID!, $r: DateTime){ scheduleExamResults(exam:$e, releaseAt:$r){ success } }',
                                              {'e': created['exam'], 'r': iso(timedelta(minutes=-5))}))
    am('mutation($e: ID!, $r: DateTime){ scheduleExamResults(exam:$e, releaseAt:$r){ success } }', {'e': created['exam'], 'r': iso(timedelta(seconds=40))})
    c.check('قبل الميعاد: مستخبّية', result(s1) is None and detail()['exam']['resultPolicy'] == 'SCHEDULED')
    released = None
    deadline = time.time() + 240
    while time.time() < deadline:
        released = detail()['exam']['resultsReleasedAt']
        if released:
            break
        time.sleep(10)
    c.check('في الميعاد: اتعلنت لوحدها (المهمّة)', bool(released) and result(s1) is not None, released)
finally:
    if os.environ.get('KEEP') == '1':
        print('KEEP', json.dumps(created))
        created = {'exam': None, 'bank': None}
    if created['exam']:
        a('mutation($e: ID!){ closeExam(exam:$e){ success } }', {'e': created['exam']})
        a('mutation($e: ID!){ deleteExam(exam:$e){ success } }', {'e': created['exam']})
    if created['bank']:
        a('mutation($b: ID!){ deleteQuestionBank(bank:$b){ success } }', {'b': created['bank']})

sys.exit(c.done())

import json
import os
import secrets
import sys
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
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)
iso = lambda delta: (datetime.now(timezone.utc) + delta).isoformat()

PHY = seed['courses']['phy3']
L1, L2 = PHY['lessons']
MATH_LESSON = seed['courses']['math3']['lessons'][0]

SAVE_EXAM = 'mutation($i: ApiSaveExamInput!){ saveExam(input:$i){ id } }'
PUBLISH = 'mutation($e: ID!){ publishExam(exam:$e){ success } }'
FOLLOW = """query($l: ID!){ lessonFollowUp(lesson:$l){ homework { _id status } rows { student name opened coverage completed homeworkState
            submission { status score maxScore } } } }"""
COMPLETE = 'mutation($i: ApiCompleteLessonInput!){ completeLesson(input:$i){ success } }'
STORE = '{ _id kind lesson attempt { status } questions { _id type options { _id } } }'
created = {'bank': None, 'exams': [], 'lesson': None}


def homework(title, lesson=L1, **extra):
    fields = {'title': title, 'kind': 'HOMEWORK', 'audience': 'COURSE', 'course': PHY['_id'], 'lesson': lesson,
              'blueprint': {'bank': created['bank'], 'forms': 1, 'slots': [{'type': 'MCQ', 'difficulty': 'EASY', 'count': 2}]},
              'opensAt': iso(timedelta(minutes=-1)), 'closesAt': iso(timedelta(hours=1)), **extra}
    exam = am(SAVE_EXAM, {'i': fields})['saveExam']['id']
    created['exams'].append(exam)
    am('mutation($e: ID!){ generateExamForms(exam:$e){ success } }', {'e': exam})
    return exam


def rows_of(lesson):
    data = am(FOLLOW, {'l': lesson})['lessonFollowUp']
    return data, {row['student']: row for row in data['rows']}


def new_lesson():
    title = f'درس واجب e2e {RUN}'
    out = am('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id title } } }',
             {'i': {'course': PHY['_id'], 'title': title, 'kind': 'TEXT'}})['createLesson']
    lesson = next(row['_id'] for row in out['lessons'] if row['title'] == title)
    created['lesson'] = lesson
    am('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }', {'i': {'lesson': lesson, 'body': f'محتوى {title}'}})
    return lesson


account = lambda key: seed['students'][key]['account']

try:
    created['bank'] = am('mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }',
                         {'i': {'name': f'بنك واجب e2e {RUN}', 'course': PHY['_id']}})['saveQuestionBank']['id']
    for n in range(4):
        am('mutation($i: ApiSaveQuestionInput!){ saveQuestion(input:$i){ id } }',
           {'i': {'bank': created['bank'], 'type': 'MCQ', 'difficulty': 'EASY', 'score': 2, 'text': f'سؤال واجب {n} {RUN}',
                  'options': ['أ', 'ب', 'ج'], 'correctIndex': 1}})

    c.rejects('واجب ورقي مرفوض', a(SAVE_EXAM, {'i': {'title': 'x', 'kind': 'HOMEWORK', 'delivery': 'PAPER', 'audience': 'COURSE', 'course': PHY['_id']}}))
    c.rejects('درس من كورس تاني مرفوض', a(SAVE_EXAM, {'i': {'title': 'x', 'kind': 'HOMEWORK', 'audience': 'COURSE', 'course': PHY['_id'], 'lesson': MATH_LESSON}}))
    c.rejects('امتحان عادي مايتربطش بدرس', a(SAVE_EXAM, {'i': {'title': 'x', 'audience': 'COURSE', 'course': PHY['_id'], 'lesson': L1}}))

    L1 = new_lesson()
    hw = homework(f'واجب الدرس ١ {RUN}', lesson=L1)
    s1 = student_token(HOST, phone=None, email=seed['students']['s1']['email'])
    s2 = student_token(HOST, phone=None, email=seed['students']['s2']['email'])
    _, rows = rows_of(L1)
    c.check('قبل النشر: الدرس مالوش واجب، والطالب الجديد في المتابعة', all(row['homeworkState'] == 'none' for row in rows.values())
            and account('s1') in rows and not rows[account('s1')]['opened'], rows.get(account('s1')))
    am(PUBLISH, {'e': hw})
    twin = homework(f'واجب تاني لنفس الدرس {RUN}', lesson=L1)
    _, err = a(PUBLISH, {'e': twin})
    c.check('واجب منشور واحد لكل درس', err and 'واجب منشور' in (err or ''), err)

    listed = lambda kind: [row['_id'] for row in am('query($k: ApiExamKind){ exams(kind:$k){ data { _id kind lesson } } }', {'k': kind})['exams']['data']]
    c.check('قايمة الامتحانات بتفصل الواجبات', hw in listed('HOMEWORK') and hw not in listed('EXAM'))
    by_lesson = am('query($l: ID){ exams(lesson:$l){ data { _id } } }', {'l': L1})['exams']['data']
    c.check('واجبات الدرس بالدرس', {row['_id'] for row in by_lesson} == {hw, twin}, by_lesson)

    _, err = q(COMPLETE, {'i': {'host': HOST, 'course': PHY['slug'], 'lesson': L1}}, s1)
    c.check('درس بواجب: «خلّصت» مرفوض', err and 'تسليم الواجب' in err, err)
    _, err = q(COMPLETE, {'i': {'host': HOST, 'course': PHY['slug'], 'lesson': L2}}, s2)
    c.check('درس من غير واجب: «خلّصت» زي ما هو', not err, err)

    mine = must('query($h: String!){ myExams(host:$h){ data ' + STORE + ' } }', {'h': HOST}, s1)['myExams']['data']
    row = next((row for row in mine if row['_id'] == hw), None)
    c.check('«امتحاناتي»: واجب على الدرس', row and row['kind'] == 'HOMEWORK' and row['lesson'] == L1, row)

    started = must('mutation($h: String!, $e: ID!){ startExam(host:$h, exam:$e){ data ' + STORE + ' } }', {'h': HOST, 'e': hw}, s1)['startExam']['data']
    question = started['questions'][0]
    must('mutation($h: String!, $i: ApiSaveExamAnswerInput!){ saveExamAnswer(host:$h, input:$i){ success } }',
         {'h': HOST, 'i': {'exam': hw, 'question': question['_id'], 'option': question['options'][1]['_id']}}, s1)
    _, rows = rows_of(L1)
    c.check('بدأ ولسه ماسلّمش = الدرس لسه', rows[account('s1')]['homeworkState'] == 'in_progress' and not rows[account('s1')]['completed'], rows[account('s1')])
    must('mutation($h: String!, $e: ID!){ submitExam(host:$h, exam:$e){ data { _id } } }', {'h': HOST, 'e': hw}, s1)
    data, rows = rows_of(L1)
    s1row = rows[account('s1')]
    c.check('التسليم = الدرس خلص (من غير ما يقول «خلّصت»)', s1row['completed'] and s1row['homeworkState'] in ('graded', 'submitted')
            and s1row['submission']['maxScore'] == 4, s1row)
    c.check('اللي مابدأش: لم يسلّم', rows[account('s2')]['homeworkState'] == 'not_started' and not rows[account('s2')]['completed'], rows[account('s2')])
    c.check('النصّ: التغطية «غير متاح» مش صفر', s1row['coverage'] is None, s1row)
    c.check('المتابعة شايلة الواجب المنشور', data['homework'] and data['homework']['_id'] == hw)

    RECORD = """query($s: ID!){ studentRecord(student:$s){ attendance { present absent }
                courses { course completed total lessons { lesson completed coverage homework } }
                assessments { exam homework state score maxScore released } standing { score insufficient parts { key value } } } }"""
    record = am(RECORD, {'s': account('s1')})['studentRecord']
    phy = next((row for row in record['courses'] if row['course'] == PHY['_id']), None)
    lesson1 = next((row for row in (phy or {}).get('lessons', []) if row['lesson'] == L1), None)
    c.check('الملف: الدرس بواجب خلص والتغطية «غير متاح» للنصّ', lesson1 and lesson1['completed'] and lesson1['homework'] and lesson1['coverage'] is None, lesson1)
    hw_row = next((row for row in record['assessments'] if row['exam'] == hw), None)
    c.check('الملف: الواجب مسلَّم بدرجته (الإدارة بتشوفها قبل الإعلان)', hw_row and hw_row['homework'] and hw_row['state'] in ('graded', 'submitted')
            and hw_row['maxScore'] == 4, hw_row)
    parts = {part['key']: part['value'] for part in record['standing']['parts']}
    c.check('الترتيب: الجزء من غير بيانات null مش صفر', parts['grades'] is None and parts['lessons'] is not None, record['standing'])

    am('mutation($e: ID!){ closeExam(exam:$e){ success } }', {'e': hw})
    data, rows = rows_of(L1)
    c.check('بعد القفل: اللي ماسلّمش = «لم يسلّم» بعد الميعاد', rows[account('s2')]['homeworkState'] == 'missed', rows[account('s2')])
    am('mutation($e: ID!){ deleteExam(exam:$e){ success } }', {'e': hw})
    created['exams'].remove(hw)
    data, _ = rows_of(L1)
    c.check('الحذف فكّ الدرس من الواجب', data['homework'] is None, data['homework'])
    _, err = q(COMPLETE, {'i': {'host': HOST, 'course': PHY['slug'], 'lesson': L1}}, s2)
    c.check('وبقى يكتمل بـ«خلّصت» تاني', not err, err)
finally:
    for exam in created['exams']:
        a('mutation($e: ID!){ closeExam(exam:$e){ success } }', {'e': exam})
        a('mutation($e: ID!){ deleteExam(exam:$e){ success } }', {'e': exam})
    if created['lesson']:
        a('mutation($l: ID!){ deleteLesson(lesson:$l){ success } }', {'l': created['lesson']})
    if created['bank']:
        a('mutation($b: ID!){ deleteQuestionBank(bank:$b){ success } }', {'b': created['bank']})

sys.exit(c.done())

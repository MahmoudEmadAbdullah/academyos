import json
import os
import secrets
import sys

from lib import Checks, must, q, staff_token

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.teachers-seed.json')
if not os.path.exists(STATE):
    sys.exit('شغّل teachers_seed.py setup الأول')
seed = json.load(open(STATE, encoding='utf-8'))

c = Checks()
owner = staff_token()
A = seed['platform']
RUN = secrets.token_hex(3)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)

PHY = seed['courses']['phy3']
L1, L2 = PHY['lessons']
MATH = seed['courses']['math3']
MATH_LESSON = MATH['lessons'][0]

FOLDERS = 'query { questionBankFolders { data { _id name course banks questions lessonsCovered lessonsTotal } } }'
BANKS = 'query($f: ID){ questionBanks(folder:$f){ data { _id name course folder lessons questions } } }'
SAVE_FOLDER = 'mutation($i: ApiSaveQuestionBankFolderInput!){ saveQuestionBankFolder(input:$i){ id } }'
LESSON_BANKS = 'mutation($i: ApiCreateLessonBanksInput!){ createLessonBanks(input:$i){ created } }'
SAVE_Q = 'mutation($i: ApiSaveQuestionInput!){ saveQuestion(input:$i){ id } }'
SAVE_EXAM = 'mutation($i: ApiSaveExamInput!){ saveExam(input:$i){ id } }'
GENERATE = 'mutation($e: ID!){ generateExamForms(exam:$e){ success forms shortages { type difficulty bank count available } } }'
EXAM = '''query($e: ID!){ exam(exam:$e){ data { exam { _id kind lessons assessment blueprint { bank banks slots { type difficulty bank count } } }
          forms { questions { source type } } } } }'''
created = {'exams': [], 'banks': [], 'folders': []}


def folder_of(course):
    return next((row for row in am(FOLDERS)['questionBankFolders']['data'] if row['course'] == course), None)


def exam(**fields):
    base = {'title': f'تقييم e2e {RUN}', 'audience': 'COURSE', 'course': PHY['_id']}
    exam_id = am(SAVE_EXAM, {'i': {**base, **fields}})['saveExam']['id']
    created['exams'].append(exam_id)
    return exam_id


try:
    folders = am(FOLDERS)['questionBankFolders']['data']
    loose = [bank for bank in am(BANKS, {'f': None})['questionBanks']['data'] if not bank['folder']]
    c.check('كل البنوك القديمة اتحطّت في تصنيف', not loose, loose[:2])
    courses = [row['course'] for row in folders if row['course']]
    c.check('تصنيف واحد لكل كورس', len(courses) == len(set(courses)), courses)

    phy = folder_of(PHY['_id'])
    if not phy:
        created['folders'].append(am(SAVE_FOLDER, {'i': {'course': PHY['_id']}})['saveQuestionBankFolder']['id'])
        phy = folder_of(PHY['_id'])
    c.check('تصنيف الفيزياء موجود', bool(phy))
    _, err = a(SAVE_FOLDER, {'i': {'course': PHY['_id']}})
    c.rejects('تصنيف تاني لنفس الكورس مرفوض', err)

    cur = am('query($c: ID!){ assessmentCurriculum(course:$c){ lessons { _id title } } }', {'c': PHY['_id']})['assessmentCurriculum']
    ids = {lesson['_id'] for lesson in cur['lessons']}
    c.check('assessmentCurriculum بيرجّع دروس الكورس', {L1, L2} <= ids, len(ids))

    before = {bank['_id'] for bank in am(BANKS, {'f': phy['_id']})['questionBanks']['data']}
    covered = {lesson for bank in am(BANKS, {'f': phy['_id']})['questionBanks']['data'] for lesson in bank['lessons']}
    made = am(LESSON_BANKS, {'i': {'folder': phy['_id'], 'lessons': [L1, L2]}})['createLessonBanks']['created']
    after = am(BANKS, {'f': phy['_id']})['questionBanks']['data']
    fresh = [bank for bank in after if bank['_id'] not in before]
    created['banks'] += [bank['_id'] for bank in fresh]
    c.check('بنك لكل درس ناقص', made == len({L1, L2} - covered), (made, covered))
    again = am(LESSON_BANKS, {'i': {'folder': phy['_id'], 'lessons': [L1, L2]}})['createLessonBanks']['created']
    c.check('الضغطة التانية مابتكرّرش', again == 0, again)
    _, err = a(LESSON_BANKS, {'i': {'folder': phy['_id'], 'lessons': [MATH_LESSON]}})
    c.rejects('درس كورس تاني مرفوض في بنوك الدروس', err)

    bank_of = {}
    for lesson in (L1, L2):
        bank = next((b for b in after if lesson in b['lessons']), None)
        bank_of[lesson] = bank['_id'] if bank else None
    B1, B2 = bank_of[L1], bank_of[L2]
    c.check('كل درس ليه بنك مربوط بيه وكورسه من التصنيف', bool(B1 and B2) and all(b['course'] == PHY['_id'] for b in after if b['_id'] in (B1, B2)))

    for bank, prefix in ((B1, 'أ'), (B2, 'ب')):
        for index in range(6):
            am(SAVE_Q, {'i': {'bank': bank, 'type': 'MCQ', 'difficulty': ['EASY', 'MEDIUM', 'HARD'][index % 3], 'score': 1,
                              'text': f'{prefix} سؤال {index} {RUN}', 'options': ['١', '٢', '٣'], 'correctIndex': 0}})
        am(SAVE_Q, {'i': {'bank': bank, 'type': 'TRUE_FALSE', 'difficulty': 'EASY', 'score': 1, 'text': f'{prefix} صح {RUN}', 'correctBoolean': True}})
    sources = {}
    for bank in (B1, B2):
        rows = am('query($i: ApiFindQuestionsInput!){ questions(input:$i){ data { _id } } }', {'i': {'bank': bank, 'page': 1, 'limit': 100}})['questions']['data']
        sources[bank] = {row['_id'] for row in rows}

    per_bank = exam(assessment='QUIZ', lessons=[L1, L2], blueprint={'banks': [B1, B2], 'forms': 2, 'slots': [
        {'type': 'MCQ', 'difficulty': None, 'bank': B1, 'count': 3},
        {'type': 'MCQ', 'difficulty': None, 'bank': B2, 'count': 2},
    ]})
    gen = am(GENERATE, {'e': per_bank})['generateExamForms']
    data = am(EXAM, {'e': per_bank})['exam']['data']
    c.check('اتولّد نموذجين', gen['success'] and gen['forms'] == 2, gen)
    form = data['forms'][0]['questions']
    c.check('٣ من بنك الدرس الأول و٢ من التاني', sum(x['source'] in sources[B1] for x in form) == 3 and sum(x['source'] in sources[B2] for x in form) == 2,
            [x['source'] in sources[B1] for x in form])
    c.check('النوع والدروس والبنوك بترجع', data['exam']['assessment'] == 'QUIZ' and set(data['exam']['lessons']) == {L1, L2}
            and data['exam']['blueprint']['banks'] == [B1, B2] and data['exam']['blueprint']['bank'] == B1, data['exam'])

    mixed = exam(assessment='UNIT', lessons=[L1, L2], blueprint={'banks': [B1, B2], 'forms': 1, 'slots': [
        {'type': 'MCQ', 'difficulty': None, 'count': 9},
        {'type': 'TRUE_FALSE', 'difficulty': 'EASY', 'count': 2},
    ]})
    gen = am(GENERATE, {'e': mixed})['generateExamForms']
    form = am(EXAM, {'e': mixed})['exam']['data']['forms'][0]['questions']
    c.check('المخلوط بياخد من البنكين', gen['success'] and any(x['source'] in sources[B1] for x in form) and any(x['source'] in sources[B2] for x in form), gen)
    c.check('مفيش سؤال متكرّر في النموذج', len({x['source'] for x in form}) == len(form) == 11, len(form))

    short = exam(blueprint={'banks': [B1, B2], 'forms': 1, 'slots': [{'type': 'MCQ', 'difficulty': None, 'bank': B2, 'count': 50}]})
    gen = am(GENERATE, {'e': short})['generateExamForms']
    c.check('النقص بيرجع ببنكه', not gen['success'] and gen['shortages'] and gen['shortages'][0]['bank'] == B2, gen)

    math_folder = folder_of(MATH['_id'])
    math_bank = None
    if not math_folder:
        created['folders'].append(am(SAVE_FOLDER, {'i': {'course': MATH['_id']}})['saveQuestionBankFolder']['id'])
        math_folder = folder_of(MATH['_id'])
    math_bank = am('mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }',
                   {'i': {'folder': math_folder['_id'], 'name': f'بنك رياضة e2e {RUN}'}})['saveQuestionBank']['id']
    created['banks'].append(math_bank)
    _, err = a(SAVE_EXAM, {'i': {'title': 'x', 'audience': 'COURSE', 'course': PHY['_id'], 'blueprint': {'banks': [B1, math_bank]}}})
    c.rejects('بنك من كورس تاني مرفوض في الامتحان', err)
    _, err = a(SAVE_EXAM, {'i': {'title': 'x', 'audience': 'COURSE', 'course': PHY['_id'],
                                 'blueprint': {'banks': [B1], 'slots': [{'type': 'MCQ', 'bank': B2, 'count': 1}]}}})
    c.rejects('خانة من بنك مش من بنوك الامتحان مرفوضة', err)
    _, err = a(SAVE_EXAM, {'i': {'title': 'x', 'audience': 'COURSE', 'course': PHY['_id'], 'lessons': [MATH_LESSON]}})
    c.rejects('درس من كورس تاني مرفوض', err)
    _, err = a(SAVE_EXAM, {'i': {'title': 'x', 'kind': 'HOMEWORK', 'audience': 'COURSE', 'course': PHY['_id'], 'lessons': [L1, L2]}})
    c.rejects('الواجب مابياخدش أكتر من درس', err)
    _, err = a('mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }', {'i': {'bank': B1, 'folder': math_folder['_id']}})
    c.rejects('البنك مابيتنقلش لتصنيف كورس تاني', err)

    hw = exam(kind='HOMEWORK', lesson=L1, blueprint={'banks': [B1], 'forms': 1, 'slots': [{'type': 'MCQ', 'count': 2}]})
    listed = {row['_id']: row for row in am('query { exams { data { _id kind lesson assessment } } }')['exams']['data']}
    c.check('القايمة فيها الواجب والاختبار بأنواعهم', listed[hw]['kind'] == 'HOMEWORK' and listed[hw]['lesson'] == L1 and listed[per_bank]['assessment'] == 'QUIZ')

    counts = folder_of(PHY['_id'])
    c.check('أرقام التصنيف بتعدّ البنوك والأسئلة والدروس', counts['banks'] >= 2 and counts['questions'] >= 14 and counts['lessonsCovered'] >= 2, counts)
finally:
    for exam_id in created['exams']:
        a('mutation($e: ID!){ deleteExam(exam:$e){ success } }', {'e': exam_id})
    for bank in created['banks']:
        a('mutation($b: ID!){ deleteQuestionBank(bank:$b){ success } }', {'b': bank})
    for folder in created['folders']:
        a('mutation($f: ID!){ deleteQuestionBankFolder(folder:$f){ success } }', {'f': folder})

c.done()

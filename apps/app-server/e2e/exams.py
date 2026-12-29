import base64
import os
import secrets
import time
import urllib.request
from datetime import datetime, timedelta, timezone

from lib import (HERE, STUDENT2_EMAIL, Checks, e2e_platform, host_of, must, q, staff_token,
                 student_id, student_token)

c = Checks()
token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)
B = 'e2e-courses-b'
RUN = secrets.token_hex(3)
iso = lambda delta: (datetime.now(timezone.utc) + delta).isoformat()
state = {'banks': [], 'exams': [], 'groups': []}

a = lambda query, variables=None, platform=A: q(query, variables, token, platform)
am = lambda query, variables=None: must(query, variables, token, A)

SAVE_BANK = 'mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }'
SAVE_Q = 'mutation($i: ApiSaveQuestionInput!){ saveQuestion(input:$i){ id } }'
BANKS = 'query($b: ID){ questionBanks(bank:$b){ data { _id name questions slots { type difficulty count } } } }'
QUESTIONS = """query($i: ApiFindQuestionsInput!){ questions(input:$i){ data { _id type difficulty score text
               options { _id text } correctOption correctBoolean modelAnswer rubric { _id text score } tags }
               pagination { totalItems } } }"""
IMPORT = """mutation($i: ApiImportQuestionsInput!){ importQuestions(input:$i){ data { total valid imported duplicates
            issues { row errors } } } }"""
SAVE_EXAM = 'mutation($i: ApiSaveExamInput!){ saveExam(input:$i){ id } }'
GENERATE = 'mutation($e: ID!){ generateExamForms(exam:$e){ success forms overlap shortages { type difficulty count available } } }'
EXAM = """query($e: ID!){ exam(exam:$e){ data { exam { _id status closesAt resultsReleasedAt voided { question policy }
          counts { forms questions totalScore started submitted graded toReview } }
          forms { index totalScore questions { _id source type difficulty score correctOption correctBoolean
                  options { _id } rubric { _id score } } } } } }"""
ATTEMPTS = 'query($i: ApiFindExamAttemptsInput!){ examAttempts(input:$i){ data { _id platformAccount name formIndex status score maxScore toReview } } }'
QUEUE = 'query($e: ID!){ examGradingQueue(exam:$e){ data { source answers ungraded review } } }'
QUEUE_ANSWERS = """query($i: ApiGradingAnswersInput!){ examGradingAnswers(input:$i){ question { rubric { _id score } }
                   data { attempt name answer { question text score aiScore source needsReview reason confidence } }
                   pagination { totalItems } } }"""
GRADE = 'mutation($i: ApiGradeAnswerInput!){ gradeExamAnswer(input:$i){ success } }'
STATS = 'query($e: ID!){ examStats(exam:$e){ data { graded average distribution forms { index attempts } questions { source successRate graded voided } } } }'

STORE_FIELDS = """{ _id title closed now attempt { status startedAt dueAt submittedAt } result { score maxScore } answersRevealed
                  questions { _id type text score options { _id text } answerOption answerBoolean answerText
                              earned voided correctOption correctBoolean modelAnswer explanation reason } }"""
MY = 'query($h: String!){ myExams(host:$h){ data ' + STORE_FIELDS + ' } }'
STORE = 'query($h: String!, $e: ID!){ storeExam(host:$h, exam:$e){ data ' + STORE_FIELDS + ' } }'
START = 'mutation($h: String!, $e: ID!){ startExam(host:$h, exam:$e){ data ' + STORE_FIELDS + ' } }'
ANSWER = 'mutation($h: String!, $i: ApiSaveExamAnswerInput!){ saveExamAnswer(host:$h, input:$i){ success } }'
SUBMIT = 'mutation($h: String!, $e: ID!){ submitExam(host:$h, exam:$e){ data ' + STORE_FIELDS + ' } }'


def mcq(text, difficulty='EASY', **extra):
    return {'type': 'MCQ', 'difficulty': difficulty, 'score': 2, 'text': text,
            'options': ['أ', 'ب', 'ج'], 'correctIndex': 1, **extra}


def new_exam(**fields):
    exam = am(SAVE_EXAM, {'i': {'title': f'امتحان e2e {RUN}', **fields}})['saveExam']['id']
    state['exams'].append(exam)
    return exam


def detail(exam):
    return am(EXAM, {'e': exam})['exam']['data']


def answer_all(student, exam_id, paper, forms, essay_text):
    key = {question['_id']: question for form in forms for question in form['questions']}
    for question in paper['questions']:
        truth = key[question['_id']]
        body = {'exam': exam_id, 'question': question['_id']}
        if question['type'] == 'MCQ':
            body['option'] = truth['correctOption']
        elif question['type'] == 'TRUE_FALSE':
            body['boolean'] = truth['correctBoolean']
        else:
            body['text'] = essay_text
        must(ANSWER, {'h': HOST, 'i': body}, student)


try:
    bank = am(SAVE_BANK, {'i': {'name': f'بنك e2e {RUN}'}})['saveQuestionBank']['id']
    state['banks'].append(bank)

    c.rejects('بنك من غير اسم', a(SAVE_BANK, {'i': {'name': '  '}}))
    c.rejects('اختياري من غير اختيار صح', a(SAVE_Q, {'i': {'bank': bank, **mcq('س'), 'correctIndex': 9}}))
    c.rejects('اختياري باختيار واحد', a(SAVE_Q, {'i': {'bank': bank, **mcq('س'), 'options': ['أ']}}))
    c.rejects('صح/غلط من غير إجابة', a(SAVE_Q, {'i': {'bank': bank, 'type': 'TRUE_FALSE', 'difficulty': 'EASY', 'score': 1, 'text': 'س'}}))
    c.rejects('مقالي من غير إجابة ولا نقاط', a(SAVE_Q, {'i': {'bank': bank, 'type': 'ESSAY', 'difficulty': 'HARD', 'score': 4, 'text': 'س'}}))
    c.rejects('درجة سالبة', a(SAVE_Q, {'i': {'bank': bank, **mcq('س'), 'score': -1}}))

    for n in range(6):
        am(SAVE_Q, {'i': {'bank': bank, **mcq(f'اختياري سهل {n} {RUN}'), 'tags': ['باب ١']}})
    for n in range(4):
        am(SAVE_Q, {'i': {'bank': bank, 'type': 'TRUE_FALSE', 'difficulty': 'MEDIUM', 'score': 1,
                          'text': f'صح وغلط {n} {RUN}', 'correctBoolean': n % 2 == 0}})
    essay_id = am(SAVE_Q, {'i': {'bank': bank, 'type': 'ESSAY', 'difficulty': 'HARD', 'score': 99, 'text': f'اشرح قانون نيوتن الثاني {RUN}',
                                 'modelAnswer': 'القوة تساوي الكتلة في العجلة',
                                 'rubric': [{'text': 'العلاقة بين القوة والكتلة والعجلة', 'score': 2}, {'text': 'الصيغة F=ma', 'score': 1}]}})['saveQuestion']['id']

    rows = am(QUESTIONS, {'i': {'bank': bank, 'type': 'ESSAY'}})['questions']['data']
    c.check('درجة المقالي مجموع نقاطه مش الرقم المبعوت', rows and rows[0]['score'] == 3, rows)
    c.check('الفلتر بالنوع', len(rows) == 1 and rows[0]['_id'] == essay_id, rows)

    first = am(QUESTIONS, {'i': {'bank': bank, 'type': 'MCQ', 'limit': 1}})['questions']['data'][0]
    c.check('الاختيار الصح id من اختياراته', first['correctOption'] in [o['_id'] for o in first['options']], first)
    am(SAVE_Q, {'i': {'bank': bank, 'question': first['_id'], 'type': 'TRUE_FALSE', 'difficulty': 'EASY', 'score': 1,
                      'text': first['text'], 'correctBoolean': True}})
    changed = [r for r in am(QUESTIONS, {'i': {'bank': bank, 'type': 'TRUE_FALSE', 'difficulty': 'EASY'}})['questions']['data'] if r['_id'] == first['_id']]
    c.check('تغيير النوع بيشيل الاختيارات', changed and changed[0]['options'] == [] and changed[0]['correctOption'] is None, changed)
    am(SAVE_Q, {'i': {'bank': bank, 'question': first['_id'], **mcq(first['text'])}})

    sheet = [
        {'type': 'اختياري', 'difficulty': 'صعب', 'score': '٣', 'text': f'مستورد صعب ١ {RUN}', 'options': ['س', 'ص', 'ع'], 'answer': '2', 'tags': 'باب ٢، مراجعة'},
        {'type': 'اختيار من متعدد', 'difficulty': 'صعب', 'score': '3', 'text': f'مستورد صعب ٢ {RUN}', 'options': ['س', 'ص'], 'answer': 'ص'},
        {'type': 'صح وغلط', 'difficulty': 'سهل', 'score': '1', 'text': f'مستورد صح {RUN}', 'answer': 'صح'},
        {'type': 'مقالي', 'difficulty': 'متوسّط', 'score': '5', 'text': f'مستورد مقالي {RUN}', 'answer': 'إجابة', 'rubric': 'نقطة أولى = 2\nالصيغة F=ma = 1'},
        {'type': 'اختياري', 'difficulty': 'صعب', 'score': 'كتير', 'text': '', 'options': ['س'], 'answer': '5'},
        {'type': 'لغز', 'difficulty': 'سهل', 'score': '1', 'text': 'نوع غلط', 'answer': 'x'},
        {'type': 'اختياري', 'difficulty': 'سهل', 'score': '2', 'text': f'اختياري   سهل 0 {RUN}', 'options': ['أ', 'ب'], 'answer': '1'},
    ]
    before = am(BANKS, {'b': bank})['questionBanks']['data'][0]['questions']
    preview = am(IMPORT, {'i': {'bank': bank, 'rows': sheet, 'apply': False, 'skipDuplicates': True}})['importQuestions']['data']
    c.check('المعاينة: ٤ سليم من ٧', (preview['total'], preview['valid'], preview['imported']) == (7, 4, 0), preview)
    c.check('المعاينة مابتكتبش', am(BANKS, {'b': bank})['questionBanks']['data'][0]['questions'] == before)
    c.check('صفّين غلط بأرقامهم في الشيت', [i['row'] for i in preview['issues']] == [6, 7], preview['issues'])
    c.check('الصف الغلط بيرجّع كل أخطائه مش أولها', len(preview['issues'][0]['errors']) >= 3, preview['issues'][0])
    c.check('المكرّر بيتكشف رغم فرق المسافات', preview['duplicates'] == [8], preview['duplicates'])

    c.rejects('الكل أو لا شيء: التنفيذ وفيه صف غلط مرفوض', a(IMPORT, {'i': {'bank': bank, 'rows': sheet, 'apply': True, 'skipDuplicates': True}}))
    c.check('ومفيش سؤال اتضاف', am(BANKS, {'b': bank})['questionBanks']['data'][0]['questions'] == before)

    fixed = [row for index, row in enumerate(sheet) if index not in (4, 5)]
    done = am(IMPORT, {'i': {'bank': bank, 'rows': fixed, 'apply': True, 'skipDuplicates': True}})['importQuestions']['data']
    c.check('بعد التصليح: السليم كله بيدخل والمكرّر بيتخطّى', done['imported'] == 4 and done['duplicates'] == [6], done)
    again = am(IMPORT, {'i': {'bank': bank, 'rows': fixed, 'apply': True, 'skipDuplicates': True}})['importQuestions']['data']
    c.check('إعادة الاستيراد مابتكرّرش', again['imported'] == 0 and len(again['duplicates']) == 5, again)

    imported = am(QUESTIONS, {'i': {'bank': bank, 'search': f'مستورد مقالي {RUN}'}})['questions']['data'][0]
    c.check('نقاط التصحيح اتقرت والمعادلة جوّه النص سليمة',
            [(p['text'], p['score']) for p in imported['rubric']] == [('نقطة أولى', 2), ('الصيغة F=ma', 1)], imported['rubric'])
    hard = am(QUESTIONS, {'i': {'bank': bank, 'tag': 'مراجعة'}})['questions']['data']
    c.check('الأرقام الهندية والوسوم بالفاصلة العربية', len(hard) == 1 and hard[0]['score'] == 3 and hard[0]['tags'] == ['باب ٢', 'مراجعة'], hard)
    by_text = am(QUESTIONS, {'i': {'bank': bank, 'search': f'مستورد صعب ٢ {RUN}'}})['questions']['data'][0]
    c.check('الإجابة بنص الاختيار', [o['_id'] for o in by_text['options']].index(by_text['correctOption']) == 1, by_text)

    slots = {(s['type'], s['difficulty']): s['count'] for s in am(BANKS, {'b': bank})['questionBanks']['data'][0]['slots']}
    c.check('عدّ الخانات', slots == {('MCQ', 'EASY'): 6, ('TRUE_FALSE', 'MEDIUM'): 4, ('ESSAY', 'HARD'): 1, ('MCQ', 'HARD'): 2,
                                    ('TRUE_FALSE', 'EASY'): 1, ('ESSAY', 'MEDIUM'): 1}, slots)

    XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    UPLOAD = 'mutation($i: ApiCreateQuestionImportUploadInput!){ createQuestionImportUpload(input:$i){ data { uploadUrl key } } }'
    FILE = """mutation($i: ApiImportQuestionsFileInput!){ importQuestionsFile(input:$i){ data { total valid imported duplicates
              issues { row errors } } } }"""

    def put_sheet(body, target=None):
        slot = am(UPLOAD, {'i': {'bank': target or bank, 'mimetype': XLSX, 'sizeInBytes': len(body)}})['createQuestionImportUpload']['data']
        urllib.request.urlopen(urllib.request.Request(slot['uploadUrl'], body, {'content-type': XLSX}, method='PUT'), timeout=30)
        return slot['key']

    fixture = lambda name: open(os.path.join(HERE, 'fixtures', name), 'rb').read()

    template = am('query{ questionImportTemplate { data { filename mimetype content } } }')['questionImportTemplate']['data']
    template_bytes = base64.b64decode(template['content'])
    c.check('القالب ملف xlsx حقيقي', template['filename'].endswith('.xlsx') and template_bytes[:2] == b'PK' and len(template_bytes) > 5000, len(template_bytes))

    c.rejects('نوع ملف غير xlsx', a(UPLOAD, {'i': {'bank': bank, 'mimetype': 'text/csv', 'sizeInBytes': 100}}))
    c.rejects('ملف أكبر من الحدّ', a(UPLOAD, {'i': {'bank': bank, 'mimetype': XLSX, 'sizeInBytes': 6 * 1024 * 1024}}))
    c.rejects('رابط رفع لبنك منصّة تانية', q(UPLOAD, {'i': {'bank': bank, 'mimetype': XLSX, 'sizeInBytes': 100}}, token, B))

    data, err = a(FILE, {'i': {'bank': bank, 'key': put_sheet(template_bytes), 'apply': False, 'skipDuplicates': True}})
    c.check('القالب الفاضي: «مافيهوش أسئلة» والأمثلة مابتتستوردش', err and 'لا يحتوي على أسئلة' in str(err), err or data)

    data, err = a(FILE, {'i': {'bank': bank, 'key': put_sheet(fixture('questions-missing-columns.xlsx')), 'apply': False, 'skipDuplicates': True}})
    c.check('عمود مطلوب غايب بيتقال باسمه', err and 'المستوى' in str(err) and 'الإجابة الصح' in str(err), err or data)
    data, err = a(FILE, {'i': {'bank': bank, 'key': put_sheet(b'PK-not-really-a-workbook' * 10), 'apply': False, 'skipDuplicates': True}})
    c.check('ملف مش إكسيل سليم', err and 'xlsx' in str(err), err or data)

    bad_key = put_sheet(fixture('questions.xlsx'))
    before = am(BANKS, {'b': bank})['questionBanks']['data'][0]['questions']
    seen = am(FILE, {'i': {'bank': bank, 'key': bad_key, 'apply': False, 'skipDuplicates': True}})['importQuestionsFile']['data']
    c.check('معاينة الملف: ٤ سليم من ٥ (الصف الفاضي اتخطّى)', (seen['total'], seen['valid'], seen['imported']) == (5, 4, 0), seen)
    c.check('الغلط برقم صفّه في الإكسيل', [i['row'] for i in seen['issues']] == [6] and len(seen['issues'][0]['errors']) >= 3, seen['issues'])
    data, err = a(FILE, {'i': {'bank': bank, 'key': bad_key, 'apply': True, 'skipDuplicates': True}})
    c.check('الكل أو لا شيء: ملف فيه صف غلط مايتضافش منه حاجة', err and 'لم يُضف أي سؤال' in str(err), err or data)
    c.check('والبنك زي ما هو', am(BANKS, {'b': bank})['questionBanks']['data'][0]['questions'] == before)

    key = put_sheet(fixture('questions-clean.xlsx'))
    clean = am(FILE, {'i': {'bank': bank, 'key': key, 'apply': False, 'skipDuplicates': True}})['importQuestionsFile']['data']
    c.check('الملف بعد التصليح: ٤ سليم ومفيش غلط', (clean['valid'], clean['issues']) == (4, []), clean)

    other = am(SAVE_BANK, {'i': {'name': f'بنك تاني e2e {RUN}'}})['saveQuestionBank']['id']
    state['banks'].append(other)
    c.rejects('مفتاح بنك مايتستوردش في بنك تاني', a(FILE, {'i': {'bank': other, 'key': key, 'apply': True, 'skipDuplicates': True}}))
    c.rejects('ولا من منصّة تانية', q(FILE, {'i': {'bank': bank, 'key': key, 'apply': True, 'skipDuplicates': True}}, token, B))
    c.rejects('مفتاح برّه مجلد الاستيراد', a(FILE, {'i': {'bank': bank, 'key': 'private/platforms/x/media/a.xlsx', 'apply': False, 'skipDuplicates': True}}))

    applied = am(FILE, {'i': {'bank': bank, 'key': key, 'apply': True, 'skipDuplicates': True}})['importQuestionsFile']['data']
    c.check('نفس المفتاح للتنفيذ: اتضاف ٤', applied['imported'] == 4, applied)
    from_file = am(QUESTIONS, {'i': {'bank': bank, 'search': 'ملف e2e'}})['questions']['data']
    essay_row = next(r for r in from_file if r['type'] == 'ESSAY')
    c.check('الأعمدة اتقرت بعناوينها رغم الترتيب المختلف', len(from_file) == 4 and essay_row['score'] == 3 and essay_row['tags'] == ['ملف', 'مقالي'], essay_row)
    c.check('والاختياري بإجابته بالنص', any(r['type'] == 'MCQ' and r['difficulty'] == 'HARD' and [o['_id'] for o in r['options']].index(r['correctOption']) == 1 for r in from_file), from_file)
    c.rejects('الملف اتمسح بعد الإضافة', a(FILE, {'i': {'bank': bank, 'key': key, 'apply': False, 'skipDuplicates': True}}))
    again_key = put_sheet(fixture('questions-clean.xlsx'))
    twice = am(FILE, {'i': {'bank': bank, 'key': again_key, 'apply': True, 'skipDuplicates': True}})['importQuestionsFile']['data']
    c.check('رفع نفس الملف تاني مابيكرّرش', twice['imported'] == 0 and len(twice['duplicates']) == 4, twice)
    am('mutation($q: [ID!]!){ deleteQuestions(questions:$q){ success } }', {'q': [r['_id'] for r in from_file]})

    exam = new_exam(gradingMode='MANUAL', resultPolicy='MANUAL', reveal='ANSWERS', shuffleQuestions=True)
    c.rejects('نشر من غير نماذج', a('mutation($e: ID!){ publishExam(exam:$e){ success } }', {'e': exam}))

    blueprint = lambda **slots_: {'bank': bank, 'forms': 2, 'slots': [{'type': t, 'difficulty': d, 'count': n} for (t, d), n in slots_['s'].items()]}
    am(SAVE_EXAM, {'i': {'exam': exam, 'blueprint': blueprint(s={('MCQ', 'EASY'): 3, ('MCQ', 'HARD'): 5, ('ESSAY', 'HARD'): 1})}})
    short = am(GENERATE, {'e': exam})['generateExamForms']
    c.check('النقص بيوقّف التوليد', short['success'] is False and short['forms'] == 0, short)
    c.check('وبيقول ناقص إيه بالظبط', short['shortages'] == [{'type': 'MCQ', 'difficulty': 'HARD', 'count': 5, 'available': 2}], short['shortages'])

    am(SAVE_EXAM, {'i': {'exam': exam, 'blueprint': blueprint(s={('MCQ', 'EASY'): 3, ('TRUE_FALSE', 'MEDIUM'): 2, ('ESSAY', 'HARD'): 1})}})
    made = am(GENERATE, {'e': exam})['generateExamForms']
    forms = detail(exam)['forms']
    c.check('نموذجين', made['forms'] == 2 and len(forms) == 2, made)
    c.check('متكافئين في الدرجة', [f['totalScore'] for f in forms] == [11, 11], [f['totalScore'] for f in forms])
    c.check('ونفس التوزيع', all(sorted(q_['type'] for q_ in f['questions']) == ['ESSAY', 'MCQ', 'MCQ', 'MCQ', 'TRUE_FALSE', 'TRUE_FALSE'] for f in forms))
    objective = [set(q_['source'] for q_ in f['questions'] if q_['type'] != 'ESSAY') for f in forms]
    c.check('الموضوعي من غير سؤال مشترك', not (objective[0] & objective[1]), objective)
    c.check('المقالي الوحيد متكرّر والنسبة بتقول كده', made['overlap'] > 0, made)

    target = next(q_ for q_ in forms[0]['questions'] if q_['type'] == 'ESSAY')
    c.rejects('تبديل من خانة مافيهاش غيره', a('mutation($e: ID!, $i: Int!, $q: ID!){ swapExamFormQuestion(exam:$e, index:$i, question:$q){ success } }',
                                      {'e': exam, 'i': 0, 'q': target['_id']}))
    easy = next(q_ for q_ in forms[0]['questions'] if q_['type'] == 'MCQ')
    am('mutation($e: ID!, $i: Int!, $q: ID!){ swapExamFormQuestion(exam:$e, index:$i, question:$q){ success } }', {'e': exam, 'i': 0, 'q': easy['_id']})
    swapped = detail(exam)['forms'][0]
    c.check('التبديل جاب سؤالًا تاني من نفس الخانة', easy['source'] not in [q_['source'] for q_ in swapped['questions']] and swapped['totalScore'] == 11, swapped)

    c.rejects('نشر من غير مواعيد', a('mutation($e: ID!){ publishExam(exam:$e){ success } }', {'e': exam}))
    c.rejects('قفل قبل الفتح', a(SAVE_EXAM, {'i': {'exam': exam, 'opensAt': iso(timedelta(hours=2)), 'closesAt': iso(timedelta(hours=1))}}))
    am(SAVE_EXAM, {'i': {'exam': exam, 'opensAt': iso(timedelta(minutes=-1)), 'closesAt': iso(timedelta(hours=1)), 'durationMin': 30}})

    s1 = student_token(HOST)
    s2 = student_token(HOST, email=STUDENT2_EMAIL)
    c.check('المسوّدة مش في امتحانات الطالب', exam not in [e['_id'] for e in must(MY, {'h': HOST}, s1)['myExams']['data']])
    c.rejects('ولا بتتفتح بالـid', q(STORE, {'h': HOST, 'e': exam}, s1))

    am('mutation($e: ID!){ publishExam(exam:$e){ success } }', {'e': exam})
    c.rejects('المنشور مابيتعدّلش', a(SAVE_EXAM, {'i': {'exam': exam, 'title': 'تاني'}}))
    c.rejects('ولا بيتولّد تاني', a(GENERATE, {'e': exam}))
    c.rejects('ولا بيتحذف وهو مفتوح', a('mutation($e: ID!){ deleteExam(exam:$e){ success } }', {'e': exam}))
    forms = detail(exam)['forms']

    listed = next((e for e in must(MY, {'h': HOST}, s1)['myExams']['data'] if e['_id'] == exam), None)
    c.check('المنشور ظاهر للطالب', listed and listed['attempt'] is None and listed['questions'] == [], listed)
    c.check('قبل البدء مفيش أسئلة', must(STORE, {'h': HOST, 'e': exam}, s1)['storeExam']['data']['questions'] == [])

    p1 = must(START, {'h': HOST, 'e': exam}, s1)['startExam']['data']
    p2 = must(START, {'h': HOST, 'e': exam}, s2)['startExam']['data']
    c.check('ستّ أسئلة', len(p1['questions']) == 6, len(p1['questions']))
    c.check('ولا حقل إجابة صح طالع', all(q_[f] is None for q_ in p1['questions'] for f in ('correctOption', 'correctBoolean', 'modelAnswer', 'explanation', 'earned')), p1['questions'][0])
    ids = lambda paper: set(q_['_id'] for q_ in paper['questions'])
    form_of = lambda paper: next(f['index'] for f in forms if ids(paper) == set(q_['_id'] for q_ in f['questions']))
    c.check('كل طالب نموذج — بالدور', {form_of(p1), form_of(p2)} == {0, 1}, (form_of(p1), form_of(p2)))
    due = datetime.fromisoformat(p1['attempt']['dueAt'].replace('Z', '+00:00')) - datetime.fromisoformat(p1['attempt']['startedAt'].replace('Z', '+00:00'))
    c.check('آخر ميعاد = البدء + المدّة', abs(due.total_seconds() - 1800) < 2, due)

    again = must(START, {'h': HOST, 'e': exam}, s1)['startExam']['data']
    c.check('«ابدأ» تاني = نفس المحاولة بنفس الترتيب', [q_['_id'] for q_ in again['questions']] == [q_['_id'] for q_ in p1['questions']]
            and again['attempt']['startedAt'] == p1['attempt']['startedAt'])

    one = next(q_ for q_ in p1['questions'] if q_['type'] == 'MCQ')
    foreign = next(q_ for q_ in p2['questions'] if q_['type'] == 'MCQ')
    c.rejects('اختيار من سؤال تاني', q(ANSWER, {'h': HOST, 'i': {'exam': exam, 'question': one['_id'], 'option': foreign['options'][0]['_id']}}, s1))
    c.rejects('سؤال من نموذج طالب تاني', q(ANSWER, {'h': HOST, 'i': {'exam': exam, 'question': foreign['_id'], 'option': foreign['options'][0]['_id']}}, s1))

    answer_all(s1, exam, p1, forms, 'القوه بتساوي الكتله في العجله F=ma')
    saved = must(STORE, {'h': HOST, 'e': exam}, s1)['storeExam']['data']
    c.check('الإجابات محفوظة وبترجع', all(q_['answerOption'] or q_['answerBoolean'] is not None or q_['answerText'] for q_ in saved['questions']), saved['questions'])

    out = must(SUBMIT, {'h': HOST, 'e': exam}, s1)['submitExam']['data']
    c.check('اتسلّم', out['attempt']['status'] == 'SUBMITTED', out['attempt'])
    c.check('النتيجة مش ظاهرة (مقالي + إعلان يدوي)', out['result'] is None and out['questions'] == [], out)
    c.rejects('الحفظ بعد التسليم', q(ANSWER, {'h': HOST, 'i': {'exam': exam, 'question': one['_id'], 'option': one['options'][0]['_id']}}, s1))
    c.check('التسليم تاني مش خطأ', must(SUBMIT, {'h': HOST, 'e': exam}, s1)['submitExam']['data']['attempt']['submittedAt'] == out['attempt']['submittedAt'])

    sid1, sid2 = student_id(HOST, s1), student_id(HOST, s2)
    table = {r['platformAccount']: r for r in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data']}
    c.check('الموضوعي اتصحّح بالكود: ٨ من ١١', table[sid1]['score'] == 8 and table[sid1]['maxScore'] == 11, table[sid1])
    c.check('والمقالي مستنّي', table[sid1]['status'] == 'SUBMITTED' and table[sid1]['toReview'] == 1, table[sid1])
    c.check('اللي لسه بيمتحن ظاهر', table[sid2]['status'] == 'IN_PROGRESS', table[sid2])
    c.check('الأسماء مربوطة', table[sid1]['name'], table[sid1])

    queue = am(QUEUE, {'e': exam})['examGradingQueue']['data']
    c.check('سؤال مقالي واحد في الطابور بإجابة', len(queue) == 1 and (queue[0]['answers'], queue[0]['ungraded']) == (1, 1), queue)
    source = queue[0]['source']
    pending = am(QUEUE_ANSWERS, {'i': {'exam': exam, 'source': source}})['examGradingAnswers']
    row = pending['data'][0]
    points = pending['question']['rubric']
    c.check('الإجابة بنصّها ومن غير درجة', row['answer']['text'].startswith('القوه') and row['answer']['score'] is None, row)

    c.rejects('درجة فوق درجة السؤال', a(GRADE, {'i': {'exam': exam, 'attempt': row['attempt'], 'question': row['answer']['question'], 'score': 50}}))
    c.rejects('إعلان قبل القفل', a('mutation($e: ID!){ releaseExamResults(exam:$e){ success } }', {'e': exam}))
    am(GRADE, {'i': {'exam': exam, 'attempt': row['attempt'], 'question': row['answer']['question'], 'comment': 'ناقص الاتجاه',
                     'marks': [{'point': points[0]['_id'], 'state': 'PARTIAL'}, {'point': points[1]['_id'], 'state': 'MET'}]}})
    table = {r['platformAccount']: r for r in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data']}
    c.check('الدرجة من النقاط: نص ٢ + ١ = ٢', table[sid1]['score'] == 10, table[sid1])
    c.check('والمحاولة اتقفلت', table[sid1]['status'] == 'GRADED' and table[sid1]['toReview'] == 0, table[sid1])
    c.check('الطابور فضي', am(QUEUE_ANSWERS, {'i': {'exam': exam, 'source': source}})['examGradingAnswers']['pagination']['totalItems'] == 0)
    c.check('لسه مش ظاهرة للطالب قبل الإعلان', must(STORE, {'h': HOST, 'e': exam}, s1)['storeExam']['data']['result'] is None)

    half = next(q_ for q_ in p2['questions'] if q_['type'] == 'MCQ')
    truth = next(q_ for f in forms for q_ in f['questions'] if q_['_id'] == half['_id'])
    must(ANSWER, {'h': HOST, 'i': {'exam': exam, 'question': half['_id'], 'option': truth['correctOption']}}, s2)

    am('mutation($e: ID!){ closeExam(exam:$e){ success } }', {'e': exam})
    table = {r['platformAccount']: r for r in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data']}
    c.check('القفل سلّم اللي لسه بيمتحن باللي اتحفظ', table[sid2]['status'] == 'GRADED' and table[sid2]['score'] == 2, table[sid2])
    c.rejects('الحفظ بعد القفل', q(ANSWER, {'h': HOST, 'i': {'exam': exam, 'question': half['_id'], 'option': truth['correctOption']}}, s2))

    am('mutation($e: ID!){ releaseExamResults(exam:$e){ success } }', {'e': exam})
    seen = must(STORE, {'h': HOST, 'e': exam}, s1)['storeExam']['data']
    c.check('بعد الإعلان: النتيجة ١٠ من ١١', seen['result'] == {'score': 10, 'maxScore': 11}, seen['result'])
    c.check('والإجابات الصح ظهرت (مسموح + مقفول)', seen['answersRevealed'] and all(q_['earned'] is not None for q_ in seen['questions']), seen['questions'][:1])
    essay = next(q_ for q_ in seen['questions'] if q_['type'] == 'ESSAY')
    c.check('المقالي بدرجته وتعليق المدرّس والإجابة النموذجية', (essay['earned'], essay['reason']) == (2, 'ناقص الاتجاه') and essay['modelAnswer'], essay)

    stats = am(STATS, {'e': exam})['examStats']['data']
    c.check('التحليل: مصحّحين اتنين', stats['graded'] == 2 and sum(stats['distribution']) == 2, stats)
    c.check('محاولة لكل نموذج', sorted(f['attempts'] for f in stats['forms']) == [1, 1], stats['forms'])

    am('mutation($i: ApiVoidQuestionInput!){ voidExamQuestion(input:$i){ success } }', {'i': {'exam': exam, 'source': source, 'policy': 'FULL_MARKS'}})
    table = {r['platformAccount']: r for r in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data']}
    c.check('الدرجة الكاملة للكل', (table[sid1]['score'], table[sid2]['score']) == (11, 5), (table[sid1], table[sid2]))
    am('mutation($i: ApiVoidQuestionInput!){ voidExamQuestion(input:$i){ success } }', {'i': {'exam': exam, 'source': source, 'policy': 'DROP'}})
    table = {r['platformAccount']: r for r in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data']}
    c.check('الشيل من المجموع: ٨ من ٨', (table[sid1]['score'], table[sid1]['maxScore']) == (8, 8), table[sid1])
    am('mutation($i: ApiVoidQuestionInput!){ voidExamQuestion(input:$i){ success } }', {'i': {'exam': exam, 'source': source}})
    table = {r['platformAccount']: r for r in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data']}
    c.check('الرجوع في الإلغاء بيرجّع الدرجة', (table[sid1]['score'], table[sid1]['maxScore']) == (10, 11), table[sid1])

    quick = new_exam(resultPolicy='IMMEDIATE', reveal='ANSWERS', opensAt=iso(timedelta(minutes=-1)), closesAt=iso(timedelta(hours=1)))
    picks = [r['_id'] for r in am(QUESTIONS, {'i': {'bank': bank, 'type': 'MCQ', 'difficulty': 'EASY', 'limit': 2}})['questions']['data']]
    am('mutation($i: ApiSetExamFormInput!){ setExamForm(input:$i){ id } }', {'i': {'exam': quick, 'questions': picks}})
    c.rejects('سؤال مش من المنصّة في نموذج يدوي', a('mutation($i: ApiSetExamFormInput!){ setExamForm(input:$i){ id } }', {'i': {'exam': quick, 'questions': ['0' * 24]}}))
    am('mutation($e: ID!){ publishExam(exam:$e){ success } }', {'e': quick})
    quick_forms = detail(quick)['forms']
    paper = must(START, {'h': HOST, 'e': quick}, s1)['startExam']['data']
    answer_all(s1, quick, paper, quick_forms, '')
    result = must(SUBMIT, {'h': HOST, 'e': quick}, s1)['submitExam']['data']
    c.check('موضوعي + فوري: النتيجة لحظة التسليم', result['result'] == {'score': 4, 'maxScore': 4}, result['result'])
    c.check('لكن الإجابات الصح مش قبل القفل', result['answersRevealed'] is False and result['questions'] == [], result)

    a('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': f'امتحان {RUN}'}})
    group = next(g for g in am('query{ studentGroups { groups { _id name } } }')['studentGroups']['groups'] if g['name'] == f'امتحان {RUN}')
    state['groups'].append(group['_id'])
    gated = new_exam(audience='GROUP', group=group['_id'], opensAt=iso(timedelta(minutes=-1)), closesAt=iso(timedelta(hours=1)))
    am('mutation($i: ApiSetExamFormInput!){ setExamForm(input:$i){ id } }', {'i': {'exam': gated, 'questions': picks}})
    am('mutation($e: ID!){ publishExam(exam:$e){ success } }', {'e': gated})
    c.check('امتحان مجموعة مش في قايمة اللي برّاها', gated not in [e['_id'] for e in must(MY, {'h': HOST}, s1)['myExams']['data']])
    c.rejects('ولا بيبدأه', q(START, {'h': HOST, 'e': gated}, s1))
    am('mutation($i: ApiSetGroupMembersInput!){ setGroupMembers(input:$i){ affected } }', {'i': {'group': group['_id'], 'students': [sid1], 'member': True}})
    c.check('دخل المجموعة ← الامتحان ظهر', gated in [e['_id'] for e in must(MY, {'h': HOST}, s1)['myExams']['data']])

    c.check('منصّة تانية ماتشوفش البنك', all(b['_id'] != bank for b in must(BANKS, None, token, B)['questionBanks']['data']))
    c.rejects('ولا أسئلته', q(QUESTIONS, {'i': {'bank': bank}}, token, B))
    c.rejects('ولا الامتحان', q(EXAM, {'e': exam}, token, B))
    c.rejects('ولا نتايجه', q(ATTEMPTS, {'i': {'exam': exam}}, token, B))
    c.rejects('ولا تبني امتحانًا على بنكها', q(SAVE_EXAM, {'i': {'title': 'x', 'blueprint': {'bank': bank}}}, token, B))
    c.rejects('الطالب مايقراش أسئلة البنك', q(QUESTIONS, {'i': {'bank': bank}}, s1, A))
    c.rejects('ولا نماذج الامتحان', q(EXAM, {'e': exam}, s1, A))
    c.rejects('ولا يحطّ درجة', q(GRADE, {'i': {'exam': exam, 'attempt': row['attempt'], 'question': row['answer']['question'], 'score': 3}}, s1, A))
    c.rejects('من غير جلسة', q(MY, {'h': HOST}))

    if os.environ.get('AI'):
        ai = new_exam(gradingMode='AI_REVIEW', resultPolicy='IMMEDIATE', opensAt=iso(timedelta(minutes=-1)), closesAt=iso(timedelta(hours=1)))
        am('mutation($i: ApiSetExamFormInput!){ setExamForm(input:$i){ id } }', {'i': {'exam': ai, 'questions': [essay_id]}})
        am('mutation($e: ID!){ publishExam(exam:$e){ success } }', {'e': ai})
        ai_forms = detail(ai)['forms']
        same = 'القوة المحصلة تساوي حاصل ضرب الكتلة في العجلة، يعني F = m × a'
        for student, text in ((s1, same), (s2, '  القوة المحصلة تساوي حاصل ضرب الكتلة في العجلة يعني F = m × a ')):
            answer_all(student, ai, must(START, {'h': HOST, 'e': ai}, student)['startExam']['data'], ai_forms, text)
            must(SUBMIT, {'h': HOST, 'e': ai}, student)

        plan = am('query($e: ID!){ examAiGradingPlan(exam:$e){ data { pending unique calls overCap } } }', {'e': ai})['examAiGradingPlan']['data']
        c.check('التقدير: إجابتين متطابقتين = واحدة للنموذج في نداء', (plan['pending'], plan['unique'], plan['calls']) == (2, 1, 1), plan)

        am('mutation($e: ID!){ closeExam(exam:$e){ success } }', {'e': ai})
        ai_source = ai_forms[0]['questions'][0]['source']
        graded, deadline = [], time.time() + 90
        while time.time() < deadline:
            graded = am(QUEUE_ANSWERS, {'i': {'exam': ai, 'source': ai_source, 'all': True}})['examGradingAnswers']['data']
            if graded and all(r['answer']['score'] is not None for r in graded):
                break
            time.sleep(3)
        c.check('النموذج صحّح الاتنين', len(graded) == 2 and all(r['answer']['source'] == 'AI' for r in graded), graded)
        c.check('بنفس الدرجة (نتيجة واحدة اتوزّعت)', len({r['answer']['score'] for r in graded}) == 1, [r['answer']['score'] for r in graded])
        c.check('إجابة صح كاملة = الدرجة كاملة', graded and graded[0]['answer']['score'] == 3, graded[:1])
        c.check('وضع المراجعة: مستنّية موافقة', all(r['answer']['needsReview'] for r in graded), graded)
        c.check('لسه مش ظاهرة للطالب', must(STORE, {'h': HOST, 'e': ai}, s1)['storeExam']['data']['result'] is None)

        usage = am('query($e: ID!){ exam(exam:$e){ data { exam { aiUsage { calls answers skipped estimatedTokens } } } } }', {'e': ai})['exam']['data']['exam']['aiUsage']
        c.check('نداء واحد لإجابة واحدة، والتانية من غير نداء', (usage['calls'], usage['answers'], usage['skipped']) == (1, 1, 1), usage)
        print('   ↳ توكنز تقديرية للنداء:', usage['estimatedTokens'])

        approved = am('mutation($e: ID!){ approveAiGrades(exam:$e){ message } }', {'e': ai})['approveAiGrades']['message']
        c.check('الموافقة الجماعية', '2' in approved, approved)
        c.check('بعدها النتيجة ظهرت', must(STORE, {'h': HOST, 'e': ai}, s1)['storeExam']['data']['result'] == {'score': 3, 'maxScore': 3})
        rerun = am('mutation($e: ID!){ runExamAiGrading(exam:$e){ data { unique calls } } }', {'e': ai})['runExamAiGrading']['data']
        c.check('التشغيل تاني مابيبعتش حاجة', rerun == {'unique': 0, 'calls': 0}, rerun)
finally:
    for exam_id in state['exams']:
        q('mutation($e: ID!){ closeExam(exam:$e){ success } }', {'e': exam_id}, token, A)
        q('mutation($e: ID!){ deleteExam(exam:$e){ success } }', {'e': exam_id}, token, A)
    for group_id in state['groups']:
        q('mutation($g: ID!){ deleteStudentGroup(group:$g){ success } }', {'g': group_id}, token, A)
    for bank_id in state['banks']:
        q('mutation($b: ID!){ deleteQuestionBank(bank:$b){ success } }', {'b': bank_id}, token, A)

raise SystemExit(c.done())

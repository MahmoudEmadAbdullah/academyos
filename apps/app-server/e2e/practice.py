import sys
import time

from lib import Checks, e2e_platform, host_of, must, q, staff_token, student_token

c = Checks()
token = staff_token()
A = e2e_platform(token)
B = 'e2e-courses-b'
HOST, HOST_B = host_of(A), host_of(B)
RUN = int(time.time()) % 10**7
created = {'courses': [], 'banks': []}

SAVE_BANK = 'mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }'
SAVE_Q = 'mutation($i: ApiSaveQuestionInput!){ saveQuestion(input:$i){ id } }'
BANKS = 'query($b: ID){ questionBanks(bank:$b){ data { _id practiceEnabled practiceCourse } } }'
QUESTIONS = 'query($i: ApiFindQuestionsInput!){ questions(input:$i){ data { _id type correctOption correctBoolean options { _id } } } }'
STATS = """query($b: ID!){ bankPracticeStats(bank:$b){ stats { students activeStudents answers accuracy
             hardest { text percent } weakTopics { tag percent } } } }"""
ITEM = 'question type reason text tags answered correct correctOption correctBoolean explanation answerOption options { _id text }'
MINE = f"""query($h: String!){{ myPractice(host:$h){{ practice {{ available day
           today {{ answered correct completed items {{ {ITEM} }} }}
           streak {{ current best }} week {{ day done }}
           totals {{ answered correct questions mastered due }} topics {{ tag answered percent }} }} }} }}"""
START = f'mutation($h: String!){{ startPractice(host:$h){{ session {{ day answered completed items {{ {ITEM} }} }} }} }}'
ANSWER = f"""mutation($i: ApiAnswerPracticeInput!){{ answerPractice(input:$i){{ message streak {{ current best }}
             session {{ answered correct completed items {{ {ITEM} }} }} }} }}"""


def a(query, variables=None, platform=A):
    return q(query, variables, token, platform)


def am(query, variables=None, platform=A):
    return must(query, variables, token, platform)


def course(title, access):
    row = am('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }', {'i': {'title': f'{title} {RUN}'}})['createCourse']['course']
    created['courses'].append(row['_id'])
    lesson = am('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }', {'i': {'course': row['_id'], 'title': 'درس', 'kind': 'TEXT'}})['createLesson']['lessons'][0]['_id']
    am('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }', {'i': {'lesson': lesson, 'body': 'محتوى'}})
    am('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }', {'i': {'course': row['_id'], 'access': access}})
    am('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': row['_id']})
    return row['_id']


def bank(name):
    bank_id = am(SAVE_BANK, {'i': {'name': f'{name} {RUN}'}})['saveQuestionBank']['id']
    created['banks'].append(bank_id)
    return bank_id


def mcq(bank_id, n, tag):
    am(SAVE_Q, {'i': {'bank': bank_id, 'type': 'MCQ', 'difficulty': 'EASY', 'score': 1, 'text': f'اختياري {tag} {n} {RUN}',
                      'options': ['أ', 'ب', 'ج'], 'correctIndex': 1, 'explanation': f'شرح {n}', 'tags': [tag]}})


def tf(bank_id, n, tag):
    am(SAVE_Q, {'i': {'bank': bank_id, 'type': 'TRUE_FALSE', 'difficulty': 'MEDIUM', 'score': 1,
                      'text': f'صح أم خطأ {tag} {n} {RUN}', 'correctBoolean': True, 'tags': [tag]}})


try:
    free = course('Practice Free', 'FREE')
    paid = course('Practice Paid', 'PAID')

    main = bank('بنك تدريب')
    for n in range(6):
        mcq(main, n, 'نيوتن')
    for n in range(6):
        tf(main, n, 'طاقة')
    am(SAVE_Q, {'i': {'bank': main, 'type': 'ESSAY', 'difficulty': 'HARD', 'score': 4, 'text': f'اشرح {RUN}', 'modelAnswer': 'إجابة'}})

    locked = bank('بنك مدفوع')
    for n in range(3):
        mcq(locked, n, 'مدفوع')
    private = bank('بنك امتحانات')
    for n in range(3):
        mcq(private, n, 'سرّي')

    row = am(BANKS, {'b': main})['questionBanks']['data'][0]
    c.check('البنك مقفول للتدريب افتراضيًا', row['practiceEnabled'] is False and row['practiceCourse'] is None, row)
    c.rejects('التفعيل من غير كورس مرفوض', a(SAVE_BANK, {'i': {'bank': main, 'practiceEnabled': True}}))
    c.rejects('كورس مش موجود مرفوض', a(SAVE_BANK, {'i': {'bank': main, 'practiceEnabled': True, 'practiceCourse': '0' * 24}}))
    c.rejects('منصّة تانية ماتفعّلش بنك المنصّة دي', a(SAVE_BANK, {'i': {'bank': main, 'practiceEnabled': True, 'practiceCourse': free}}, B))

    student = student_token(HOST, phone=None, email=f'e2e-practice-{RUN}@example.com')
    before = must(MINE, {'h': HOST}, student)['myPractice']['practice']
    c.check('قبل ما أي بنك يتفتح: مفيش تدريب', before['available'] is False and before['today'] is None, before)
    c.rejects('والبدء مرفوض', q(START, {'h': HOST}, student))

    am(SAVE_BANK, {'i': {'bank': main, 'practiceEnabled': True, 'practiceCourse': free}})
    am(SAVE_BANK, {'i': {'bank': locked, 'practiceEnabled': True, 'practiceCourse': paid}})
    row = am(BANKS, {'b': main})['questionBanks']['data'][0]
    c.check('اتفعّل ومربوط بالكورس', row['practiceEnabled'] and row['practiceCourse'] == free, row)

    view = must(MINE, {'h': HOST}, student)['myPractice']['practice']
    c.check('المتاح: ١٢ سؤالًا موضوعيًّا من البنك المجاني بس — لا المقالي ولا المدفوع ولا غير المتاح',
            view['available'] and view['totals']['questions'] == 12 and view['today'] is None, view['totals'])
    c.check('من غير تاريخ: سلسلة صفر وأسبوع فاضي', view['streak'] == {'current': 0, 'best': 0} and len(view['week']) == 7 and not any(d['done'] for d in view['week']), view)

    session = must(START, {'h': HOST}, student)['startPractice']['session']
    items = session['items']
    c.check('جلسة اليوم ٨ أسئلة من غير تكرار', len(items) == 8 and len({x['question'] for x in items}) == 8, len(items))
    c.check('كلها جديدة وموضوعية', all(x['reason'] == 'NEW' and x['type'] in ('MCQ', 'TRUE_FALSE') for x in items), [x['reason'] for x in items])
    c.check('ولا إجابة صح ولا شرح طالع قبل الإجابة',
            all(x['correctOption'] is None and x['correctBoolean'] is None and x['explanation'] is None and x['correct'] is None for x in items), items[0])
    again = must(START, {'h': HOST}, student)['startPractice']['session']
    c.check('فتحها تاني = نفس الأسئلة بنفس الترتيب', [x['question'] for x in again['items']] == [x['question'] for x in items])

    truth = {x['_id']: x for x in am(QUESTIONS, {'i': {'bank': main, 'limit': 50}})['questions']['data']}

    def body(item, right=True):
        t = truth[item['question']]
        if item['type'] == 'MCQ':
            wrong = next(o['_id'] for o in t['options'] if o['_id'] != t['correctOption'])
            return {'host': HOST, 'question': item['question'], 'option': t['correctOption'] if right else wrong}
        return {'host': HOST, 'question': item['question'], 'boolean': t['correctBoolean'] if right else not t['correctBoolean']}

    first = next(x for x in items if x['type'] == 'MCQ')
    c.rejects('اختيار مش من اختيارات السؤال مرفوض', q(ANSWER, {'i': {'host': HOST, 'question': first['question'], 'option': '0' * 24}}, student))
    c.rejects('اختياري من غير اختيار مرفوض', q(ANSWER, {'i': {'host': HOST, 'question': first['question']}}, student))
    c.rejects('سؤال مش في جلسة اليوم مرفوض', q(ANSWER, {'i': {'host': HOST, 'question': '0' * 24, 'boolean': True}}, student))
    c.rejects('من غير جلسة طالب مرفوض', q(ANSWER, {'i': body(first)}))

    data, err = q(ANSWER, {'i': body(first, right=False)}, student)
    after = (data or {}).get('answerPractice', {}).get('session', {})
    mine = next((x for x in after.get('items', []) if x['question'] == first['question']), {})
    c.check('إجابة غلط: اتصحّحت، والصح والشرح ظهروا',
            mine.get('correct') is False and mine.get('correctOption') == truth[first['question']]['correctOption'] and (mine.get('explanation') or '').startswith('شرح'), err or mine)
    c.check('وباقي الأسئلة لسه مقفولة', all(x['correctOption'] is None and x['correctBoolean'] is None for x in after['items'] if x['question'] != first['question']))
    data, err = q(ANSWER, {'i': body(first, right=True)}, student)
    mine = next(x for x in data['answerPractice']['session']['items'] if x['question'] == first['question'])
    c.check('بعد ما شاف الصح: الإجابة مابتتغيّرش', not err and mine['correct'] is False and data['answerPractice']['session']['answered'] == 1, mine)

    last = None
    for item in items:
        if item['question'] != first['question']:
            last = must(ANSWER, {'i': body(item)}, student)['answerPractice']
    c.check('آخر إجابة قفلت اليوم: ٧ صح من ٨', last['session']['completed'] and last['session']['answered'] == 8 and last['session']['correct'] == 7, last['session']['correct'])
    c.check('والسلسلة بقت يومًا واحدًا', last['streak'] == {'current': 1, 'best': 1}, last['streak'])

    view = must(MINE, {'h': HOST}, student)['myPractice']['practice']
    c.check('الصفحة بعدها: اليوم مقفول ومعلَّم في الأسبوع', view['today']['completed'] and view['week'][-1] == {'day': view['day'], 'done': True}, view['week'][-1])
    c.check('الأرقام: ٨ إجابات، ٧ صح، ومفيش مستحقّ النهارده', (view['totals']['answered'], view['totals']['correct'], view['totals']['due']) == (8, 7, 0), view['totals'])
    topics = {t['tag']: t for t in view['topics']}
    c.check('الباب اللي غلط فيه أول القايمة بنسبة أقل من ١٠٠', bool(view['topics']) and view['topics'][0]['tag'] == 'نيوتن' and view['topics'][0]['percent'] < 100, view['topics'])
    c.check('والباب التاني ١٠٠٪ لو جاوب فيه ٣ على الأقل', 'طاقة' not in topics or topics['طاقة']['percent'] == 100, topics)
    data, err = q(START, {'h': HOST}, student)
    c.check('بدء تاني في نفس اليوم بيرجّع نفس الجلسة المقفولة', not err and data['startPractice']['session']['completed'], err)

    stats = am(STATS, {'b': main})['bankPracticeStats']['stats']
    c.check('أرقام البنك: طالب واحد، ٨ إجابات، ٨٨٪', (stats['students'], stats['activeStudents'], stats['answers'], stats['accuracy']) == (1, 1, 8, 88), stats)
    c.check('أصعب الأسئلة فاضية — محتاجة ٣ طلاب على الأقل', stats['hardest'] == [], stats['hardest'])
    c.check('بنك محدّش درّب عليه: أصفار ونسبة فاضية', am(STATS, {'b': private})['bankPracticeStats']['stats']['accuracy'] is None)
    c.rejects('منصّة تانية ماتشوفش أرقام البنك', a(STATS, {'b': main}, B))
    c.rejects('والطالب مايشوفهاش', q(STATS, {'b': main}, student, A))

    REMIND = 'mutation($e: Boolean!){ savePracticeReminder(enabled:$e){ remind } }'
    FLAG = 'query($b: ID!){ bankPracticeStats(bank:$b){ remind } }'
    remind_before = am(FLAG, {'b': main})['bankPracticeStats']['remind']
    try:
        c.check('تفعيل التذكير', am(REMIND, {'e': True})['savePracticeReminder']['remind'] is True)
        c.check('باين في أي بنك — إعداد منصّة مش بنك', am(FLAG, {'b': private})['bankPracticeStats']['remind'] is True)
        c.check('إيقافه', am(REMIND, {'e': False})['savePracticeReminder']['remind'] is False)
        c.rejects('الطالب مايغيّروش', q(REMIND, {'e': True}, student, A))
    finally:
        q(REMIND, {'e': remind_before}, token, A)

    other = student_token(HOST_B, phone=None, email=f'e2e-practice-{RUN}@example.com')
    c.check('نفس الطالب على منصّة تانية: مفيش تدريب', must(MINE, {'h': HOST_B}, other)['myPractice']['practice']['available'] is False)
    am(SAVE_BANK, {'i': {'bank': main, 'practiceEnabled': False}})
    closed = must(MINE, {'h': HOST}, student)['myPractice']['practice']
    c.check('المدرّس قفل البنك: مفيش أسئلة متاحة، وجلسة اليوم المقفولة باقية', closed['available'] is False and closed['today']['completed'], closed['totals'])

finally:
    for bank_id in created['banks']:
        q('mutation($b: ID!){ deleteQuestionBank(bank:$b){ success } }', {'b': bank_id}, token, A)
    for course_id in created['courses']:
        q('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id}, token, A)

sys.exit(c.done())

import sys
import time
import urllib.request

from lib import STUDENT2_EMAIL, Checks, host_of, must, q, staff_token, student_id, student_token
from paper_lib import png, render

c = Checks()
token = staff_token()
STAMP = int(time.time()) % 10**6
A = f'e2e-paper-{STAMP}'
HOST = host_of(A)
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Paper', 'subdomain': A}}, token)

am = lambda query, variables=None: must(query, variables, token, A)
a = lambda query, variables=None: q(query, variables, token, A)

SAVE_BANK = 'mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }'
SAVE_Q = 'mutation($i: ApiSaveQuestionInput!){ saveQuestion(input:$i){ id } }'
SAVE_EXAM = 'mutation($i: ApiSaveExamInput!){ saveExam(input:$i){ id } }'
GENERATE = 'mutation($e: ID!){ generateExamForms(exam:$e){ success } }'
PUBLISH = 'mutation($e: ID!){ publishExam(exam:$e){ success } }'
CLOSE = 'mutation($e: ID!){ closeExam(exam:$e){ success } }'
RELEASE = 'mutation($e: ID!){ releaseExamResults(exam:$e){ success } }'
EXAM = """query($e: ID!){ exam(exam:$e){ data { exam { status delivery opensAt closesAt shuffleQuestions shuffleOptions gradingMode }
          forms { index questions { _id type score correctOption correctBoolean options { _id } rubric { _id } } } } } }"""
GEOMETRY = 'geometry { pageWidth pageHeight markerSize bubbleRadius bubbleRowHeight markers { x y } codeCells { x y w h } nameBox { x y w h } }'
BLANK = 'mutation($i: ApiPreparePaperBlankSheetsInput!){ preparePaperBlankSheets(input:$i){ data { ' + GEOMETRY + ' sheets { copy formIndex pages { label bits } } } } }'
LOOSE = 'query($e: ID!){ paperLooseSheets(exam:$e){ data { copy read pages nameCropUrl generic codeCropUrl codeRead codeIssue } } }'
OVERVIEW = 'query{ paperOverview { data { marksToReview essaysToGrade unassigned exam { resultsReleasedAt } } } }'
NAV = 'query{ platformNavCounts { counts { paperReview } } }'


def badge_matches(label):
    rows = am(OVERVIEW)['paperOverview']['data']
    full = sum(r['marksToReview'] + r['essaysToGrade'] + r['unassigned'] for r in rows if not r['exam']['resultsReleasedAt'])
    badge = am(NAV)['platformNavCounts']['counts']['paperReview']
    c.check(f'شارة الشريط = مجموع الصفحة ({label}: {full})', badge == full and full > 0, (badge, full))

GENERIC = ('mutation($i: ApiPreparePaperBlankSheetsInput!){ preparePaperBlankSheets(input:$i){ data { '
           'geometry { pageWidth pageHeight markerSize bubbleRadius bubbleRowHeight markers { x y } codeCells { x y w h } nameBox { x y w h } '
           'studentCode { area { x y w h } rows { question choices { value cx cy } } } } '
           'forms { index pages { bubbles { question number x y choices { value label cx cy } } boxes { question number x y w h } } } '
           'sheets { copy generic formIndex pages { label bits } } } } }')
CODES = 'mutation($e: ID!){ paperStudentCodes(exam:$e){ data { platformAccount name studentCode } } }'
ASSIGN = 'mutation($i: ApiAssignPaperSheetInput!){ assignPaperSheet(input:$i){ success } }'
LINK = 'mutation($e: ID!){ createPaperScanLink(exam:$e){ data { token expiresAt } } }'
REVOKE = 'mutation($e: ID!){ revokePaperScanLinks(exam:$e){ success } }'
LINK_INFO = 'query($t: String!){ paperScanLink(token:$t){ data { examTitle } } }'
LINK_UPLOAD = 'mutation($i: ApiPaperScanLinkUploadInput!){ createPaperScanUploadByLink(input:$i){ data { uploadUrl key } } }'
LINK_REGISTER = 'mutation($i: ApiPaperScanLinkRegisterInput!){ registerPaperScansByLink(input:$i){ data { _id } } }'
STATS = 'query($e: ID!){ examStats(exam:$e){ data { tags { tag questions successRate } followUp { platformAccount reasons } } } }'
PREPARE = """mutation($i: ApiPreparePaperSheetsInput!){ preparePaperSheets(input:$i){ data {
  geometry { pageWidth pageHeight markerSize bubbleRadius bubbleRowHeight markers { x y } codeCells { x y w h } nameBox { x y w h } }
  forms { index pages { bubbles { question number x y choices { value label cx cy } } boxes { question number x y w h } } }
  sheets { platformAccount formIndex pages { label bits } } } } }"""
UPLOAD = 'mutation($i: ApiCreatePaperScanUploadInput!){ createPaperScanUpload(input:$i){ data { uploadUrl key } } }'
REGISTER = 'mutation($i: ApiRegisterPaperScansInput!){ registerPaperScans(input:$i){ data { _id status } } }'
PROGRESS = """query($e: ID!){ paperProgress(exam:$e){ data { printed received complete marksToReview essaysToGrade unassigned
  missing { platformAccount } scans { _id status problem pages { status problem sheetPage review } } } } }"""
ATTEMPTS = 'query($i: ApiFindExamAttemptsInput!){ examAttempts(input:$i){ data { _id platformAccount status score maxScore } } }'
ATTEMPT = """query($e: ID!, $a: ID!){ examAttempt(exam:$e, attempt:$a){ data {
  answers { question option boolean score needsReview mark cropUrl } } } }"""
MARKS = 'query($i: ApiPaperMarksInput!){ paperMarksQueue(input:$i){ data { attempt number answer { question mark cropUrl } } } }'
RESOLVE = 'mutation($i: ApiResolvePaperMarkInput!){ resolvePaperMark(input:$i){ success } }'
GRADE = 'mutation($i: ApiGradeAnswerInput!){ gradeExamAnswer(input:$i){ success } }'
MY = 'query($h: String!){ myExams(host:$h){ data { _id attempt { status } result { score maxScore } } } }'
START = 'mutation($h: String!, $e: ID!){ startExam(host:$h, exam:$e){ data { _id } } }'

def upload(exam, body, mimetype='image/png'):
    slot = am(UPLOAD, {'i': {'exam': exam, 'mimetype': mimetype, 'sizeInBytes': len(body)}})['createPaperScanUpload']['data']
    urllib.request.urlopen(urllib.request.Request(slot['uploadUrl'], data=body, method='PUT', headers={'Content-Type': mimetype}))
    return am(REGISTER, {'i': {'exam': exam, 'keys': [slot['key']]}})['registerPaperScans']['data'][0]['_id']


def wait_scan(exam, scan_id, seconds=90):
    deadline = time.time() + seconds
    while time.time() < deadline:
        progress = am(PROGRESS, {'e': exam})['paperProgress']['data']
        scan = next((row for row in progress['scans'] if row['_id'] == scan_id), None)
        if scan and scan['status'] in ('MATCHED', 'REJECTED'):
            return progress, scan
        time.sleep(2)
    return progress, None


try:
    bank = am(SAVE_BANK, {'i': {'name': f'بنك ورقي {STAMP}'}})['saveQuestionBank']['id']
    for n in range(3):
        am(SAVE_Q, {'i': {'bank': bank, 'type': 'MCQ', 'difficulty': 'EASY', 'score': 2, 'text': f'اختياري {n}',
                          'options': ['أ', 'ب', 'ج', 'د'], 'correctIndex': 1, 'tags': ['قوى']}})
    am(SAVE_Q, {'i': {'bank': bank, 'type': 'TRUE_FALSE', 'difficulty': 'MEDIUM', 'score': 1, 'text': 'صح وخطأ', 'correctBoolean': False}})
    am(SAVE_Q, {'i': {'bank': bank, 'type': 'ESSAY', 'difficulty': 'HARD', 'score': 3, 'text': 'اشرح قانون نيوتن الثاني',
                      'rubric': [{'text': 'العلاقة', 'score': 2}, {'text': 'الصيغة', 'score': 1}]}})

    exam = am(SAVE_EXAM, {'i': {'title': f'اختبار ورقي {STAMP}', 'delivery': 'PAPER', 'audience': 'ALL',
                                'opensAt': '2026-01-01T00:00:00Z', 'shuffleQuestions': True, 'paperEssayLines': 4}})['saveExam']['id']
    c.rejects('تحويل امتحان ورقي لموقع بعد إنشائه', a(SAVE_EXAM, {'i': {'exam': exam, 'delivery': 'ONLINE'}}))
    am(SAVE_EXAM, {'i': {'exam': exam, 'blueprint': {'bank': bank, 'forms': 1, 'slots': [
        {'type': 'MCQ', 'difficulty': 'EASY', 'count': 3}, {'type': 'TRUE_FALSE', 'difficulty': 'MEDIUM', 'count': 1},
        {'type': 'ESSAY', 'difficulty': 'HARD', 'count': 1}]}}})
    am(GENERATE, {'e': exam})

    c.rejects('تجهيز الأوراق قبل النشر', a(PREPARE, {'i': {'exam': exam}}))
    am(PUBLISH, {'e': exam})
    detail = am(EXAM, {'e': exam})['exam']['data']
    settings = detail['exam']
    c.check('النشر من غير مواعيد، والمواعيد والخلط اتشالوا',
            settings['status'] == 'PUBLISHED' and settings['delivery'] == 'PAPER' and settings['opensAt'] is None
            and not settings['shuffleQuestions'] and not settings['shuffleOptions'] and settings['gradingMode'] == 'MANUAL', settings)

    student = student_token(HOST)
    account = student_id(HOST, student)
    c.rejects('الطالب مايبدأش الورقي على الموقع', q(START, {'h': HOST, 'e': exam}, student))
    mine = must(MY, {'h': HOST}, student)['myExams']['data']
    c.check('الورقي مش في «امتحاناتي» قبل ما الورقة تتقري', all(row['_id'] != exam for row in mine), mine)

    sheets = am(PREPARE, {'i': {'exam': exam}})['preparePaperSheets']['data']
    mine_sheet = next((s for s in sheets['sheets'] if s['platformAccount'] == account), None)
    c.check('ورقة للطالب بكود', mine_sheet and len(mine_sheet['pages']) == 1 and len(mine_sheet['pages'][0]['bits']) == 48, sheets['sheets'])
    again = am(PREPARE, {'i': {'exam': exam, 'accounts': [account]}})['preparePaperSheets']['data']['sheets']
    c.check('إعادة الطباعة بنفس الكود', again and again[0]['pages'][0]['label'] == mine_sheet['pages'][0]['label'], again)

    form = detail['forms'][0]
    page = sheets['forms'][0]['pages'][0]
    by_id = {question['_id']: question for question in form['questions']}
    mcqs = [row for row in page['bubbles'] if by_id[row['question']]['type'] == 'MCQ']
    tf = next(row for row in page['bubbles'] if by_id[row['question']]['type'] == 'TRUE_FALSE')
    essay = page['boxes'][0]['question']
    index_of = lambda row, value: [choice['value'] for choice in row['choices']].index(value)

    right, wrong, double = mcqs
    correct = lambda row: index_of(row, by_id[row['question']]['correctOption'])
    marks = {
        right['question']: [correct(right)],
        wrong['question']: [(correct(wrong) + 1) % 4],
        double['question']: [0, 2],
        tf['question']: [index_of(tf, 'false')],
    }

    c.rejects('مفتاح برّه مجلد الامتحان', a(REGISTER, {'i': {'exam': exam, 'keys': [f'private/platforms/x/paper-scans/{exam}/abc.png']}}))

    blank = png(300, 400, [bytes([230]) * 300 for _ in range(400)])
    _, rejected = wait_scan(exam, upload(exam, blank))
    c.check('صورة من غير علامات بتترفض بسببها', rejected and rejected['status'] == 'REJECTED'
            and rejected['pages'] and rejected['pages'][0]['problem'] == 'MARKERS_NOT_FOUND', rejected)

    image = render(sheets['geometry'], page, mine_sheet['pages'][0]['bits'], marks, essay=[essay], upside_down=True)
    progress, scan = wait_scan(exam, upload(exam, image))
    c.check('الورقة المقلوبة اتقرت', scan and scan['status'] == 'MATCHED' and scan['pages'][0]['sheetPage'] == 0, scan)
    c.check('دايرة واحدة محتاجة مراجعة في الصفحة', scan and scan['pages'][0]['review'] == 1, scan)
    c.check('التقدّم: وصلت واكتملت، ومفيش ناقص', progress['received'] == 1 and progress['complete'] == 1 and not progress['missing'], progress)

    rows = am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data']
    attempt = next((row for row in rows if row['platformAccount'] == account), None)
    c.check('الدرجة من الدواير: ٣ من ١٠، ومستنّية', attempt and attempt['score'] == 3 and attempt['maxScore'] == 10
            and attempt['status'] == 'SUBMITTED', attempt)

    answers = {row['question']: row for row in am(ATTEMPT, {'e': exam, 'a': attempt['_id']})['examAttempt']['data']['answers']}
    c.check('الصح بالكود', answers[right['question']]['score'] == 2 and answers[right['question']]['mark'] == 'OK', answers[right['question']])
    c.check('الغلط صفر', answers[wrong['question']]['score'] == 0, answers[wrong['question']])
    c.check('الدايرتين من غير درجة وبقصاصة', answers[double['question']]['score'] is None
            and answers[double['question']]['mark'] == 'MULTIPLE' and answers[double['question']]['cropUrl'], answers[double['question']])
    c.check('المقالي قصاصة مستنّية مصحّح', answers[essay]['score'] is None and answers[essay]['needsReview']
            and answers[essay]['cropUrl'], answers[essay])
    crop = urllib.request.urlopen(answers[essay]['cropUrl'].replace('localhost', '127.0.0.1'))
    c.check('رابط القصاصة بيفتح صورة', crop.status == 200 and crop.read(8) == b'\x89PNG\r\n\x1a\n')

    queue = am(MARKS, {'i': {'exam': exam}})['paperMarksQueue']['data']
    c.check('الدايرتين في طابور الدواير برقمها', len(queue) == 1 and queue[0]['number'] == double['number'], queue)
    badge_matches('دايرتين + مقالي')
    c.rejects('اختيار مش من السؤال', a(RESOLVE, {'i': {'exam': exam, 'attempt': attempt['_id'], 'question': double['question'], 'value': essay}}))
    am(RESOLVE, {'i': {'exam': exam, 'attempt': attempt['_id'], 'question': double['question'], 'value': by_id[double['question']]['correctOption']}})
    am(GRADE, {'i': {'exam': exam, 'attempt': attempt['_id'], 'question': essay,
                     'marks': [{'point': point['_id'], 'state': 'MET'} for point in by_id[essay]['rubric']]}})
    attempt = next(row for row in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data'] if row['platformAccount'] == account)
    c.check('بعد المراجعة: ٨ من ١٠ ومصحّحة', attempt['score'] == 8 and attempt['status'] == 'GRADED', attempt)

    _, rescan = wait_scan(exam, upload(exam, image))
    attempt = next(row for row in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data'] if row['platformAccount'] == account)
    c.check('إعادة الرفع مابتكتبش فوق المصحّح', rescan and rescan['status'] == 'MATCHED' and attempt['score'] == 8
            and attempt['status'] == 'GRADED', (rescan, attempt))

    student2 = student_token(HOST, phone='01012345679', email=STUDENT2_EMAIL)
    account2 = student_id(HOST, student2)
    spare = am(BLANK, {'i': {'exam': exam, 'count': 1}})['preparePaperBlankSheets']['data']
    copy = spare['sheets'][0]
    c.check('ورقة احتياطية من غير طالب برقم نسخة', copy['copy'] == 1 and len(copy['pages'][0]['bits']) == 48, copy)
    wrong_all = {row['question']: [(correct(row) + 1) % 4] for row in mcqs}
    _, loose_scan = wait_scan(exam, upload(exam, render(spare['geometry'], page, copy['pages'][0]['bits'], wrong_all, name=True)))
    c.check('الاحتياطية اتقرت ومستنّية إسناد', loose_scan and loose_scan['status'] == 'MATCHED', loose_scan)
    loose = am(LOOSE, {'e': exam})['paperLooseSheets']['data']
    c.check('في قايمة الإسناد بقصاصة الاسم', len(loose) == 1 and loose[0]['copy'] == 1 and loose[0]['nameCropUrl'], loose)
    c.check('التقدّم بيعدّها', am(PROGRESS, {'e': exam})['paperProgress']['data']['unassigned'] == 1)
    badge_matches('ورقة احتياطية من غير صاحب')
    c.rejects('إسناد لطالب ورقته اتقرت', a(ASSIGN, {'i': {'exam': exam, 'copy': 1, 'platformAccount': account}}))
    am(ASSIGN, {'i': {'exam': exam, 'copy': 1, 'platformAccount': account2}})
    c.rejects('الإسناد مرّة واحدة', a(ASSIGN, {'i': {'exam': exam, 'copy': 1, 'platformAccount': account2}}))
    second = next((row for row in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data'] if row['platformAccount'] == account2), None)
    c.check('الإسناد كتب الورقة على الطالب التاني (صفر في الدواير)', second and second['score'] == 0 and second['status'] == 'SUBMITTED', second)
    c.check('خرجت من قايمة الإسناد', not am(LOOSE, {'e': exam})['paperLooseSheets']['data'])

    attempts2 = am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data']
    second = next(row for row in attempts2 if row['platformAccount'] == account2)
    am(GRADE, {'i': {'exam': exam, 'attempt': second['_id'], 'question': essay, 'score': 0}})
    stats = am(STATS, {'e': exam})['examStats']['data']
    c.check('التقرير: باب «قوى» من الوسوم', any(row['tag'] == 'قوى' and row['questions'] == 3 for row in stats['tags']), stats['tags'])
    c.check('التقرير: الطالب التاني محتاج متابعة', any(row['platformAccount'] == account2 and 'LOW' in row['reasons'] for row in stats['followUp']), stats['followUp'])

    student3 = student_token(HOST, phone=None, email=f'e2e-paper-generic-{STAMP}@example.com')
    account3 = student_id(HOST, student3)
    codes = {row['platformAccount']: row['studentCode'] for row in am(CODES, {'e': exam})['paperStudentCodes']['data']}
    c.check('كشف الأرقام: رقم بستّ خانات لكل طالب', {account, account2, account3} <= set(codes) and all(len(code) == 6 and code.isdigit() for code in codes.values()), codes)
    again_codes = {row['platformAccount']: row['studentCode'] for row in am(CODES, {'e': exam})['paperStudentCodes']['data']}
    c.check('الرقم مابيتغيّرش', again_codes == codes and len(set(codes.values())) == len(codes), again_codes)

    generic = am(GENERIC, {'i': {'exam': exam, 'count': 3, 'generic': True}})['preparePaperBlankSheets']['data']
    grid = generic['geometry']['studentCode']['rows']
    gpage = generic['forms'][0]['pages'][0]
    c.check('العامّة: الأسئلة تحت شريط الرقم', all(row['y'] >= generic['geometry']['studentCode']['area']['y'] + generic['geometry']['studentCode']['area']['h'] for row in gpage['bubbles'])
            and len(grid) == 6 and all(sheet['generic'] for sheet in generic['sheets']), gpage['bubbles'][:1])

    def generic_image(sheet, code, marks=None):
        shaded = dict(marks or {})
        for row, digit in zip(grid, code):
            shaded[row['question']] = [int(digit)]
        return render(generic['geometry'], {'bubbles': grid + gpage['bubbles'], 'boxes': gpage['boxes']}, sheet['pages'][0]['bits'], shaded, name=True)

    right_all = {row['question']: [correct(row)] for row in gpage['bubbles'] if by_id[row['question']]['type'] == 'MCQ'}
    _, auto = wait_scan(exam, upload(exam, generic_image(generic['sheets'][0], codes[account3], right_all)))
    c.check('العامّة اتقرت', auto and auto['status'] == 'MATCHED', auto)
    third = next((row for row in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data'] if row['platformAccount'] == account3), None)
    c.check('اتسندت لوحدها لصاحب الرقم بإجاباته', third and third['score'] == 6, third)
    c.check('مش في قايمة الإسناد', all(row['copy'] != generic['sheets'][0]['copy'] for row in am(LOOSE, {'e': exam})['paperLooseSheets']['data']))

    broken = codes[account3][:2] + str((int(codes[account3][2]) + 1) % 10) + codes[account3][3:]
    wait_scan(exam, upload(exam, generic_image(generic['sheets'][1], broken)))
    wait_scan(exam, upload(exam, generic_image(generic['sheets'][2], codes[account])))
    pending = {row['copy']: row for row in am(LOOSE, {'e': exam})['paperLooseSheets']['data']}
    bad = pending.get(generic['sheets'][1]['copy'])
    c.check('رقم غلط (رقم واحد): مابيروحش لحد، ومستنّي مصحّح بقصاصة الرقم',
            bad and bad['generic'] and bad['codeIssue'] == 'INVALID' and bad['codeRead'] == broken and bad['codeCropUrl'], bad)
    dup = pending.get(generic['sheets'][2]['copy'])
    c.check('رقم طالب ورقته اتقرت: للمصحّح', dup and dup['codeIssue'] == 'ALREADY_READ', dup)
    still = next((row for row in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data'] if row['platformAccount'] == account), None)
    c.check('ورقة الطالب الأولى ماتلمستش', still and still['score'] == 8, still)

    token_link = am(LINK, {'e': exam})['createPaperScanLink']['data']['token']
    info, _ = q(LINK_INFO, {'t': token_link})
    c.check('الرابط بيتقري من غير جلسة', info and info['paperScanLink']['data']['examTitle'].startswith('اختبار ورقي'), info)
    c.rejects('رمز غلط', q(LINK_INFO, {'t': 'x' * 32}))
    slot = must(LINK_UPLOAD, {'i': {'token': token_link, 'mimetype': 'image/png', 'sizeInBytes': len(image)}})['createPaperScanUploadByLink']['data']
    urllib.request.urlopen(urllib.request.Request(slot['uploadUrl'], data=image, method='PUT', headers={'Content-Type': 'image/png'}))
    by_link = must(LINK_REGISTER, {'i': {'token': token_link, 'keys': [slot['key']]}})['registerPaperScansByLink']['data'][0]['_id']
    _, linked = wait_scan(exam, by_link)
    c.check('ورقة اترفعت بالرابط اتقرت', linked and linked['status'] == 'MATCHED', linked)
    am(REVOKE, {'e': exam})
    c.rejects('الرابط بعد الإيقاف', q(LINK_INFO, {'t': token_link}))
    c.rejects('الرفع بعد الإيقاف', q(LINK_UPLOAD, {'i': {'token': token_link, 'mimetype': 'image/png', 'sizeInBytes': 10}}))

    am(CLOSE, {'e': exam})
    am(RELEASE, {'e': exam})
    mine = {row['_id']: row for row in must(MY, {'h': HOST}, student)['myExams']['data']}
    c.check('النتيجة للطالب بعد الإعلان', exam in mine and mine[exam]['result'] == {'score': 8, 'maxScore': 10}, mine.get(exam))
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=token, platform=A)[1] is None)

sys.exit(c.done())

import json
import os
import sys
import time
from datetime import datetime, timedelta, timezone
import urllib.error
import urllib.request

from lib import (e2e_platform, host_of, must, q, staff_token, student_id, student_token)

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.adwaa-tour.json')
VIDEO = os.environ.get('VIDEO', os.path.expanduser('~/.cache/academyos-e2e/sample-video.mp4'))
iso = lambda delta: (datetime.now(timezone.utc) + delta).isoformat()

token = staff_token()
A = e2e_platform(token)
HOST = host_of(A)
am = lambda query, variables=None: must(query, variables, token, A)
a = lambda query, variables=None: q(query, variables, token, A)


def save(state):
    json.dump(state, open(STATE, 'w'), ensure_ascii=False, indent=2)


def load():
    return json.load(open(STATE))


def preview_token(copy_id):
    return am('query($t: ID){ themePreviewLink(platformTheme:$t){ token } }', {'t': copy_id})['themePreviewLink']['token']


def course(title, access, certificate=False):
    row = am('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
             {'i': {'title': title}})['createCourse']['course']
    return row


def lesson(course_id, title, kind='TEXT', body=None, media=None):
    lid = am('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
             {'i': {'course': course_id, 'title': title, 'kind': kind}})['createLesson']['lessons'][-1]['_id']
    fields = {'lesson': lid}
    if body:
        fields['body'] = body
    if media:
        fields['media'] = media
    if len(fields) > 1:
        am('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }', {'i': fields})
    return lid


def publish(course_id, access, certificate=False):
    am('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
       {'i': {'course': course_id, 'access': access, 'certificate': certificate}})
    am('mutation($c: ID!, $p: Boolean!){ publishCourse(course:$c, publish:$p){ success } }', {'c': course_id, 'p': True})


def upload_video():
    if not os.path.exists(VIDEO):
        print('⚠️  مفيش فيديو تجربة — درس الفيديو هيتخطّى:', VIDEO)
        return None
    body = open(VIDEO, 'rb').read()
    up = am('mutation($i: ApiCreateMediaUploadInput!){ createMediaUpload(input:$i){ uploadUrl media { _id } } }',
            {'i': {'filename': 'adwaa-tour.mp4', 'mimetype': 'video/mp4', 'sizeInBytes': len(body)}})['createMediaUpload']
    req = urllib.request.Request(up['uploadUrl'], data=body, method='PUT', headers={'content-type': 'video/mp4'})
    urllib.request.urlopen(req, timeout=120)
    media_id = up['media']['_id']
    am('mutation($i: ApiConfirmMediaUploadInput!){ confirmMediaUpload(input:$i){ success } }', {'i': {'media': media_id}})
    started = time.time()
    while time.time() - started < 300:
        stream = am('query($id: ID!){ media(id:$id){ media { stream { status } } } }', {'id': media_id})['media']['media']['stream']
        if stream['status'] != 'PROCESSING':
            print('   الفيديو:', stream['status'])
            break
        time.sleep(3)
    return media_id


def setup():
    state = {'host': HOST, 'courses': [], 'offers': [], 'installations': [], 'grants': [], 'exams': [], 'banks': [], 'media': []}
    save(state)

    if os.environ.get('THEME', '1') != '0':
        theme_copy(state)

    _setup_data(state)


def theme_copy(state):
    adwaa = next(t for t in must('query{ themes { data { _id key } } }')['themes']['data'] if t['key'] == 'adwaa')
    copy = am('mutation($i: ApiActivateThemeInput!){ activateTheme(input:$i){ platformTheme { _id isActive } } }',
              {'i': {'theme': adwaa['_id'], 'name': 'أضواء — جولة الاختبار'}})['activateTheme']['platformTheme']
    assert not copy['isActive'], 'النسخة اتنشرت — المنصّة مكانش عندها قالب منشور'
    state['themeCopy'] = copy['_id']
    save(state)


def _setup_data(state):
    wallet = am('mutation($p: ApiPaymentProviderKey!){ installPaymentProvider(provider:$p){ installation { _id } } }',
                {'p': 'WALLET'})['installPaymentProvider']['installation']['_id']
    state['installations'].append(wallet)
    save(state)
    am("""mutation($i: ApiConfigurePaymentInput!){ configurePaymentInstallation(input:$i){ installation { configured } } }""",
       {'i': {'installation': wallet, 'values': [{'key': 'walletName', 'value': 'فودافون كاش'},
                                                 {'key': 'number', 'value': '01055554444'},
                                                 {'key': 'accountName', 'value': 'أكاديمية الأضواء'}]}})
    am('mutation($i: ID!, $e: Boolean!){ setPaymentInstallationEnabled(installation:$i, enabled:$e){ installation { enabled } } }',
       {'i': wallet, 'e': True})

    owned = course('أساسيات التصوير الاحترافي', 'PAID')
    state['courses'].append(owned['_id'])
    save(state)
    media = upload_video()
    if media:
        state['media'].append(media)
    video_lesson = lesson(owned['_id'], 'مقدّمة: الضوء والتكوين', 'VIDEO', media=media) if media else None
    text_lessons = [
        lesson(owned['_id'], 'مثلث التعريض', body='فتحة العدسة وسرعة الغالق وحساسية المستشعر هي العناصر الثلاثة التي تتحكّم في كمية الضوء.\n\nتعلّم كيف توازن بينها للحصول على صورة متوازنة.'),
        lesson(owned['_id'], 'قاعدة الأثلاث', body='قسّم الإطار إلى تسعة أجزاء متساوية، وضع العنصر الأساسي عند أحد خطوط التقاطع.'),
    ]
    publish(owned['_id'], 'PAID', certificate=True)

    student = student_token(HOST)
    ACCESS = 'query($h: String!, $s: String!){ storeCourseAccess(host:$h, slug:$s){ access { allowed } } }'
    others = [row for row in am('query{ platformCourses { data { _id slug status } } }')['platformCourses']['data']
              if row['status'] == 'PUBLISHED' and row['_id'] != owned['_id']]
    locked = next((row for row in others if not must(ACCESS, {'h': HOST, 's': row['slug']}, student)['storeCourseAccess']['access']['allowed']), None)
    assert locked, 'مفيش كورس منشور تاني من غير وصول — اعمل واحد أو ارفع حدّ الباقة'

    SAVE_OFFER = 'mutation($i: ApiSaveOfferInput!){ saveOffer(input:$i){ offer { _id } } }'
    month = am(SAVE_OFFER, {'i': {'title': 'اشتراك شهري', 'scope': 'COURSE', 'course': locked['_id'],
                                   'priceMinor': 34900, 'durationDays': 30}})['saveOffer']['offer']['_id']
    state['offers'].append(month)
    everything = am(SAVE_OFFER, {'i': {'title': 'كل الكورسات — سنة', 'scope': 'ALL', 'priceMinor': 199900,
                                        'durationDays': 365}})['saveOffer']['offer']['_id']
    state['offers'].append(everything)
    save(state)

    sid = student_id(HOST, student)
    grant = am('mutation($i: ApiGrantAccessInput!){ grantAccess(input:$i){ entitlement { _id } } }',
               {'i': {'student': sid, 'scope': 'COURSE', 'course': owned['_id']}})['grantAccess']['entitlement']['_id']
    state['grants'].append(grant)
    save(state)
    must('mutation($i: ApiCompleteLessonInput!){ completeLesson(input:$i){ completion { finished } } }',
         {'i': {'host': HOST, 'course': owned['slug'], 'lesson': text_lessons[0]}}, student)

    bank = am('mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }',
              {'i': {'name': 'بنك جولة أضواء'}})['saveQuestionBank']['id']
    state['banks'].append(bank)
    save(state)
    SAVE_Q = 'mutation($i: ApiSaveQuestionInput!){ saveQuestion(input:$i){ id } }'
    mcqs = [
        ('ما العنصر الذي يتحكّم في عمق الميدان؟', ['سرعة الغالق', 'فتحة العدسة', 'توازن اللون'], 1),
        ('أي سرعة غالق تُجمّد الحركة السريعة؟', ['1/30', '1/1000', '1/4'], 1),
        ('رفع حساسية المستشعر يؤدّي غالبًا إلى:', ['تشويش أكثر', 'ألوان أدقّ', 'عمق ميدان أكبر'], 0),
        ('العدسة ذات البعد البؤري 85 مم تُستخدم غالبًا في:', ['المناظر الطبيعية', 'البورتريه', 'التصوير الماكرو'], 1),
        ('الإضاءة الخلفية تعني أن مصدر الضوء:', ['أمام الموضوع', 'خلف الموضوع', 'فوق الكاميرا'], 1),
        ('ما وظيفة العاكس في الاستوديو؟', ['تقوية الظلال', 'تليين الظلال', 'تغيير لون الخلفية'], 1),
    ]
    for text, options, correct in mcqs:
        am(SAVE_Q, {'i': {'bank': bank, 'type': 'MCQ', 'difficulty': 'EASY', 'score': 2, 'text': text,
                          'options': options, 'correctIndex': correct, 'tags': ['التعريض'],
                          'explanation': 'راجع درس مثلث التعريض.'}})
    for n, (text, truth) in enumerate([('قاعدة الأثلاث تضع الموضوع في منتصف الإطار دائمًا.', False),
                                        ('فتحة f/1.8 أوسع من f/8.', True),
                                        ('الصورة الخام RAW تحتفظ ببيانات أكثر من JPEG.', True)]):
        am(SAVE_Q, {'i': {'bank': bank, 'type': 'TRUE_FALSE', 'difficulty': 'MEDIUM', 'score': 1,
                          'text': text, 'correctBoolean': truth, 'tags': ['التكوين']}})
    am(SAVE_Q, {'i': {'bank': bank, 'type': 'ESSAY', 'difficulty': 'HARD', 'score': 3,
                      'text': 'اشرح كيف تختار إعدادات التعريض لتصوير غروب الشمس.',
                      'modelAnswer': 'فتحة متوسطة وحساسية منخفضة وسرعة تناسب الإضاءة.',
                      'rubric': [{'text': 'يذكر الحساسية المنخفضة', 'score': 1}, {'text': 'يوازن الفتحة والسرعة', 'score': 2}]}})
    am('mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }',
       {'i': {'bank': bank, 'practiceEnabled': True, 'practiceCourse': owned['_id']}})

    questions = am("""query($i: ApiFindQuestionsInput!){ questions(input:$i){ data { _id type } } }""",
                   {'i': {'bank': bank, 'limit': 50}})['questions']['data']
    objective = [x['_id'] for x in questions if x['type'] != 'ESSAY']
    essay = [x['_id'] for x in questions if x['type'] == 'ESSAY']

    SAVE_EXAM = 'mutation($i: ApiSaveExamInput!){ saveExam(input:$i){ id } }'
    START = 'mutation($h: String!, $e: ID!){ startExam(host:$h, exam:$e){ data { questions { _id type options { _id } } } } }'
    ANSWER = 'mutation($h: String!, $i: ApiSaveExamAnswerInput!){ saveExamAnswer(host:$h, input:$i){ success } }'
    SUBMIT = 'mutation($h: String!, $e: ID!){ submitExam(host:$h, exam:$e){ data { _id } } }'

    def exam(title, picks, **fields):
        eid = am(SAVE_EXAM, {'i': {'title': title, **fields}})['saveExam']['id']
        state['exams'].append(eid)
        save(state)
        am('mutation($i: ApiSetExamFormInput!){ setExamForm(input:$i){ id } }', {'i': {'exam': eid, 'questions': picks}})
        am('mutation($e: ID!){ publishExam(exam:$e){ success } }', {'e': eid})
        return eid

    upcoming = exam('امتحان الوحدة الثانية', objective[:4], opensAt=iso(timedelta(days=2)), closesAt=iso(timedelta(days=3)), durationMin=30)
    ready = exam('اختبار قصير: التكوين', objective[:5], opensAt=iso(timedelta(minutes=-5)), closesAt=iso(timedelta(days=2)), durationMin=20)
    running = exam('امتحان منتصف الكورس', objective[:6] + essay, opensAt=iso(timedelta(minutes=-5)), closesAt=iso(timedelta(days=2)), durationMin=45)
    paper = must(START, {'h': HOST, 'e': running}, student)['startExam']['data']
    first = paper['questions'][0]
    if first['type'] == 'MCQ':
        must(ANSWER, {'h': HOST, 'i': {'exam': running, 'question': first['_id'], 'option': first['options'][0]['_id']}}, student)

    done = exam('اختبار الوحدة الأولى', objective[:6], resultPolicy='IMMEDIATE', reveal='ANSWERS',
                opensAt=iso(timedelta(minutes=-5)), closesAt=iso(timedelta(hours=3)), durationMin=30)
    paper = must(START, {'h': HOST, 'e': done}, student)['startExam']['data']
    for n, question in enumerate(paper['questions']):
        body = {'exam': done, 'question': question['_id']}
        if question['type'] == 'MCQ':
            body['option'] = question['options'][n % len(question['options'])]['_id']
        else:
            body['boolean'] = n % 2 == 0
        must(ANSWER, {'h': HOST, 'i': body}, student)
    must(SUBMIT, {'h': HOST, 'e': done}, student)
    am('mutation($e: ID!){ closeExam(exam:$e){ success } }', {'e': done})

    state.update({
        'student': student,
        'preview': preview_token(state['themeCopy']) if state.get('themeCopy') else None,
        'owned': owned['slug'], 'locked': locked['slug'],
        'videoLesson': video_lesson, 'textLesson': text_lessons[0], 'lessons': ([video_lesson] if video_lesson else []) + text_lessons,
        'monthOffer': month, 'allOffer': everything, 'certificate': None,
        'exams': state['exams'], 'examPhases': {'upcoming': upcoming, 'ready': ready, 'running': running, 'done': done},
    })
    save(state)
    print('✅ الجولة جاهزة —', STATE)


def refresh():
    state = load()
    state['student'] = student_token(HOST)
    state['preview'] = preview_token(state['themeCopy']) if state.get('themeCopy') else None
    save(state)
    print('✅ توكنات جديدة')


def finish():
    state = load()
    student = state['student']
    for lid in state['lessons']:
        if lid == state.get('videoLesson'):
            for _ in range(12):
                must('mutation($i: ApiRecordLessonProgressInput!){ recordLessonProgress(input:$i){ success } }',
                     {'i': {'host': HOST, 'course': state['owned'], 'lesson': lid, 'ranges': [{'start': 0, 'end': 20}], 'position': 20}}, student)
                time.sleep(3)
            continue
        must('mutation($i: ApiCompleteLessonInput!){ completeLesson(input:$i){ completion { finished } } }',
             {'i': {'host': HOST, 'course': state['owned'], 'lesson': lid}}, student)
    state['certificate'] = must("""mutation($i: ApiIssueCertificateInput!){ issueCertificate(input:$i){ certificate { rawCode } } }""",
                                {'i': {'host': HOST, 'course': state['owned'], 'nameAr': 'محمود عبد الستار', 'nameEn': 'Mahmoud Abdelsattar'}},
                                student)['issueCertificate']['certificate']['rawCode']
    save(state)
    print('✅ الكورس خلص والشهادة:', state['certificate'])


def cleanup():
    if not os.path.exists(STATE):
        print('مفيش حالة')
        return
    state = load()
    for exam in state.get('exams', []):
        a('mutation($e: ID!){ closeExam(exam:$e){ success } }', {'e': exam})
        a('mutation($e: ID!){ deleteExam(exam:$e){ success } }', {'e': exam})
    for bank in state.get('banks', []):
        a('mutation($b: ID!){ deleteQuestionBank(bank:$b){ success } }', {'b': bank})
    for grant in state.get('grants', []):
        a('mutation($e: ID!){ revokeAccess(entitlement:$e){ success } }', {'e': grant})
    for offer in state.get('offers', []):
        a('mutation($o: ID!){ deleteOffer(offer:$o){ success } }', {'o': offer})
    for course_id in state.get('courses', []):
        a('mutation($c: ID!){ deleteCourse(course:$c){ success } }', {'c': course_id})
    for media in state.get('media', []):
        a('mutation($id: ID!){ deleteMedia(id:$id){ success } }', {'id': media})
    for installation in state.get('installations', []):
        a('mutation($i: ID!){ uninstallPaymentInstallation(installation:$i){ success } }', {'i': installation})
    if state.get('themeCopy'):
        a('mutation($id: ID!){ deletePlatformTheme(id:$id){ success } }', {'id': state['themeCopy']})
    os.remove(STATE)
    left = am('query{ installedThemes { data { name } } }')['installedThemes']['data']
    print('✅ اتمسح — النسخ الباقية:', [x['name'] for x in left])


if __name__ == '__main__':
    {'setup': setup, 'refresh': refresh, 'finish': finish, 'cleanup': cleanup}[sys.argv[1] if len(sys.argv) > 1 else 'setup']()

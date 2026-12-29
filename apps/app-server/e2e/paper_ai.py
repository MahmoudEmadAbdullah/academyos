import json
import os
import sys
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

from lib import Checks, host_of, must, q, staff_token, student_id, student_token
from paper_lib import render

API_AI = os.environ.get('API_AI', 'http://localhost:4099/graphql')
CALLS = []
ANSWERS = [('F = m a', False), ('???', True)]


class Mock(BaseHTTPRequestHandler):
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers['content-length'])))
        parts = body['messages'][0]['content']
        images = [part for part in parts if part.get('type') == 'image_url']
        CALLS.append({'model': body.get('model'), 'text': parts[0]['text'], 'images': len(images),
                      'png': all(part['image_url']['url'].startswith('data:image/png;base64,') for part in images)})
        rows = []
        for i in range(len(images)):
            text, unreadable = ANSWERS[min(i, len(ANSWERS) - 1)] if len(CALLS) == 1 else ANSWERS[1]
            rows.append({'id': i + 1, 't': text, 'u': unreadable, 'p': ['m', 'm'], 'c': 0.95, 'w': 'سليم'})
        reply = {'id': 'mock', 'object': 'chat.completion', 'created': 0, 'model': 'mock',
                 'choices': [{'index': 0, 'finish_reason': 'stop', 'message': {'role': 'assistant', 'content': json.dumps({'r': rows}, ensure_ascii=False)}}],
                 'usage': {'prompt_tokens': 900, 'completion_tokens': 60, 'total_tokens': 960}}
        data = json.dumps(reply).encode()
        self.send_response(200)
        self.send_header('content-type', 'application/json')
        self.send_header('content-length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


server = HTTPServer(('127.0.0.1', 5099), Mock)
threading.Thread(target=server.serve_forever, daemon=True).start()

c = Checks()
token = staff_token()
STAMP = int(time.time()) % 10**6
A = f'e2e-paperai-{STAMP}'
HOST = host_of(A)
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Paper AI', 'subdomain': A}}, token)
am = lambda query, variables=None: must(query, variables, token, A)
ai = lambda query, variables=None: json.loads(urllib.request.urlopen(urllib.request.Request(
    API_AI, json.dumps({'query': query, 'variables': variables or {}}).encode(),
    {'content-type': 'application/json', 'authorization': f'Bearer {token}', 'x-platform': A})).read())

PREPARE = """mutation($i: ApiPreparePaperSheetsInput!){ preparePaperSheets(input:$i){ data {
  geometry { pageWidth pageHeight markerSize bubbleRadius bubbleRowHeight markers { x y } codeCells { x y w h } nameBox { x y w h } }
  forms { index pages { bubbles { question number x y choices { value label cx cy } } boxes { question number x y w h } } }
  sheets { platformAccount pages { label bits } } } } }"""
ATTEMPTS = 'query($i: ApiFindExamAttemptsInput!){ examAttempts(input:$i){ data { _id platformAccount status score } } }'
ATTEMPT = 'query($e: ID!, $a: ID!){ examAttempt(exam:$e, attempt:$a){ data { answers { question text score aiScore source needsReview confidence } } } }'
PROGRESS = 'query($e: ID!){ paperProgress(exam:$e){ data { ai { configured suggested checked agreed } scans { _id status } } } }'
SET_AI = 'mutation($i: ApiSetPaperAiReadingInput!){ setPaperAiReading(input:$i){ success } }'
APPROVE = 'mutation($e: ID!){ approveAiGrades(exam:$e){ success } }'


def upload_sheet(exam, image):
    slot = am('mutation($i: ApiCreatePaperScanUploadInput!){ createPaperScanUpload(input:$i){ data { uploadUrl key } } }',
              {'i': {'exam': exam, 'mimetype': 'image/png', 'sizeInBytes': len(image)}})['createPaperScanUpload']['data']
    urllib.request.urlopen(urllib.request.Request(slot['uploadUrl'], data=image, method='PUT', headers={'Content-Type': 'image/png'}))
    scan = am('mutation($i: ApiRegisterPaperScansInput!){ registerPaperScans(input:$i){ data { _id } } }', {'i': {'exam': exam, 'keys': [slot['key']]}})
    scan_id = scan['registerPaperScans']['data'][0]['_id']
    for _ in range(45):
        rows = am(PROGRESS, {'e': exam})['paperProgress']['data']['scans']
        if any(row['_id'] == scan_id and row['status'] in ('MATCHED', 'REJECTED') for row in rows):
            return
        time.sleep(2)


def essay_answers(exam, essay_id):
    out = {}
    for row in am(ATTEMPTS, {'i': {'exam': exam}})['examAttempts']['data']:
        answers = am(ATTEMPT, {'e': exam, 'a': row['_id']})['examAttempt']['data']['answers']
        out[row['platformAccount']] = next(answer for answer in answers if answer['question'] == essay_id)
    return out


try:
    bank = am('mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }', {'i': {'name': f'بنك AI {STAMP}'}})['saveQuestionBank']['id']
    am('mutation($i: ApiSaveQuestionInput!){ saveQuestion(input:$i){ id } }', {'i': {'bank': bank, 'type': 'ESSAY', 'difficulty': 'HARD', 'score': 3,
       'text': 'State Newton second law', 'rubric': [{'text': 'relation', 'score': 2}, {'text': 'formula', 'score': 1}]}})
    exam = am('mutation($i: ApiSaveExamInput!){ saveExam(input:$i){ id } }', {'i': {'title': f'ورقي AI {STAMP}', 'delivery': 'PAPER', 'paperAnswerScript': 'AR',
              'blueprint': {'bank': bank, 'forms': 1, 'slots': [{'type': 'ESSAY', 'difficulty': 'HARD', 'count': 1}]}}})['saveExam']['id']
    am('mutation($e: ID!){ generateExamForms(exam:$e){ success } }', {'e': exam})
    am('mutation($e: ID!){ publishExam(exam:$e){ success } }', {'e': exam})

    accounts = [student_id(HOST, student_token(HOST, phone=None, email=f'e2e-paperai-{n}@example.com')) for n in range(2)]
    sheets = am(PREPARE, {'i': {'exam': exam}})['preparePaperSheets']['data']
    page = sheets['forms'][0]['pages'][0]
    essay_id = page['boxes'][0]['question']
    for sheet in sheets['sheets']:
        upload_sheet(exam, render(sheets['geometry'], page, sheet['pages'][0]['bits'], {}, essay=[essay_id]))

    before = essay_answers(exam, essay_id)
    c.check('من غير تشغيل: مفيش نداء والمقالي مستنّي', not CALLS and all(a['score'] is None and a['source'] is None for a in before.values()), before)

    status = ai(SET_AI, {'i': {'exam': exam, 'aiReading': True}})
    c.check('التشغيل بعد النشر', not status.get('errors'), status.get('errors'))
    for _ in range(30):
        if CALLS and all(a['source'] == 'AI' for a in essay_answers(exam, essay_id).values()):
            break
        time.sleep(2)

    c.check('نداء واحد للسؤال بصورتين PNG (دفعة)', len(CALLS) == 1 and CALLS[0]['images'] == 2 and CALLS[0]['png'], CALLS)
    c.check('السؤال ونقاطه في النصّ، ومفيش اسم طالب', CALLS and 'State Newton second law' in CALLS[0]['text'] and '2) formula' in CALLS[0]['text'], CALLS[:1])
    after = list(essay_answers(exam, essay_id).values())
    read = next((a for a in after if a['text'] == 'F = m a'), None)
    blind = next((a for a in after if a['text'] == '???'), None)
    c.check('الاقتراح على الإجابة: النصّ والدرجة والمصدر', read and read['score'] == 3 and read['aiScore'] == 3 and read['source'] == 'AI', read)
    c.check('العربي بيستنّى المصحّح حتى بثقة عالية', read and read['needsReview'], read)
    c.check('مش مقروء: من غير درجة ومستنّي مصحّح', blind and blind['score'] is None and blind['needsReview'], blind)

    ai(SET_AI, {'i': {'exam': exam, 'aiReading': True}})
    time.sleep(6)
    c.check('مرّة لكل إجابة: التشغيل التاني مابيبعتش', len(CALLS) == 1, len(CALLS))

    am(APPROVE, {'e': exam})
    stats = am(PROGRESS, {'e': exam})['paperProgress']['data']['ai']
    c.check('الدقّة المقاسة: الاعتماد بيتعدّ اتفاقًا', stats['suggested'] == 1 and stats['checked'] == 1 and stats['agreed'] == 1, stats)
finally:
    server.shutdown()
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=token, platform=A)[1] is None)

sys.exit(c.done())

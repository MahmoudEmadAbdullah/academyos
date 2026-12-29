import datetime
import os
import sys
import uuid

sys.path.insert(0, os.path.dirname(__file__))
from lib import CONTEXT, q

PLATFORM = os.environ.get('PLATFORM', 'abogabel')
IDENTIFIER = (os.environ.get('PHONE') or os.environ.get('IDENTIFIER') or os.environ.get('EMAIL') or '').replace(' ', '')
PASSWORD = os.environ.get('PASSWORD')
TAG = 'demo-center'

ROOMS = [('قاعة ١', 40), ('قاعة ٢', 30), ('المعمل', 20)]
INSTRUCTORS = [
    ('أ. محمود جبل', 'مدرّس الفيزياء', ['فيزياء']),
    ('أ. سارة عبد الله', 'مدرّسة الكيمياء', ['كيمياء']),
    ('أ. هاني رفعت', 'مدرّس الرياضيات', ['رياضيات']),
    ('أ. منى فؤاد', 'مدرّسة الأحياء', ['أحياء']),
]
COURSES = [
    ('فيزياء — الصف الأول الثانوي', 0, 25000, 'MONTHLY'),
    ('فيزياء — الصف الثاني الثانوي', 0, 30000, 'MONTHLY'),
    ('كيمياء — الصف الثاني الثانوي', 1, 28000, 'MONTHLY'),
    ('رياضيات — الصف الثالث الثانوي', 2, 35000, 'MONTHLY'),
    ('أحياء — الصف الثالث الثانوي', 3, 30000, 'MONTHLY'),
    ('مراجعة نهائية فيزياء', 0, 6000, 'SESSION'),
]
GROUPS = [
    ('أولى ثانوي — السبت ٤ م', '#2563eb', [(0, 6, 16, 0)]),
    ('تانية ثانوي — الأحد ٦ م', '#16a34a', [(1, 0, 18, 0), (2, 2, 18, 1)]),
    ('تالتة ثانوي — الاثنين ٥ م', '#9333ea', [(3, 1, 17, 0), (4, 3, 17, 2)]),
    ('تالتة ثانوي — الخميس ٧ م', '#ea580c', [(3, 4, 19, 1), (5, 5, 15, 0)]),
]
GROUP_PRICES = [(3, 3, 32000)]
FIRST = ['أحمد', 'محمد', 'يوسف', 'عمر', 'كريم', 'مصطفى', 'زياد', 'آدم', 'مالك', 'حمزة', 'بسمة', 'مريم', 'نور', 'سلمى', 'جنى', 'ملك', 'فرح', 'هنا', 'روان', 'لجين']
LAST = ['محمود', 'حسن', 'عبد الرحمن', 'السيد', 'إبراهيم', 'خالد', 'سامي', 'فتحي', 'عادل', 'رضا']
CAIRO = datetime.timezone(datetime.timedelta(hours=2))


def log(ok, text, detail=''):
    print(f"{'✓' if ok else '✗'} {text}{f' — {detail}' if detail else ''}", flush=True)


def login():
    if not IDENTIFIER or not PASSWORD:
        sys.exit('حطّ EMAIL (أو IDENTIFIER) وPASSWORD في البيئة')
    kind = 'PHONE' if IDENTIFIER.lstrip('+').isdigit() else 'EMAIL'
    entry = {'type': kind, 'identifier': IDENTIFIER, 'password': PASSWORD, 'context': CONTEXT}
    if kind == 'PHONE':
        code = os.environ.get('COUNTRY', 'EG').upper()
        countries, err = q('query{ countries { data { _id code } } }')
        country = next((row['_id'] for row in (countries or {}).get('countries', {}).get('data', []) if row['code'] == code), None)
        if not country:
            sys.exit(f'الدولة {code} مش موجودة: {err}')
        entry['country'] = country
    data, err = q('mutation($i: ApiLoginInput!){ login(input:$i){ tokens { accessToken } } }', {'i': entry})
    if err:
        sys.exit(f'الدخول فشل: {err}')
    return data['login']['tokens']['accessToken']


TOKEN = None


def a(query, variables=None):
    return q(query, variables, TOKEN, PLATFORM)


def need(query, variables=None):
    data, err = a(query, variables)
    if err:
        raise RuntimeError(err)
    return data


def step(text, fn):
    try:
        result = fn()
        log(True, text, result if isinstance(result, str) else '')
        return result
    except Exception as error:
        log(False, text, str(error)[:200])
        return None


def limits():
    data = need('query{ platformEntitlements { entitlements { key limit used } } }')
    return {row['key']: row for row in data['platformEntitlements']['entitlements']}


def ensure_currency():
    egp = next(row['_id'] for row in need('query{ currencies { data { _id currencyCode } } }')['currencies']['data'] if row['currencyCode'].upper() == 'EGP')
    need('mutation($i: ApiUpdatePlatformInput!){ updatePlatform(input:$i){ success } }', {'i': {'currency': egp}})
    return 'EGP'


def ensure_rooms():
    rooms = need('query{ rooms { rooms { _id name capacity } } }')['rooms']['rooms']
    have = {row['name'] for row in rooms}
    missing = [(n, c) for n, c in ROOMS if n not in have]
    if missing:
        rooms = need('mutation($i: ApiSaveRoomsInput!){ saveRooms(input:$i){ rooms { _id name capacity } } }',
                     {'i': {'rooms': [{'id': row['_id'], 'name': row['name'], 'capacity': row['capacity']} for row in rooms]
                            + [{'name': n, 'capacity': c} for n, c in missing]}})['saveRooms']['rooms']
    by_name = {row['name']: row['_id'] for row in rooms}
    return [by_name[n] for n, _ in ROOMS]


def ensure_instructors():
    existing = {row['name']: row['_id'] for row in need('query{ platformInstructors { instructors { _id name } } }')['platformInstructors']['instructors']}
    ids = []
    for name, title, subjects in INSTRUCTORS:
        if name not in existing:
            existing[name] = need('mutation($i: ApiSaveInstructorInput!){ saveInstructor(input:$i){ instructor { _id } } }',
                                  {'i': {'name': name, 'title': title, 'bio': None, 'photo': None, 'subjects': subjects, 'visible': True}})['saveInstructor']['instructor']['_id']
        ids.append(existing[name])
    return ids


def ensure_courses(instructors):
    ids = []
    for title, teacher, _, _ in COURSES:
        found = need('query($i: ApiFindCoursesInput){ platformCourses(input:$i){ data { _id title } } }', {'i': {'search': title, 'limit': 20}})['platformCourses']['data']
        match = next((row['_id'] for row in found if row['title'] == title), None)
        if not match:
            data, err = a('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id } } }',
                          {'i': {'title': title, 'instructor': instructors[teacher], 'description': f'{title} — شرح ومتابعة أسبوعية وامتحانات دورية.'}})
            if err:
                log(False, f'كورس «{title}»', err[:120])
            match = None if err else data['createCourse']['course']['_id']
        ids.append(match)
    if not any(ids):
        raise RuntimeError('مفيش ولا كورس')
    return ids


def ensure_groups(courses):
    existing = {row['name']: row['_id'] for row in need('query{ studentGroups { groups { _id name } } }')['studentGroups']['groups']}
    ids = []
    for name, color, slots in GROUPS:
        if name not in existing:
            need('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': name, 'color': color}})
            existing = {row['name']: row['_id'] for row in need('query{ studentGroups { groups { _id name } } }')['studentGroups']['groups']}
        group = existing[name]
        ids.append(group)
        for course, *_ in slots:
            if courses[course]:
                a('mutation($i: ApiGrantAccessInput!){ grantAccess(input:$i){ success } }', {'i': {'group': group, 'scope': 'COURSE', 'course': courses[course]}})
    return ids


def ensure_students(groups):
    known = {}
    page = 1
    while True:
        data, err = a('query($i: ApiFindPlatformStudentsInput){ platformStudents(input:$i){ data { _id email } pagination { totalPages } } }', {'i': {'page': page, 'limit': 100, 'search': TAG}})
        if err or not data:
            break
        for row in data['platformStudents']['data']:
            known[row.get('email') or ''] = row['_id']
        if page >= (data['platformStudents'].get('pagination') or {}).get('totalPages', 1):
            break
        page += 1
    caps = limits().get('students') or {}
    room = 40 if caps.get('limit') in (None, -1) else max(0, min(40, caps['limit'] - (caps.get('used') or 0) + len(known)))
    students = []
    for index in range(room):
        email = f'{TAG}-{index + 1:02d}@example.com'
        group = groups[index % len(groups)]
        name = f'{FIRST[index % len(FIRST)]} {LAST[(index * 3) % len(LAST)]}'
        sid = known.get(email)
        if not sid:
            data, err = a('mutation($i: ApiAddStudentInput!){ addStudent(input:$i){ student } }',
                          {'i': {'name': name, 'email': email, 'phone': f'0101{index + 1:07d}', 'group': group}})
            if err:
                log(False, f'طالب {name}', err[:120])
                break
            sid = data['addStudent']['student']
        students.append((sid, name, groups.index(group)))
    for sid, _, g in students[:3]:
        other = groups[(g + 2) % len(groups)]
        a('mutation($i: ApiSetGroupMembersInput!){ setGroupMembers(input:$i){ success } }', {'i': {'group': other, 'students': [sid], 'member': True}})
    for index, (sid, name, _) in enumerate(students):
        if index % 4 == 3:
            continue
        a('mutation($i: ApiSaveStudentGuardianInput!){ saveStudentGuardian(input:$i){ success } }',
          {'i': {'platformAccount': sid, 'name': f'وليّ أمر {name.split()[0]}', 'phone': f'0120{index + 1:07d}',
                 'email': f'{TAG}-parent-{index + 1:02d}@example.com', 'consent': True}})
    return students


def next_weekday(weekday, hour):
    now = datetime.datetime.now(CAIRO)
    today = (now.weekday() + 1) % 7
    at = (now + datetime.timedelta(days=(weekday - today) % 7)).replace(hour=hour, minute=0, second=0, microsecond=0)
    return at if at > now + datetime.timedelta(minutes=5) else at + datetime.timedelta(weeks=1)


def ensure_sessions(courses, groups, rooms):
    window = need('query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }',
                  {'f': (datetime.datetime.now(CAIRO) - datetime.timedelta(weeks=4)).isoformat(),
                   't': (datetime.datetime.now(CAIRO) + datetime.timedelta(weeks=6)).isoformat()})['classSessions']['sessions']
    titles = {row['title'] for row in window}
    made = 0
    for g, (gname, _, slots) in enumerate(GROUPS):
        for course, weekday, hour, room in slots:
            title = f'{COURSES[course][0]} — {gname.split(" — ")[1]}'
            if title in titles or not courses[course]:
                continue
            need('mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }',
                 {'i': {'title': title, 'course': courses[course], 'group': groups[g], 'startsAt': next_weekday(weekday, hour).isoformat(),
                        'durationMin': 90, 'mode': 'IN_PERSON', 'room': rooms[room], 'remind': False, 'repeatWeeks': 8}})
            made += 1
    return f'{made} سلسلة جديدة'


def live_session(courses, groups, rooms, students):
    title = 'حصّة تجريبية الآن — فيزياء أولى ثانوي'
    now = datetime.datetime.now(CAIRO)
    window = need('query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }',
                  {'f': (now - datetime.timedelta(hours=3)).isoformat(), 't': (now + datetime.timedelta(hours=1)).isoformat()})['classSessions']['sessions']
    found = next((row['_id'] for row in window if row['title'] == title), None)
    if not found:
        starts = now + datetime.timedelta(minutes=1)
        need('mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }',
             {'i': {'title': title, 'course': courses[0], 'group': groups[0], 'startsAt': starts.isoformat(), 'durationMin': 120, 'mode': 'IN_PERSON',
                    'room': rooms[0], 'remind': False}})
        found = next(row['_id'] for row in need('query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }',
                                                 {'f': now.isoformat(), 't': (now + datetime.timedelta(minutes=5)).isoformat()})['classSessions']['sessions']
                     if row['title'] == title)
    members = [sid for sid, _, g in students if g == 0]
    marks = {'PRESENT': members[0::2], 'LATE': members[1:4:2], 'ABSENT': members[5::4]}
    for status, ids in marks.items():
        if ids:
            a('mutation($s: ID!, $st: [ID!]!, $v: ApiAttendanceStatus!){ setAttendance(session:$s, students:$st, status:$v){ count } }', {'s': found, 'st': ids, 'v': status})
    return f'{sum(len(v) for v in marks.values())} علامة حضور'


def ensure_prices(courses, groups):
    for index, (_, _, amount, kind) in enumerate(COURSES):
        if not courses[index]:
            continue
        need('mutation($i: ApiTuitionPriceInput!){ saveTuitionPrice(input:$i){ success } }', {'i': {'course': courses[index], 'kind': kind, 'amountMinor': amount}})
    for course, group, amount in GROUP_PRICES:
        if not courses[course]:
            continue
        need('mutation($i: ApiTuitionPriceInput!){ saveTuitionPrice(input:$i){ success } }', {'i': {'course': courses[course], 'group': groups[group], 'kind': 'MONTHLY', 'amountMinor': amount}})
    return f'{sum(1 for c in courses if c)} كورس بسعر'


def fees(students):
    import time
    ours = [sid for sid, _, _ in students]
    for _ in range(6):
        rows = need('query{ tuitionUnpaid { rows { student state items { charge decision remainingMinor amountMinor } } } }')['tuitionUnpaid']['rows']
        if any(row['student'] in ours for row in rows):
            break
        time.sleep(15)
    by_student = {row['student']: row for row in rows}
    discount = 'mutation($c: ID!, $d: Int!, $r: String){ setTuitionDiscount(charge:$c, discountMinor:$d, reason:$r){ success } }'
    reasons = ['أخوات في نفس المجموعة', 'ابن موظّف في السنتر', 'ظروف خاصّة — بموافقة الإدارة']
    decided = 0
    for index, sid in enumerate(ours):
        for item in (by_student.get(sid) or {}).get('items', []):
            if not item['decision']:
                continue
            if index in (len(ours) - 1, len(ours) - 2):
                continue
            if index % 9 == 4:
                a(discount, {'c': item['charge'], 'd': item['amountMinor'] // 5, 'r': reasons[index % len(reasons)]})
            else:
                a(discount, {'c': item['charge'], 'd': 0, 'r': None})
            decided += 1
    rows = need('query{ tuitionUnpaid { rows { student items { charge decision remainingMinor } } } }')['tuitionUnpaid']['rows']
    by_student = {row['student']: row for row in rows}
    paid = 0
    receipts = []
    collect = 'mutation($i: ApiCollectTuitionInput!){ collectTuition(input:$i){ payment { _id } } }'
    for index, sid in enumerate(ours[:-6]):
        items = [i for i in (by_student.get(sid) or {}).get('items', []) if not i['decision'] and i['remainingMinor'] > 0]
        if not items:
            continue
        share = 1 if index % 4 != 1 else 0.5
        allocations = [{'charge': i['charge'], 'amountMinor': max(100, int(i['remainingMinor'] * share) // 100 * 100)} for i in items]
        data, err = a(collect, {'i': {'student': sid, 'allocations': allocations, 'idempotencyKey': str(uuid.uuid4())}})
        if not err:
            paid += 1
            receipts.append(data['collectTuition']['payment']['_id'])
    if receipts:
        a('mutation($p: ID!, $r: String!){ reverseTuitionPayment(payment:$p, reason:$r){ success } }', {'p': receipts[-1], 'r': 'المبلغ اتكتب غلط — اتعمل إيصال جديد'})
    return f'{decided} قرار · {paid} طالب دفعوا' + (' · إيصال ملغى' if receipts else '')


def cash_close():
    drawer = need('query{ tuitionCashDrawer { receipts expectedMinor } }')['tuitionCashDrawer']
    if not drawer['receipts']:
        return 'الدرج فاضي'
    counted = drawer['expectedMinor'] - 2500
    need('mutation($i: ApiCloseTuitionCashInput!){ closeTuitionCash(input:$i){ close { closeNo } } }',
         {'i': {'countedMinor': counted, 'expectedSeenMinor': drawer['expectedMinor'], 'note': 'فكّة ناقصة ٢٥ جنيه', 'idempotencyKey': str(uuid.uuid4())}})
    return f'{drawer["receipts"]} إيصال اتقفلوا بعجز ٢٥ جنيه'


def after_close(students):
    rows = need('query{ tuitionUnpaid { rows { student items { charge decision paidMinor remainingMinor } } } }')['tuitionUnpaid']['rows']
    ours = {sid for sid, _, _ in students[:-6]}
    done = 0
    for row in rows:
        if row['student'] not in ours or done >= 3:
            continue
        if any(i['paidMinor'] for i in row['items']):
            continue
        items = [i for i in row['items'] if not i['decision'] and i['remainingMinor'] > 0]
        if not items:
            continue
        data, err = a('mutation($i: ApiCollectTuitionInput!){ collectTuition(input:$i){ payment { _id } } }',
                      {'i': {'student': row['student'], 'allocations': [{'charge': items[0]['charge'], 'amountMinor': items[0]['remainingMinor']}], 'idempotencyKey': str(uuid.uuid4())}})
        done += 0 if err else 1
    return f'{done} إيصال في الدرج'


def setup():
    step('حدود الباقة', lambda: ', '.join(f"{k}: {v.get('used')}/{v.get('limit')}" for k, v in limits().items() if k in ('students', 'courses', 'team_members')))
    step('العملة', ensure_currency)
    rooms = step('القاعات', ensure_rooms)
    instructors = step('المدرّسون', ensure_instructors)
    if not instructors:
        return
    courses = step('الكورسات', lambda: ensure_courses(instructors))
    if not courses:
        return
    groups = step('المجموعات ووصولها', lambda: ensure_groups(courses))
    if not groups:
        return
    students = step('الطلاب وأولياء الأمور', lambda: ensure_students(groups)) or []
    log(bool(students), f'{len(students)} طالب')
    if rooms:
        step('الحصص الأسبوعية', lambda: ensure_sessions(courses, groups, rooms))
    if students and rooms:
        step('حصّة الآن بحضور', lambda: live_session(courses, groups, rooms, students))
    step('الأسعار', lambda: ensure_prices(courses, groups))
    if students:
        step('القرارات والخصومات والإيصالات', lambda: fees(students))
        step('تقفيل الخزنة', cash_close)
        step('إيصالات بعد التقفيلة', lambda: after_close(students))


def show():
    print(need('query{ tuitionReport { totals { collectedMinor rate arrearsMinor discounts } } }'))
    print(need('query{ tuitionUnpaid { summary { students dueMinor decisions } } }'))


if __name__ == '__main__':
    TOKEN = login()
    {'setup': setup, 'show': show}.get(sys.argv[1] if len(sys.argv) > 1 else 'setup', setup)()

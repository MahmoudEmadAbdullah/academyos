import datetime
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
HOST = seed['host']
RUN = secrets.token_hex(2)
PHY = seed['courses']['phy3']['_id']
MATH = seed['courses']['math3']['_id']
G = seed['groups']
T = seed['instructors']
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)
created = {'rooms': None}

BOARD_FIELDS = """_id readOnly revision status dirty version settings { workDays dayStart dayEnd step defaultDurationMin gapMin breaks { start end } }
  entries { _id weekday start durationMin room instructor group course title once } problems { entry issues { kind severity } }"""
OPEN = 'query($b: ID){ scheduleBoard(board:$b){ board { ' + BOARD_FIELDS + ' } } }'
SETTINGS = 'mutation($b: ID!, $r: Int!, $i: ApiSaveScheduleBoardInput!){ saveScheduleBoard(board:$b, revision:$r, input:$i){ board { ' + BOARD_FIELDS + ' } } }'
SAVE = 'mutation($b: ID!, $r: Int!, $e: ID, $i: ApiScheduleBoardEntryInput!){ saveScheduleEntry(board:$b, revision:$r, entry:$e, input:$i){ board { ' + BOARD_FIELDS + ' } warnings { kind severity } } }'
CHECK = 'query($b: ID!, $e: ID, $i: ApiScheduleBoardEntryInput!){ checkScheduleEntry(board:$b, entry:$e, input:$i){ issues { kind severity otherTitle } suggestions { weekday start room } } }'
DELETE = 'mutation($b: ID!, $r: Int!, $e: ID!){ deleteScheduleEntry(board:$b, revision:$r, entry:$e){ board { ' + BOARD_FIELDS + ' } } }'
PUBLISH = 'mutation($b: ID!, $r: Int!){ publishScheduleBoard(board:$b, revision:$r){ created removed board { revision status dirty } } }'
SESSIONS = 'query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title room instructor { _id } } } }'
TEACHER = 'query($h: String!, $s: String!){ storeInstructorSchedule(host:$h, slug:$s){ slots { weekday start end title place online courseTitle courseSlug group } } }'


def code_of(result):
    err = result[1]
    return getattr(err, 'code', None) if not isinstance(err, str) else None


def err_text(result):
    return str(result[1] or '')


def entry(room, **over):
    base = {'weekday': 6, 'start': '10:00', 'durationMin': 90, 'mode': 'IN_PERSON', 'room': room, 'course': PHY, 'group': G['phy3-a']}
    base.update(over)
    return base


try:
    ROOMS = 'mutation($i: ApiSaveRoomsInput!){ saveRooms(input:$i){ rooms { _id name capacity } } }'
    existing = am('query{ rooms { rooms { _id name capacity } } }')['rooms']['rooms']
    created['rooms'] = [{'id': row['_id'], 'name': row['name'], 'capacity': row['capacity']} for row in existing]
    R1N, LABN = f'قاعة اللوحة {RUN}', f'معمل اللوحة {RUN}'
    rooms = am(ROOMS, {'i': {'rooms': created['rooms'] + [{'name': R1N, 'capacity': 40}, {'name': LABN, 'capacity': 1}]}})['saveRooms']['rooms']
    R1, LAB = (next(row['_id'] for row in rooms if row['name'] == name) for name in (R1N, LABN))

    board = am(OPEN, {'b': None})['scheduleBoard']['board']
    again = am(OPEN, {'b': None})['scheduleBoard']['board']
    c.check('اللوحة الافتراضية نفسها كل مرّة', board['_id'] == again['_id'], (board['_id'], again['_id']))
    today = datetime.date.today()
    if board['readOnly']:
        board = am('mutation($i: ApiCreateScheduleTermInput!){ createScheduleTerm(input:$i){ board { ' + BOARD_FIELDS + ' } } }',
                   {'i': {'name': f'ترم اللوحة {RUN}', 'startsOn': str(today), 'endsOn': str(today + datetime.timedelta(days=20))}})['createScheduleTerm']['board']
    for e in list(board['entries']):
        board = am(DELETE, {'b': board['_id'], 'r': board['revision'], 'e': e['_id']})['deleteScheduleEntry']['board']
    B = board['_id']

    bad = a(SETTINGS, {'b': B, 'r': board['revision'], 'i': {'settings': {**board['settings'], 'step': 20}}})
    c.rejects('تجزئة غير مدعومة مرفوضة', bad)
    board = am(SETTINGS, {'b': B, 'r': board['revision'], 'i': {
        'settings': {'workDays': [6, 0, 1, 2, 3, 4], 'dayStart': '09:00', 'dayEnd': '18:00', 'step': 30, 'defaultDurationMin': 90, 'gapMin': 0,
                     'breaks': [{'start': '13:30', 'end': '14:00'}]},
        'startsOn': str(today), 'endsOn': str(today + datetime.timedelta(days=20)), 'colorBy': 'INSTRUCTOR'}})['saveScheduleBoard']['board']
    c.check('الإعداد اتحفظ (الاستراحة والساعات)', board['settings']['dayEnd'] == '18:00' and board['settings']['breaks'] == [{'start': '13:30', 'end': '14:00'}])

    DEMAND = 'mutation($b: ID!, $r: Int!, $i: ApiSaveScheduleBoardInput!){ saveScheduleBoard(board:$b, revision:$r, input:$i){ board { revision demand { course group sessions } } } }'
    got = am(DEMAND, {'b': B, 'r': board['revision'], 'i': {'demand': [{'course': PHY, 'group': G['phy3-a'], 'sessions': 3},
                                                                          {'course': PHY, 'group': G['phy3-a'], 'sessions': 5}]}})['saveScheduleBoard']['board']
    c.check('المطلوب أسبوعيًّا اتحفظ والمكرّر اتشال', got['demand'] == [{'course': PHY, 'group': G['phy3-a'], 'sessions': 3}], got['demand'])
    c.rejects('عدد حصص غير صالح مرفوض', a(DEMAND, {'b': B, 'r': got['revision'], 'i': {'demand': [{'course': PHY, 'sessions': 20}]}}))
    board = am(OPEN, {'b': B})['scheduleBoard']['board']

    saved = am(SAVE, {'b': B, 'r': board['revision'], 'e': None, 'i': entry(R1)})['saveScheduleEntry']
    board = saved['board']
    first = board['entries'][0]
    c.check('المدرّس الرئيسي للكورس اتحطّ لوحده', first['instructor'] == T['phy3'] and first['title'].startswith('فيزياء'), first)
    other = am(SAVE, {'b': B, 'r': board['revision'], 'e': None, 'i': entry(R1, weekday=0, instructor=T['math3'])})['saveScheduleEntry']['board']
    added = next(row for row in other['entries'] if row['_id'] != first['_id'])
    c.check('مدرّس من برّه الكورس بيتجاهل = مدرّس الكورس', added['instructor'] == T['phy3'], added)
    board = am(DELETE, {'b': B, 'r': other['revision'], 'e': added['_id']})['deleteScheduleEntry']['board']

    def blocked(name, kind, payload):
        res = a(SAVE, {'b': B, 'r': board['revision'], 'e': None, 'i': payload})
        chk = am(CHECK, {'b': B, 'e': None, 'i': payload})['checkScheduleEntry']
        kinds = [row['kind'] for row in chk['issues'] if row['severity'] == 'block']
        c.check(name, res[1] is not None and kind in kinds, (err_text(res)[:80], kinds))
        return chk

    blocked('برّه ساعات العمل مرفوض', 'hours', entry(LAB, start='17:00', group=G['phy3-b']))
    blocked('برّه التجزئة مرفوض', 'step', entry(LAB, start='10:15', group=G['phy3-b']))
    blocked('في الاستراحة مرفوض', 'break', entry(LAB, start='13:00', group=G['phy3-b']))
    room = blocked('القاعة مشغولة مرفوض', 'room', entry(R1, course=MATH, group=G['math3-a'], start='11:00'))
    c.check('الاقتراحات موجودة', len(room['suggestions']) > 0, room['suggestions'])
    ok_all = True
    for slot in room['suggestions'][:3]:
        res = am(CHECK, {'b': B, 'e': None, 'i': entry(slot['room'], course=MATH, group=G['math3-a'], weekday=slot['weekday'], start=slot['start'])})
        ok_all = ok_all and not [i for i in res['checkScheduleEntry']['issues'] if i['severity'] == 'block']
    c.check('كل الاقتراحات سليمة فعلًا', ok_all)
    blocked('المدرّس في مكانين (أونلاين) مرفوض', 'instructor',
            {'weekday': 6, 'start': '10:30', 'durationMin': 60, 'mode': 'ONLINE', 'url': 'https://meet.example.com/x', 'course': PHY, 'group': G['phy3-b']})
    blocked('المجموعة في حصّتين مرفوض', 'group', entry(LAB, course=MATH, start='10:00'))

    warn = am(SAVE, {'b': B, 'r': board['revision'], 'e': None, 'i': entry(LAB, weekday=0, start='12:00', group=G['phy3-b'])})['saveScheduleEntry']
    board = warn['board']
    c.check('المجموعة أكبر من المعمل = تنبيه واتحفظت', any(w['kind'] == 'capacity' for w in warn['warnings']) and len(board['entries']) == 2, warn['warnings'])

    sat = today + datetime.timedelta(days=(5 - today.weekday()) % 7 or 7)
    c.check('مرّة واحدة بتتعارض مع الأسبوعي في نفس اليوم', a(SAVE, {'b': B, 'r': board['revision'], 'e': None,
            'i': entry(R1, course=MATH, group=G['math3-a'], start='10:00', once=str(sat))})[1] is not None)
    once = am(SAVE, {'b': B, 'r': board['revision'], 'e': None, 'i': entry(R1, course=MATH, group=G['math3-a'], start='15:00', weekday=0, once=str(sat))})['saveScheduleEntry']['board']
    row = next(e for e in once['entries'] if e.get('once'))
    c.check('اليوم بيتاخد من التاريخ مش من المدخل', row['weekday'] == 6, row)
    board = once
    other_day = sat + datetime.timedelta(days=7)
    second = a(SAVE, {'b': B, 'r': board['revision'], 'e': None, 'i': entry(R1, course=MATH, group=G['math3-a'], start='15:00', once=str(other_day))})
    c.check('مرّتين في تاريخين مختلفين بنفس المكان مسموح', second[1] is None, second[1])
    board = second[0]['saveScheduleEntry']['board']
    c.rejects('تاريخ فات مرفوض', a(SAVE, {'b': B, 'r': board['revision'], 'e': None, 'i': entry(R1, start='16:00', once='2020-01-04')}))

    stale = a(SAVE, {'b': B, 'r': board['revision'] - 1, 'e': first['_id'], 'i': entry(R1, start='09:00')})
    c.check('نسخة قديمة = SCHEDULE_BOARD_STALE', 'إعادة التحميل' in err_text(stale) or 'STALE' in err_text(stale), err_text(stale)[:100])

    moved = am(SAVE, {'b': B, 'r': board['revision'], 'e': first['_id'], 'i': entry(R1, start='09:00')})['saveScheduleEntry']['board']
    board = moved
    c.check('النقل بيعدّل نفس الحصّة', len(board['entries']) == 4 and next(e for e in board['entries'] if e['_id'] == first['_id'])['start'] == '09:00')

    phy_slug = next(row['slug'] for row in am('query{ platformInstructors { instructors { _id slug } } }')['platformInstructors']['instructors'] if row['_id'] == T['phy3'])
    here = lambda slots: [s for s in slots if s['place'] in (R1N, LABN)]
    before = must(TEACHER, {'h': HOST, 's': phy_slug})['storeInstructorSchedule']['slots']
    c.check('المسوّدة مابتظهرش في صفحة المدرّس', not here(before), before)

    pub = am(PUBLISH, {'b': B, 'r': board['revision']})['publishScheduleBoard']
    c.check('النشر ولّد حصص الترم', pub['created'] >= 4 and pub['board']['status'] == 'PUBLISHED' and not pub['board']['dirty'], pub)
    now = datetime.datetime.now(datetime.timezone.utc)
    sessions = am(SESSIONS, {'f': now.isoformat(), 't': (now + datetime.timedelta(days=21)).isoformat()})['classSessions']['sessions']
    mine = [s for s in sessions if s['room'] in (R1, LAB)]
    by_teacher = {s['instructor']['_id'] for s in mine if s['instructor']}
    c.check('الحصص المولّدة بالقاعة والمدرّس', mine and all(s['instructor'] for s in mine) and by_teacher == {T['phy3'], T['math3']}, mine[:2])
    c.check('المرّة الواحدة اتولّدت حصّة واحدة في تاريخها', len([s for s in mine if s['instructor']['_id'] == T['math3']]) == 2, len(mine))

    after = here(must(TEACHER, {'h': HOST, 's': phy_slug})['storeInstructorSchedule']['slots'])
    math_slug = next(row['slug'] for row in am('query{ platformInstructors { instructors { _id slug } } }')['platformInstructors']['instructors'] if row['_id'] == T['math3'])
    c.check('المرّة الواحدة مابتظهرش في صفحة المدرّس', not here(must(TEACHER, {'h': HOST, 's': math_slug})['storeInstructorSchedule']['slots']))
    c.check('صفحة المدرّس بتعرض مواعيده بعد النشر (بالمجموعة والمكان والكورس)',
            len(after) == 2 and all(s['group'] and s['courseTitle'] for s in after), after)

    board = am(OPEN, {'b': B})['scheduleBoard']['board']
    for e in list(board['entries']):
        board = am(DELETE, {'b': B, 'r': board['revision'], 'e': e['_id']})['deleteScheduleEntry']['board']
    cleared = am(PUBLISH, {'b': B, 'r': board['revision']})['publishScheduleBoard']
    sessions = am(SESSIONS, {'f': now.isoformat(), 't': (now + datetime.timedelta(days=21)).isoformat()})['classSessions']['sessions']
    c.check('نشر لوحة فاضية بيمسح الحصص الجاية', cleared['created'] == 0 and cleared['removed'] >= 1 and not [s for s in sessions if s['room'] in (R1, LAB)], cleared)
finally:
    if created['rooms'] is not None:
        restored = a('mutation($i: ApiSaveRoomsInput!){ saveRooms(input:$i){ rooms { _id } } }', {'i': {'rooms': created['rooms']}})
        c.check('تنظيف: القاعات رجعت زي ما كانت', restored[1] is None and len(restored[0]['saveRooms']['rooms']) == len(created['rooms']), str(restored)[:80])

sys.exit(c.done())

import datetime
import json
import os
import secrets
import sys

from lib import Checks, must, q, staff_token, student_token

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.teachers-seed.json')
if not os.path.exists(STATE):
    sys.exit('شغّل teachers_seed.py setup الأول')
seed = json.load(open(STATE, encoding='utf-8'))

c = Checks()
owner = staff_token()
A = seed['platform']
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)

start = datetime.date.today() + datetime.timedelta(days=30)
end = start + datetime.timedelta(days=20)
SAT, TUE = 6, 2

SAVE = """mutation($i: ApiSaveScheduleTemplateInput!){ saveScheduleTemplate(input:$i){ template { _id status version } } }"""
PREVIEW = """query($id: ID!){ previewScheduleTemplate(id:$id){ count first upcoming conflicts { kind sessionTitle } } }"""
PUBLISH = """mutation($id: ID!){ publishScheduleTemplate(id:$id){ created removed conflicts { kind } } }"""
SESSIONS = """query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions {
  _id title startsAt status cancelReason template exception rescheduledFrom room } } }"""
ACCESS = 'query($s: ID!){ studentAccess(student:$s){ memberships { group groupName startsAt endsAt source endReason } } }'

created = {'templates': [], 'rooms': None}


def window():
    rows = am(SESSIONS, {'f': f'{start}T00:00:00Z', 't': f'{end + datetime.timedelta(days=2)}T00:00:00Z'})['classSessions']['sessions']
    return [row for row in rows if row['template'] in created['templates']]


def template(title, room=None, group='phy3-a', slots=None):
    fields = {
        'title': title, 'course': seed['courses']['phy3']['_id'], 'group': seed['groups'][group],
        'mode': 'IN_PERSON', 'room': room, 'place': None if room else 'قاعة يدوية',
        'slots': slots or [{'weekday': SAT, 'start': '18:00', 'durationMin': 60}, {'weekday': TUE, 'start': '18:00', 'durationMin': 90}],
        'startsOn': str(start), 'endsOn': str(end),
    }
    row = am(SAVE, {'i': fields})['saveScheduleTemplate']['template']
    created['templates'].append(row['_id'])
    return row


try:
    existing = am('query{ rooms { rooms { _id name capacity } } }')['rooms']['rooms']
    created['rooms'] = [{'id': row['_id'], 'name': row['name'], 'capacity': row['capacity']} for row in existing]
    ROOM_NAME = f'قاعة القالب {secrets.token_hex(2)}'
    rooms = am('mutation($i: ApiSaveRoomsInput!){ saveRooms(input:$i){ rooms { _id name } } }',
               {'i': {'rooms': created['rooms'] + [{'name': ROOM_NAME, 'capacity': 40}]}})['saveRooms']['rooms']
    room = next(row['_id'] for row in rooms if row['name'] == ROOM_NAME)
    c.rejects('قاعة مش موجودة مرفوضة', a(SAVE, {'i': {'title': 'x', 'mode': 'IN_PERSON', 'room': '0' * 24,
                                                       'slots': [{'weekday': SAT, 'start': '10:00', 'durationMin': 60}],
                                                       'startsOn': str(start), 'endsOn': str(end)}}))
    c.rejects('خانتين متداخلتين في نفس اليوم مرفوضين', a(SAVE, {'i': {'title': 'x', 'mode': 'ONLINE', 'url': 'https://meet.example.com/x',
                                                                     'slots': [{'weekday': SAT, 'start': '18:00', 'durationMin': 90},
                                                                               {'weekday': SAT, 'start': '19:00', 'durationMin': 60}],
                                                                     'startsOn': str(start), 'endsOn': str(end)}}))

    main = template('فيزياء ٣ — أ', room=room)
    c.check('الحفظ مسوّدة', main['status'] == 'DRAFT' and main['version'] == 0, main)
    preview = am(PREVIEW, {'id': main['_id']})['previewScheduleTemplate']
    expected = sum(1 for n in range(21) if (start + datetime.timedelta(days=n)).isoweekday() % 7 in (SAT, TUE))
    c.check(f'المعاينة: {expected} حصّة قبل النشر ومن غير ما حاجة تتكتب', preview['count'] == expected and not window(), preview['count'])
    first = am(PUBLISH, {'id': main['_id']})['publishScheduleTemplate']
    c.check('النشر ولّد الحصص', first['created'] == expected and len(window()) == expected, first)
    again = am(PUBLISH, {'id': main['_id']})['publishScheduleTemplate']
    c.check('إعادة النشر مابتكرّرش', len(window()) == expected and again['created'] == expected and again['removed'] == expected, again)

    rows = sorted(window(), key=lambda row: row['startsAt'])
    c.rejects('إلغاء من غير سبب مرفوض', a('mutation($id: ID!){ cancelClassSession(id:$id, reason:"  "){ success } }', {'id': rows[0]['_id']}))
    am('mutation($id: ID!){ cancelClassSession(id:$id, reason:"عطلة رسمية"){ success } }', {'id': rows[0]['_id']})
    moved_to = (datetime.datetime.fromisoformat(rows[1]['startsAt'].replace('Z', '+00:00')) + datetime.timedelta(days=1)).isoformat()
    am('mutation($id: ID!, $s: DateTime!){ rescheduleClassSession(id:$id, startsAt:$s, reason:"ظرف طارئ"){ count } }', {'id': rows[1]['_id'], 's': moved_to})
    after = {row['_id']: row for row in window()}
    c.check('الإلغاء بيلغي الحصّة دي بس وبسببها', after[rows[0]['_id']]['status'] == 'CANCELLED'
            and after[rows[0]['_id']]['cancelReason'] == 'عطلة رسمية' and after[rows[2]['_id']]['status'] == 'SCHEDULED')
    replacement = [row for row in after.values() if row['rescheduledFrom'] == rows[1]['_id']]
    c.check('التأجيل: الأصلية ملغاة والبديلة مربوطة بيها', after[rows[1]['_id']]['status'] == 'CANCELLED' and len(replacement) == 1
            and replacement[0]['exception'], replacement)
    pupil = next(row for row in seed['students'].values() if 'phy3-a' in row['groups'])
    st = student_token(seed['host'], phone=None, email=pupil['email'])
    mine = must('query($h: String!, $f: DateTime!, $t: DateTime!){ mySchedule(host:$h, from:$f, to:$t){ items { id cancelled cancelReason url } } }',
                {'h': seed['host'], 'f': f'{start}T00:00:00Z', 't': f'{end + datetime.timedelta(days=2)}T00:00:00Z'}, st)['mySchedule']['items']
    gone = next((row for row in mine if row['id'] == rows[0]['_id']), None)
    c.check('«جدولي»: الملغاة ظاهرة بسببها ومن غير رابط', gone and gone['cancelled'] and gone['cancelReason'] == 'عطلة رسمية' and gone['url'] is None, gone)
    c.check('«جدولي»: البديلة ظاهرة كحصّة عادية', any(row['id'] == replacement[0]['_id'] and not row['cancelled'] for row in mine))

    am(PUBLISH, {'id': main['_id']})
    final = window()
    scheduled = [row for row in final if row['status'] == 'SCHEDULED']
    c.check('إعادة النشر مابترجّعش الملغاة ولا المؤجّلة', len(final) == expected + 1 and len(scheduled) == expected - 1, (len(final), len(scheduled)))

    other = template('حصّة في نفس القاعة', room=room, group='phy3-b', slots=[{'weekday': SAT, 'start': '18:30', 'durationMin': 60}])
    kinds = {row['kind'] for row in am(PREVIEW, {'id': other['_id']})['previewScheduleTemplate']['conflicts']}
    c.check('المعاينة بتعرض تعارض القاعة', 'room' in kinds, kinds)
    _, err = a(PUBLISH, {'id': other['_id']})
    c.check('القاعة مشغولة = النشر مرفوض', err and 'القاعة مشغولة' in err, err)
    same_group = template('مراجعة لنفس المجموعة', group='phy3-a', slots=[{'weekday': TUE, 'start': '19:00', 'durationMin': 60}])
    conflicts = am(PREVIEW, {'id': same_group['_id']})['previewScheduleTemplate']['conflicts']
    c.check('تعارض المجموعة بيتعرض للمراجعة (من غير منع)', any(row['kind'] == 'group' for row in conflicts), conflicts)

    s2 = seed['students']['s2']['account']
    am('mutation($s: [ID!]!, $f: ID!, $t: ID!){ moveGroupMembers(students:$s, from:$f, to:$t){ affected } }',
       {'s': [s2], 'f': seed['groups']['phy3-a'], 't': seed['groups']['phy3-b']})
    periods = am(ACCESS, {'s': s2})['studentAccess']['memberships']
    old = [row for row in periods if row['group'] == seed['groups']['phy3-a'] and row['endReason'] == 'moved']
    new = [row for row in periods if row['group'] == seed['groups']['phy3-b'] and row['endsAt'] is None and row['source'] == 'moved']
    open_old = [row for row in periods if row['group'] == seed['groups']['phy3-a'] and row['endsAt'] is None]
    latest_old = max(old, key=lambda row: row['endsAt'], default=None)
    c.check('النقل: الفترة القديمة اتقفلت والجديدة اتفتحت', len(new) == 1 and not open_old and latest_old
            and latest_old['endsAt'] <= new[0]['startsAt'], periods[:2])
    am('mutation($s: [ID!]!, $f: ID!, $t: ID!){ moveGroupMembers(students:$s, from:$f, to:$t){ affected } }',
       {'s': [s2], 'f': seed['groups']['phy3-b'], 't': seed['groups']['phy3-a']})
finally:
    for template_id in created['templates']:
        a('mutation($id: ID!){ deleteScheduleTemplate(id:$id){ count } }', {'id': template_id})
    leftovers = [row for row in window() if row['status'] == 'SCHEDULED' or row['rescheduledFrom']]
    for row in leftovers:
        a('mutation($id: ID!){ deleteClassSession(id:$id){ count } }', {'id': row['_id']})
    if created['rooms'] is not None:
        a('mutation($i: ApiSaveRoomsInput!){ saveRooms(input:$i){ success } }', {'i': {'rooms': created['rooms']}})

sys.exit(c.done())

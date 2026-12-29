import datetime
import secrets
import sys

from lib import Checks, host_of, must, q, staff_token

c = Checks()
owner = staff_token()
RUN = secrets.token_hex(3)
A = f'e2e-terms-{RUN}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Terms', 'subdomain': A}}, owner)
HOST = host_of(A)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)
created = {'published': []}

FIELDS = '_id name state academicYear readOnly revision status version startsOn endsOn entries { _id weekday start once }'
OPEN = 'query($id: ID){ scheduleBoard(board:$id){ board { ' + FIELDS + ' } } }'
SETTINGS = 'mutation($b: ID!, $r: Int!, $i: ApiSaveScheduleBoardInput!){ saveScheduleBoard(board:$b, revision:$r, input:$i){ board { ' + FIELDS + ' } } }'
SAVE = 'mutation($b: ID!, $r: Int!, $i: ApiScheduleBoardEntryInput!){ saveScheduleEntry(board:$b, revision:$r, input:$i){ board { ' + FIELDS + ' } } }'
DELETE_ENTRY = 'mutation($b: ID!, $r: Int!, $e: ID!){ deleteScheduleEntry(board:$b, revision:$r, entry:$e){ board { ' + FIELDS + ' } } }'
PUBLISH = 'mutation($b: ID!, $r: Int!){ publishScheduleBoard(board:$b, revision:$r){ created removed board { revision version } } }'
CREATE = 'mutation($i: ApiCreateScheduleTermInput!){ createScheduleTerm(input:$i){ board { ' + FIELDS + ' } } }'
DELETE = 'mutation($b: ID!){ deleteScheduleTerm(board:$b){ success } }'
TERMS = 'query($y: String){ scheduleTerms(year:$y){ years terms { _id name state academicYear entries instructors sessions held publishedAt } } }'
SESSIONS = 'query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id room startsAt } } }'


def err_text(result):
    return str(result[1] or '')


def day(offset):
    return (datetime.date.today() + datetime.timedelta(days=offset)).isoformat()


def academic_year(value):
    d = datetime.date.fromisoformat(value)
    first = d.year if d.month >= 8 else d.year - 1
    return f'{first}/{first + 1}'


try:
    def published_course(title):
        course = am('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }', {'i': {'title': title}})['createCourse']['course']
        lesson = am('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id } } }',
                    {'i': {'course': course['_id'], 'title': 'درس', 'kind': 'TEXT'}})['createLesson']['lessons'][0]['_id']
        am('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }', {'i': {'lesson': lesson, 'body': 'محتوى'}})
        am('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }', {'i': {'course': course['_id'], 'access': 'FREE'}})
        am('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course['_id']})
        return course

    phy = published_course(f'فيزياء {RUN}')
    math = published_course(f'رياضيات {RUN}')
    PHY = phy['_id']
    COURSE_SCHEDULE = 'query($h: String!, $s: String!){ storeCourseSchedule(host:$h, slug:$s){ slots { weekday start end place online group } } }'
    ROOM = am('mutation($i: ApiSaveRoomsInput!){ saveRooms(input:$i){ rooms { _id } } }',
              {'i': {'rooms': [{'name': 'قاعة ١', 'capacity': 40}]}})['saveRooms']['rooms'][0]['_id']

    first = am(OPEN, {'id': None})['scheduleBoard']['board']
    again = am(OPEN, {'id': None})['scheduleBoard']['board']
    c.check('أول لوحة للمنصّة مرّة واحدة ومن غير تاريخ', first['_id'] == again['_id'] and first['state'] == 'undated' and first['name'] == '', first)
    first = am(SETTINGS, {'b': first['_id'], 'r': first['revision'], 'i': {'name': 'الترم الأول', 'startsOn': day(0), 'endsOn': day(60)}})['saveScheduleBoard']['board']
    c.check('الاسم والتاريخ بيتحفظوا والحالة جارٍ', first['name'] == 'الترم الأول' and first['state'] == 'current' and first['academicYear'] == academic_year(day(0)), first)
    empty_name = a(SETTINGS, {'b': first['_id'], 'r': first['revision'], 'i': {'name': '   '}})
    c.check('اسم فاضي مرفوض', 'اسم الترم' in err_text(empty_name), err_text(empty_name)[:80])

    for weekday, start in ((6, '10:00'), (1, '12:00')):
        first = am(SAVE, {'b': first['_id'], 'r': first['revision'], 'i': {'weekday': weekday, 'start': start, 'durationMin': 90, 'mode': 'IN_PERSON', 'room': ROOM, 'course': PHY}})['saveScheduleEntry']['board']
    first = am(SAVE, {'b': first['_id'], 'r': first['revision'], 'i': {'weekday': 0, 'start': '16:00', 'durationMin': 60, 'mode': 'IN_PERSON', 'room': ROOM, 'course': PHY, 'once': day(10)}})['saveScheduleEntry']['board']
    first = am(SAVE, {'b': first['_id'], 'r': first['revision'], 'i': {'weekday': 2, 'start': '14:00', 'durationMin': 60, 'mode': 'IN_PERSON', 'room': ROOM, 'course': math['_id']}})['saveScheduleEntry']['board']
    pub = am(PUBLISH, {'b': first['_id'], 'r': first['revision']})['publishScheduleBoard']
    created['published'].append(first['_id'])
    c.check('نشر الترم الأول', pub['created'] > 0, pub)

    base = {'name': 'الترم الثاني', 'startsOn': day(61), 'endsOn': day(150)}
    overlap = a(CREATE, {'i': {**base, 'startsOn': day(60)}})
    c.check('ترم متقاطع مع الأول مرفوض', 'تتداخل' in err_text(overlap) or 'OVERLAP' in err_text(overlap), err_text(overlap)[:100])
    past = a(CREATE, {'i': {**base, 'startsOn': day(-200), 'endsOn': day(-100)}})
    c.check('ترم نهايته فاتت مرفوض', 'وقت مضى' in err_text(past), err_text(past)[:80])

    second = am(CREATE, {'i': {**base, 'copyFrom': first['_id']}})['createScheduleTerm']['board']
    weekly = sorted((e['weekday'], e['start']) for e in first['entries'] if not e['once'])
    c.check('النسخ: الأسبوعي بس وبمعرّفات جديدة، والترم مسوّدة قادم',
            sorted((e['weekday'], e['start']) for e in second['entries']) == weekly
            and not {e['_id'] for e in second['entries']} & {e['_id'] for e in first['entries']}
            and second['status'] == 'DRAFT' and second['state'] == 'upcoming', second)

    opened = am(OPEN, {'id': second['_id']})['scheduleBoard']['board']
    default = am(OPEN, {'id': None})['scheduleBoard']['board']
    c.check('فتح الترم بمعرّفه، والافتراضي الجاري', opened['_id'] == second['_id'] and default['_id'] == first['_id'], (opened['_id'], default['_id']))

    c.check('الحصص المنسوخة اتحفظت من غير تعارض مع الترم الأول', len(second['entries']) == len(weekly) == 3)

    listed = am(TERMS, {'y': None})['scheduleTerms']
    ids = {t['_id'] for t in listed['terms']}
    row = next(t for t in listed['terms'] if t['_id'] == first['_id'])
    c.check('السجلّ فيه الترمين بأرقامهم', ids == {first['_id'], second['_id']} and row['entries'] == 4 and row['sessions'] > 0 and row['instructors'] >= 1, listed)
    c.check('السنين من تاريخ البداية', academic_year(day(0)) in listed['years'], listed['years'])
    year = academic_year(day(61))
    filtered = am(TERMS, {'y': year})['scheduleTerms']['terms']
    c.check('فلتر السنة بيطابق تاريخ البداية', all(t['academicYear'] == year for t in filtered) and second['_id'] in {t['_id'] for t in filtered}, filtered)
    bad_year = a(TERMS, {'y': '2026'})
    c.check('سنة بشكل غلط مرفوضة', 'السنة الدراسية' in err_text(bad_year), err_text(bad_year)[:80])

    now = datetime.datetime.now(datetime.timezone.utc)
    window = {'f': now.isoformat(), 't': (now + datetime.timedelta(days=58)).isoformat()}
    before = [s for s in am(SESSIONS, window)['classSessions']['sessions'] if s['room'] == ROOM]
    pub2 = am(PUBLISH, {'b': second['_id'], 'r': second['revision']})['publishScheduleBoard']
    created['published'].append(second['_id'])
    after = [s for s in am(SESSIONS, window)['classSessions']['sessions'] if s['room'] == ROOM]
    c.check('نشر الترم التاني مامسحش حصص الأول', pub2['created'] > 0 and pub2['removed'] == 0 and len(after) == len(before) > 0, (pub2, len(before), len(after)))

    phy_slots = must(COURSE_SCHEDULE, {'h': HOST, 's': phy['slug']})['storeCourseSchedule']['slots']
    math_slots = must(COURSE_SCHEDULE, {'h': HOST, 's': math['slug']})['storeCourseSchedule']['slots']
    c.check('صفحة الكورس: مواعيده الأسبوعية بس (من غير المرّة الواحدة)',
            sorted((s['weekday'], s['start']) for s in phy_slots) == [(1, '12:00'), (6, '10:00')] and all(s['place'] and not s['online'] for s in phy_slots), phy_slots)
    c.check('صفحة الكورس التاني: حصّته بس', [(s['weekday'], s['start']) for s in math_slots] == [(2, '14:00')], math_slots)
    am('mutation($c: ID!){ publishCourse(course:$c, publish:false){ success } }', {'c': math['_id']})
    hidden = must(COURSE_SCHEDULE, {'h': HOST, 's': math['slug']})['storeCourseSchedule']['slots']
    c.check('كورس مش منشور = مواعيد فاضية', hidden == [], hidden)

    third = am(CREATE, {'i': {**base, 'name': 'الصيفي', 'startsOn': day(151), 'endsOn': day(200)}})['createScheduleTerm']['board']
    c.check('حذف ترم مااتنشرش', am(DELETE, {'b': third['_id']})['deleteScheduleTerm']['success'])
    gone = a(OPEN, {'id': third['_id']})
    c.check('المحذوف مابيتفتحش', gone[1] is not None)
    published = a(DELETE, {'b': first['_id']})
    c.check('المنشور مابيتحذفش', 'سبق نشره' in err_text(published), err_text(published)[:80])
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=owner, platform=A)[1] is None)

sys.exit(c.done())

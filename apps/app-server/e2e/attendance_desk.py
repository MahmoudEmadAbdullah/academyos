import datetime
import os
import secrets
import sys
import time
from zoneinfo import ZoneInfo

from lib import Checks, must, q, staff_token

c = Checks()
owner = staff_token()
RUN = secrets.token_hex(3)
A = f'e2e-desk-{RUN}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Desk', 'subdomain': A}}, owner)
a = lambda query, variables=None: q(query, variables, owner, A)
am = lambda query, variables=None: must(query, variables, owner, A)

SAVE = 'mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }'
LIST = 'query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id title } } }'
DESK = 'query($d: String){ attendanceDesk(day:$d){ day enabled sessions { phase attendance hasRoster session { _id title status instructor { name } } } missing { phase attendance session { _id title } } } }'
CODE = 'query($s: ID!){ attendanceCode(session:$s){ url } }'
CANCEL = 'mutation($s: ID!, $r: String!){ cancelClassSession(id:$s, reason:$r){ success } }'
FEATURE = 'mutation($f: ApiCenterFeature!, $e: Boolean!){ setCenterFeature(feature:$f, enabled:$e){ success } }'

CAIRO = ZoneInfo('Africa/Cairo')
iso = lambda moment: moment.isoformat()
now = datetime.datetime.now(datetime.timezone.utc)
today = now.astimezone(CAIRO).date().isoformat()


def err_text(result):
    return str(result[1] or '')


def session(title, starts, minutes=60, course=None):
    fields = {'title': title, 'startsAt': iso(starts), 'durationMin': minutes, 'mode': 'IN_PERSON', 'place': 'قاعة ١', 'remind': False}
    if course:
        fields['course'] = course
    am(SAVE, {'i': fields})
    rows = am(LIST, {'f': iso(starts - datetime.timedelta(minutes=1)), 't': iso(starts + datetime.timedelta(minutes=1))})['classSessions']['sessions']
    return next(row['_id'] for row in rows if row['title'] == title)


def desk(day=None):
    return am(DESK, {'d': day})['attendanceDesk']


def row_of(rows, sid):
    return next((row for row in rows if row['session']['_id'] == sid), None)


try:
    COURSE = am('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id } } }', {'i': {'title': f'فيزياء {RUN}'}})['createCourse']['course']['_id']

    live = session('مفتوحة', now - datetime.timedelta(minutes=5), 60, COURSE)
    later_at = now + datetime.timedelta(hours=2)
    later = session('لاحقة', later_at, 60, COURSE)
    cancelled = session('ملغاة', now + datetime.timedelta(minutes=30), 60, COURSE)
    am(CANCEL, {'s': cancelled, 'r': 'اختبار'})
    tomorrow_at = now + datetime.timedelta(days=1)
    tomorrow = session('بكرة', tomorrow_at, 60, COURSE)

    d = desk()
    c.check('الغايب = النهارده بتوقيت القاهرة، والحضور شغّال', d['day'] == today and d['enabled'], d['day'])
    r = row_of(d['sessions'], live)
    c.check('الحصّة الشغّالة: التسجيل مفتوح ولسه محدّش فتح الحضور', r and r['phase'] == 'open' and r['attendance'] == 'none' and r['hasRoster'], r)
    c.check('المدرّس مع الحصّة (من الكورس للحصّة اليدوية)', bool(r and r['session']['instructor'] and r['session']['instructor']['name']), r)
    r = row_of(d['sessions'], cancelled)
    c.check('الملغاة بحالتها', r and r['phase'] == 'cancelled', r)
    c.check('حصّة بكرة مش في النهارده', row_of(d['sessions'], tomorrow) is None or tomorrow_at.astimezone(CAIRO).date().isoformat() == today)

    later_day = later_at.astimezone(CAIRO).date().isoformat()
    r = row_of(desk(None if later_day == today else later_day)['sessions'], later)
    c.check('اللاحقة: التسجيل لسه مافتحش', r and r['phase'] == 'later', r)
    early = a(CODE, {'s': later})
    c.check('نفس الحدود: كود اللاحقة مرفوض', early[1] is not None, early)

    other = desk(tomorrow_at.astimezone(CAIRO).date().isoformat())
    c.check('يوم تاني = حصصه بس', row_of(other['sessions'], tomorrow) and not row_of(other['sessions'], live), [row['session']['title'] for row in other['sessions']])
    bad = a(DESK, {'d': '2026-13-40'})
    c.check('يوم بشكل غلط مرفوض', 'يوم صحيح' in err_text(bad), err_text(bad)[:80])

    am(CODE, {'s': live})
    r = row_of(desk()['sessions'], live)
    c.check('أول كود بيفتح الحضور', r and r['attendance'] == 'open', r)

    am(FEATURE, {'f': 'ATTENDANCE', 'e': False})
    off = desk()
    blocked = a(CODE, {'s': live})
    c.check('الحضور الإلكتروني مقفول: enabled = false والكود مرفوض', not off['enabled'] and 'متوقّف' in err_text(blocked), err_text(blocked)[:80])
    am(FEATURE, {'f': 'ATTENDANCE', 'e': True})

    if os.environ.get('WAIT') == '1':
        short = session('قصيرة', datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=9), 15, COURSE)
        general = session('عامّة', datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=9), 15)
        print('… بنستنّى الحصّة القصيرة تخلص (~٧ دقايق)')
        time.sleep(7 * 60)
        d = desk()
        r = row_of(d['sessions'], short)
        c.check('اللي خلصت من غير حضور: ended و none', r and r['phase'] == 'ended' and r['attendance'] == 'none', r)
        c.check('ومش في «فاتت» طول ما هي في اليوم المعروض', row_of(d['missing'], short) is None)
        tomorrow_view = desk(tomorrow_at.astimezone(CAIRO).date().isoformat())
        c.check('من يوم تاني بتظهر في «فاتت»', row_of(tomorrow_view['missing'], short) is not None, [row['session']['title'] for row in tomorrow_view['missing']])
        c.check('العامّة (من غير كشف) مش في «فاتت»', row_of(tomorrow_view['missing'], general) is None)
        r = row_of(d['sessions'], general)
        c.check('العامّة مالهاش كشف', r and not r['hasRoster'], r)
    else:
        print('— «فاتت من غير حضور» اتخطّت (WAIT=1 لتشغيلها)')
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=owner, platform=A)[1] is None)

sys.exit(c.done())

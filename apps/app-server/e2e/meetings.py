import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

from lib import API, Checks, must, q, staff_token

c = Checks()
token = staff_token()
A = f'e2e-meet-{int(time.time()) % 10**6}'
must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': 'E2E Meetings', 'subdomain': A}}, token)
REST = API.rsplit('/graphql', 1)[0]

APPS = 'query{ meetingApps { apps { provider available freeLimitMin connection { email status } } } }'
START = 'mutation($p: ApiMeetingProvider!){ startMeetingAppConnect(provider:$p){ url } }'
SAVE = 'mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }'
LIST = 'query($f: DateTime!, $t: DateTime!){ classSessions(from:$f, to:$t){ sessions { _id url meetingProvider } } }'
DELETE = 'mutation($id: ID!){ deleteClassSession(id:$id){ count } }'


def status_of(url, method='GET', body=None):
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *args, **kwargs):
            return None
    opener = urllib.request.build_opener(NoRedirect)
    req = urllib.request.Request(url, data=body, method=method, headers={'content-type': 'application/json'} if body else {})
    try:
        res = opener.open(req)
        return res.status, res.headers.get('location')
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get('location')


try:
    apps = must(APPS, token=token, platform=A)['meetingApps']['apps']
    by = {app['provider']: app for app in apps}
    c.check('التطبيقين موجودين', set(by) == {'ZOOM', 'GOOGLE_MEET'}, apps)
    c.check('حدّ المجاني ٤٠ و٦٠', by.get('ZOOM', {}).get('freeLimitMin') == 40 and by.get('GOOGLE_MEET', {}).get('freeLimitMin') == 60, apps)
    c.check('من غير ربط', all(app['connection'] is None for app in apps), apps)

    for provider, app in by.items():
        data, err = q(START, {'p': provider}, token, A)
        if not app['available']:
            c.check(f'{provider}: من غير مفاتيح الخادم = رفض', err is not None and data is None, data)
            continue
        url = (data or {}).get('startMeetingAppConnect', {}).get('url', '')
        query = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
        redirect = query.get('redirect_uri', [''])[0]
        c.check(f'{provider}: رابط نافذة الإذن', err is None and url.startswith('https://'), err or url)
        c.check(f'{provider}: رابط الرجوع على مساره', redirect.endswith(f'/v1/apps/meetings/{provider.lower()}/callback'), redirect)
        c.check(f'{provider}: state موقّع', '.' in query.get('state', [''])[0], query)

    code, location = status_of(f'{REST}/v1/apps/meetings/zoom/callback?code=x&state=forged')
    c.check('state مزوّر = تحويل لقايمة المنصّات', code == 302 and (location or '').endswith('/platform'), (code, location))
    c.check('مزوّد مش معروف = ٤٠٤', status_of(f'{REST}/v1/apps/meetings/teams/callback?code=x')[0] == 404)
    c.check('webhook Zoom من غير توقيع = ٤٠٣',
            status_of(f'{REST}/v1/webhooks/zoom', 'POST', b'{"event":"app_deauthorized","payload":{"user_id":"x"}}')[0] == 403)

    starts = (datetime.now(timezone.utc) + timedelta(days=2)).replace(microsecond=0)
    base = {'title': 'حصّة اختبار', 'startsAt': starts.isoformat(), 'durationMin': 90, 'mode': 'ONLINE'}
    must(SAVE, {'i': {**base, 'url': 'https://meet.google.com/abc-defg-hij'}}, token, A)
    window = {'f': (starts - timedelta(hours=1)).isoformat(), 't': (starts + timedelta(hours=3)).isoformat()}
    sessions = must(LIST, window, token, A)['classSessions']['sessions']
    c.check('الرابط اليدوي اتحفظ من غير مزوّد', len(sessions) == 1 and sessions[0]['meetingProvider'] is None
            and sessions[0]['url'] == 'https://meet.google.com/abc-defg-hij', sessions)

    for provider in by:
        c.rejects(f'{provider}: حصّة على حساب مش مربوط = رفض', q(SAVE, {'i': {**base, 'meetingProvider': provider}}, token, A))
    c.check('ومفيش حصّة زيادة اتكتبت', len(must(LIST, window, token, A)['classSessions']['sessions']) == 1)
    c.rejects('من غير رابط ولا مزوّد = رفض', q(SAVE, {'i': base}, token, A))
    c.rejects('فصل حساب مش مربوط = رفض', q('mutation{ disconnectMeetingApp(provider: ZOOM){ success } }', token=token, platform=A))

    for row in sessions:
        must(DELETE, {'id': row['_id']}, token, A)
finally:
    c.check('تنظيف: المنصّة اتمسحت', q('mutation{ deletePlatform { success } }', token=token, platform=A)[1] is None)

sys.exit(c.done())

import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

import lib
from lib import CONTEXT, HERE, STAFF_PASSWORD, Checks, must, otp_code, q

c = Checks()
stamp = str(int(time.time()))
REST = lib.API.replace('/graphql', '/v1')
REGISTER = 'mutation($i: ApiRegisterInput!){ register(input:$i){ success message user { _id } } }'


def db(kind, key):
    out = subprocess.run(['node', os.path.join(HERE, 'marketing-db.cjs'), kind, key], capture_output=True, text=True).stdout.strip()
    return json.loads(out) if out else None


def register(email, **extra):
    challenge = must('mutation($i: ApiCheckIdentifierInput!){ checkIdentifier(input:$i){ token } }',
                     {'i': {'type': 'EMAIL', 'identifier': email}})['checkIdentifier']['token']
    verified = must('mutation($i: ApiVerifyOtpInput!){ verifyOtp(input:$i){ token } }',
                    {'i': {'token': challenge, 'otp': otp_code(email)}})['verifyOtp']['token']
    payload = {'token': verified, 'fullname': 'Marketing Tester', 'password': STAFF_PASSWORD, 'gender': 'MALE',
               'dateOfBirth': '1995-01-01', 'context': {**CONTEXT, 'deviceId': f'e2e-mkt-{email}', 'platform': 'WEB'}, **extra}
    return q(REGISTER, {'i': payload})


def attribution_of(result, wait=6):
    user = result[0]['register']['user']['_id'] if result[0] else None
    for _ in range(wait):
        row = db('attribution', user) if user else None
        if row:
            return row
        time.sleep(1)
    return None


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def follow(slug, query='', ua='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Instagram 300.0', cookie=None):
    opener = urllib.request.build_opener(NoRedirect)
    headers = {'user-agent': ua}
    if cookie:
        headers['cookie'] = cookie
    try:
        opener.open(urllib.request.Request(f'{REST}/go/{slug}{query}', headers=headers))
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get('location'), e.headers.get_all('set-cookie') or []
    return None, None, []


full = register(f'e2e-mkt-a-{stamp}@example.com', attribution={
    'last': {'source': 'FB', 'medium': 'Paid', 'campaign': 'Spring_E2E', 'content': '(not set)'},
    'lastAt': int(time.time() * 1000) - 60_000,
    'landing': 'https://academyos.example/ar/pricing?utm_source=x',
    'referrer': 'https://l.facebook.com/l.php?u=secret',
    'adIds': [{'key': 'FBCLID', 'value': 'IwAR3x_y-Z'}, {'key': 'evil', 'value': 'x'}],
    'page': {'kind': 'landing', 'slug': '/pricing/', 'cta': 'Plan-Kayan'},
    'heardFrom': 'colleague', 'segment': 'center', 'students': '200_1000', 'subject': '  رياضيات  ',
})
c.check('تسجيل بإسناد كامل', not full[1], full[1])
row = attribution_of(full)
c.check('سطر الإسناد اتكتب', row is not None)
if row:
    c.check('المصدر اتوحّد وكل الحقول حروف صغيرة', row['last'] and (row['last']['source'], row['last']['medium'], row['last']['campaign']) == ('facebook', 'paid', 'spring_e2e'), row['last'])
    c.check('«(not set)» اتشال', row['last'] and row['last']['content'] is None, row['last'])
    c.check('الخام محفوظ جنبه', row['raw']['last'] and row['raw']['last']['source'] == 'FB', row['raw'])
    c.check('أول حملة مجهولة مش نسخة من الآخر', row['first'] is None, row['first'])
    c.check('الصفحة من غير الاستعلام والـreferrer دومين بس', row['landing'] == '/ar/pricing' and row['referrerHost'] == 'l.facebook.com', (row['landing'], row['referrerHost']))
    c.check('الزرار والصفحة', row['page'] == {'kind': 'landing', 'slug': 'pricing', 'cta': 'plan-kayan'}, row['page'])
    c.check('أرقام الإعلان المعروفة بس', row['adIds'] == {'fbclid': 'IwAR3x_y-Z'}, row['adIds'])
    c.check('«عرفتنا منين» ونوع العميل', (row['heardFrom'], row['segment'], row['students'], row['subject']) == ('colleague', 'center', '200_1000', 'رياضيات'), row)
    c.check('ويب وبالبريد', (row['client'], row['method']) == ('web', 'email'), (row['client'], row['method']))
    c.check('حملة مش في السجلّ = من غير معرّف', row['campaign'] is None, row['campaign'])

junk = register(f'e2e-mkt-b-{stamp}@example.com', attribution={
    'last': {'source': '<script>', 'campaign': '{{campaign.name}}'}, 'click': '{"$ne":null}',
    'heardFrom': 'hacker', 'segment': 'x', 'page': {'kind': 'evil', 'slug': 'x'}, 'lastAt': 99999999999999,
})
c.check('مدخل بايظ مابيوقّعش التسجيل', not junk[1], junk[1])
c.check('ردّ التسجيل نفس الشكل والرسالة', full[0] and junk[0] and full[0]['register']['message'] == junk[0]['register']['message'])
row = attribution_of(junk)
c.check('البايظ بيتشال مش بيتخزّن', row and row['last'] is None and row['click'] is None and row['heardFrom'] is None and row['page'] is None, row)

legacy = register(f'e2e-mkt-c-{stamp}@example.com', utm={'utm_source': 'TikTok', 'utm_campaign': 'Old_Way'})
row = attribution_of(legacy)
c.check('الوسم القديم (register.utm) لسه بيتسجّل', row and row['last'] and (row['last']['source'], row['last']['campaign']) == ('tiktok', 'old_way'), row and row['last'])

status, location, _ = follow(f'nope-{stamp}')
c.check('رابط مش موجود ← 302 للرئيسية', status == 302 and location and '/go/' not in location, (status, location))

if not (os.environ.get('ADMIN_EMAIL') and os.environ.get('ADMIN_PASSWORD')):
    print('\n   ↳ من غير ADMIN_EMAIL/ADMIN_PASSWORD: الحملات والروابط والتقارير اتخطّت')
    sys.exit(c.done())

PUBLIC_API = lib.API
lib.API = PUBLIC_API.replace('/graphql', '/admin/graphql')
admin = must('mutation($i: AdminLoginInput!){ login(input:$i){ tokens { accessToken } } }',
             {'i': {'type': 'EMAIL', 'identifier': os.environ['ADMIN_EMAIL'], 'password': os.environ['ADMIN_PASSWORD'], 'context': CONTEXT}})['login']['tokens']['accessToken']

options = must('{ marketingOptions { data { sources mediums shortUrlBase linkHosts } } }', token=admin)['marketingOptions']['data']
c.check('الخيارات: قوايم مقفولة وبداية الرابط', 'meta' in options['sources'] and 'paid' in options['mediums'] and options['shortUrlBase'].endswith('/go'), options)

CAMPAIGN = 'mutation($i: AdminMarketingCampaignInput!){ createMarketingCampaign(input:$i){ data { _id code status } } }'
campaign = must(CAMPAIGN, {'i': {'name': f'E2E حملة {stamp}', 'budgetMinor': 500000, 'startsOn': '2026-10-01', 'endsOn': '2026-12-31'}}, admin)['createMarketingCampaign']['data']
c.check('حملة بكود محايد من ٥ حروف', len(campaign['code']) == 5 and campaign['status'] == 'active', campaign)
c.rejects('حملة بكود مستخدم', q(CAMPAIGN, {'i': {'name': 'dup', 'code': campaign['code']}}, admin))
c.rejects('حملة نهايتها قبل بدايتها', q(CAMPAIGN, {'i': {'name': 'bad', 'startsOn': '2026-12-01', 'endsOn': '2026-11-01'}}, admin))

ITEM = 'mutation($i: AdminMarketingItemInput!){ createMarketingItem(input:$i){ data { _id code shelf } } }'
content = must(ITEM, {'i': {'shelf': 'content', 'name': f'فيديو E2E {stamp}', 'kind': 'video'}}, admin)['createMarketingItem']['data']
audience = must(ITEM, {'i': {'shelf': 'audience', 'name': f'مراكز E2E {stamp}', 'kind': 'centers'}}, admin)['createMarketingItem']['data']
c.check('محتوى وجمهور بأكواد', content['code'] and audience['code'] and content['code'] != audience['code'])
c.rejects('عنصر بنوع مش من القايمة', q(ITEM, {'i': {'shelf': 'content', 'name': 'x', 'kind': 'hologram'}}, admin))

LINK = 'mutation($i: AdminCreateCampaignLinkInput!){ createCampaignLink(input:$i){ data { _id slug shortUrl destination } } }'
base = {'campaign': campaign['_id'], 'source': 'meta', 'medium': 'paid'}
c.rejects('وجهة برّه دوميناتنا', q(LINK, {'i': {**base, 'destination': 'https://evil.com/?academyos.example'}}, admin))
c.rejects('دومين شبيه', q(LINK, {'i': {**base, 'destination': 'https://academyos.example.evil.com/'}}, admin))
c.rejects('مصدر مش من القايمة', q(LINK, {'i': {**base, 'source': 'fb', 'destination': 'https://academyos.example/ar'}}, admin))
link = must(LINK, {'i': {**base, 'content': content['_id'], 'audience': audience['_id'], 'destination': 'https://academyos.example/ar/pricing?utm_source=old', 'slug': f'e2e-{stamp}'}}, admin)['createCampaignLink']['data']
c.check('رابط بمسار مخصّص', link['slug'] == f'e2e-{stamp}' and link['shortUrl'].endswith(f'/go/e2e-{stamp}'), link)
c.check('الوسم المكتوب في الوجهة اتشال', 'utm_source' not in link['destination'], link['destination'])
c.rejects('نفس المسار مرّتين', q(LINK, {'i': {**base, 'destination': 'https://academyos.example/ar', 'slug': f'e2e-{stamp}'}}, admin))

status, location, cookies = follow(link['slug'], '?fbclid=IwAR_e2e_1&x=1')
c.check('الرابط ← 302', status == 302, status)
c.check('الوجهة فيها الوسم بالأكواد', location and f"utm_campaign={campaign['code']}" in location and f"utm_content={content['code']}" in location and f"utm_term={audience['code']}" in location and 'utm_source=meta' in location, location)
c.check('مُعاملات الإعلان والزيارة بتعدّي', location and 'fbclid=IwAR_e2e_1' in location and 'x=1' in location, location)
click_id = location.split('eec=')[1].split('&')[0] if location and 'eec=' in location else None
c.check('معرّف الضغطة في الرابط وفي كوكي', click_id and any(f'academyos_click={click_id}' in cookie for cookie in cookies), cookies)
clicked = db('click', click_id) if click_id else None
c.check('الضغطة: موبايل، إنستجرام، رقم الإعلان', clicked and (clicked['device'], clicked['inApp'], clicked['adIds'].get('fbclid')) == ('mobile', 'instagram', 'IwAR_e2e_1') and not clicked['bot'], clicked)
c.check('البصمة مش العنوان', clicked and clicked.get('ipHash') and '.' not in clicked['ipHash'], clicked and clicked.get('ipHash'))
status, location, cookies = follow(link['slug'], ua='facebookexternalhit/1.1')
c.check('معاينة فيسبوك: تحويل من غير ضغطة', status == 302 and 'eec=' not in (location or '') and not any('academyos_click' in cookie for cookie in cookies), (location, cookies))

lib.API = PUBLIC_API
by_click = register(f'e2e-mkt-d-{stamp}@example.com', attribution={
    'click': click_id, 'last': {'source': 'google', 'campaign': 'older'}, 'lastAt': int(time.time() * 1000) - 3_600_000,
    'first': {'source': 'youtube', 'campaign': 'first_touch'},
})
row = attribution_of(by_click)
c.check('الضغطة ← الرابط والحملة والمحتوى والجمهور بالمعرّف', row and row['link'] == link['_id'] and row['campaign'] == campaign['_id'] and row['content'] == content['_id'] and row['audience'] == audience['_id'], row)
c.check('آخر حملة = وسم الرابط، وأول حملة فاضلة', row and row['last']['campaign'] == campaign['code'] and row['first']['campaign'] == 'first_touch', row and (row['last'], row['first']))
reused = register(f'e2e-mkt-e-{stamp}@example.com', attribution={'click': click_id})
row = attribution_of(reused)
c.check('نفس الضغطة لحساب تاني مابتتحسبش', row and row['link'] is None, row and row['link'])
lib.API = PUBLIC_API.replace('/graphql', '/admin/graphql')

COST = 'mutation($i: AdminAddCampaignCostInput!){ addCampaignCost(input:$i){ data { _id voidedAt } } }'
c.rejects('صرف بفترة مقلوبة', q(COST, {'i': {'campaign': campaign['_id'], 'from': '2026-10-10', 'to': '2026-10-01', 'amountMinor': 1000}}, admin))
today = time.strftime('%Y-%m-%d')
cost = must(COST, {'i': {'campaign': campaign['_id'], 'link': link['_id'], 'from': today, 'to': today, 'amountMinor': 150000, 'note': 'e2e'}}, admin)['addCampaignCost']['data']
c.check('صرف اتسجّل', cost['_id'] and cost['voidedAt'] is None)

REPORT = '''query($id: ID!){ marketingCampaign(id:$id){ data {
  campaign { code linksCount }
  report { totals { clicks visitors signups costMinor cplMinor lowSample } dimensions { dimension rows { key label metrics { signups clicks } } } }
  links { slug metrics { clicks signups costMinor } } costs { _id } } } }'''
detail = must(REPORT, {'id': campaign['_id']}, admin)['marketingCampaign']['data']
totals = detail['report']['totals']
c.check('تقرير الحملة: الضغطة والتسجيل والصرف', totals['clicks'] >= 1 and totals['signups'] >= 1 and totals['costMinor'] == 150000, totals)
c.check('تكلفة التسجيل محسوبة والعيّنة صغيرة', totals['cplMinor'] and totals['lowSample'] is True, totals)
row = next((x for x in detail['links'] if x['slug'] == link['slug']), None)
c.check('الرابط بأرقامه وصرفه', row and row['metrics'] and row['metrics']['signups'] >= 1 and row['metrics']['costMinor'] == 150000, row)
links_dim = next((d for d in detail['report']['dimensions'] if d['dimension'] == 'link'), None)
c.check('تقسيم الروابط بالاسم', links_dim and any(r['label'] == link['slug'] for r in links_dim['rows']), links_dim)

overview = must('{ marketingOverview { data { totals { signups } dimensions { dimension rows { key label registered } } } } }', token=admin)['marketingOverview']['data']
heard = next((d for d in overview['dimensions'] if d['dimension'] == 'heard_from'), {'rows': []})
c.check('النظرة العامّة فيها «عرفتنا منين»', any(r['key'] == 'colleague' for r in heard['rows']), heard)
campaigns_dim = next((d for d in overview['dimensions'] if d['dimension'] == 'campaign'), {'rows': []})
c.check('حملة غير مسجّلة بتظهر بنصّها', any(r['key'] == 'tag:spring_e2e' and r['registered'] is False for r in campaigns_dim['rows']), campaigns_dim['rows'][:5])

SIGNUPS = 'query($i: AdminMarketingSignupsInput){ marketingSignups(input:$i){ data { total rows { user { fullname } campaign { code } link { code } heardFrom } } } }'
log = must(SIGNUPS, {'i': {'campaign': campaign['_id']}}, admin)['marketingSignups']['data']
c.check('سجلّ التسجيلات بفلتر الحملة = صفّ التقرير', log['total'] == totals['signups'] and all(r['campaign'] and r['campaign']['code'] == campaign['code'] for r in log['rows']), log)
card = must('query($u: ID!){ userMarketingAttribution(userId:$u){ data { link { code } campaign { name } } } }', {'u': by_click[0]['register']['user']['_id']}, admin)['userMarketingAttribution']['data']
c.check('بطاقة «جاء من» للحساب', card and card['link']['code'] == link['slug'], card)

must('mutation($id: ID!){ voidCampaignCost(id:$id){ data { voidedAt } } }', {'id': cost['_id']}, admin)
c.rejects('إلغاء الصرف مرّتين', q('mutation($id: ID!){ voidCampaignCost(id:$id){ data { voidedAt } } }', {'id': cost['_id']}, admin))
must('mutation($id: ID!, $i: AdminUpdateCampaignLinkInput!){ updateCampaignLink(id:$id, input:$i){ data { status } } }', {'id': link['_id'], 'i': {'status': 'paused'}}, admin)
status, location, _ = follow(link['slug'])
c.check('الرابط الموقوف بيحوّل للوجهة من غير وسم', status == 302 and 'utm_' not in (location or '') and 'eec=' not in (location or ''), location)
for item in (content, audience):
    must('mutation($id: ID!, $i: AdminMarketingItemInput!){ updateMarketingItem(id:$id, input:$i){ data { status } } }', {'id': item['_id'], 'i': {'status': 'archived'}}, admin)
archived = must('mutation($id: ID!, $i: AdminMarketingCampaignInput!){ updateMarketingCampaign(id:$id, input:$i){ data { status history { field } } } }',
                {'id': campaign['_id'], 'i': {'status': 'archived'}}, admin)['updateMarketingCampaign']['data']
c.check('الحملة اتأرشفت والتغيير في التاريخ', archived['status'] == 'archived' and any(h['field'] == 'status' for h in archived['history']), archived)
c.rejects('رابط جديد في حملة مؤرشفة', q(LINK, {'i': {**base, 'destination': 'https://academyos.example/ar'}}, admin))
lib.API = PUBLIC_API

sys.exit(c.done())

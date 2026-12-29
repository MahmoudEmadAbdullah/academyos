import os
import sys
import time

import lib
from lib import CONTEXT, Checks, host_of, must, q, staff_token

c = Checks()
token = staff_token()
STAMP = int(time.time()) % 10**6
A, B = f'e2e-blog-{STAMP}', f'e2e-blog2-{STAMP}'
for sub, name in [(A, 'E2E Blog'), (B, 'E2E Blog 2')]:
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', {'i': {'name': name, 'subdomain': sub}}, token)

DETAIL = 'id slug previousSlugs state revision publishedAt content { title body tags { slug label } categoryId } draft { title }'
CREATE = f'mutation($i: CreateBlogPostInput!){{ createBlogPost(input:$i){{ post {{ {DETAIL} }} }} }}'
SAVE = f'mutation($id: ID!, $r: Int!, $i: BlogPostContentInput!){{ saveBlogPost(id:$id, revision:$r, input:$i){{ post {{ {DETAIL} }} }} }}'
PUBLISH = f'mutation($id: ID!, $r: Int!, $at: DateTime){{ publishBlogPost(id:$id, revision:$r, at:$at){{ post {{ {DETAIL} }} }} }}'
SLUG = f'mutation($id: ID!, $s: String!){{ changeBlogPostSlug(id:$id, slug:$s){{ post {{ {DETAIL} }} }} }}'
GET = f'query($id: ID!){{ blogPost(id:$id){{ post {{ {DETAIL} }} }} }}'
DELETE = 'mutation($ids: [ID!]!){ deleteBlogPosts(ids:$ids){ count } }'
RESTORE = f'mutation($id: ID!){{ restoreBlogPost(id:$id){{ post {{ {DETAIL} }} }} }}'
CATEGORY = 'mutation($i: SaveBlogCategoryInput!){ saveBlogCategory(input:$i){ category { id postsCount } } }'
DEL_CATEGORY = 'mutation($id: ID!){ deleteBlogCategory(id:$id){ success } }'
MOVE = 'mutation($f: ID!, $t: ID){ moveBlogCategoryPosts(from:$f, to:$t){ count } }'
STORE_LIST = 'query($h: String!, $c: String){ storeBlogPosts(host:$h, category:$c){ total notFound posts { id slug title } categories { slug postsCount } } }'
STORE_POST = 'query($h: String!, $s: String!){ storeBlogPost(host:$h, slug:$s){ redirect post { id title body } related { id } } }'
FEED = 'query($h: String!){ storeBlogFeed(host:$h){ posts { slug } } }'
VIEW = 'mutation($h: String!, $s: String!, $v: String!){ recordBlogPostView(host:$h, slug:$s, visitor:$v){ success } }'
TEMPLATE = 'query($h: String!, $k: String!){ renderTemplate(host:$h, key:$k){ page { key sections { widget } } } }'


def a(query, variables=None):
    return q(query, variables, token, A)


def store_slugs(host):
    return [post['slug'] for post in must(STORE_LIST, {'h': host, 'c': None})['storeBlogPosts']['posts']]


def content(title, body, **extra):
    return {'title': title, 'body': body, **extra}


try:
    HOST, HOST_B = host_of(A), host_of(B)

    created = must(CREATE, {'i': content(f'مقالة الاختبار {STAMP}', [
        {'type': 'paragraph', 'text': 'فقرة فيها [رابط خبيث](javascript:alert(1)) و**عريض**'},
        {'type': 'script', 'text': '<script>alert(1)</script>'},
        {'type': 'image', 'src': 'https://evil.example.com/x.png'},
        {'type': 'heading', 'level': 2, 'text': 'عنوان'},
        {'type': 'list', 'items': ['أ', '', 'ب']},
    ], tags=['فيزياء', '#فيزياء', 'Math'], slug=f'test-post-{STAMP}')}, token, A)['createBlogPost']['post']
    pid = created['id']
    body = created['content']['body']
    c.check('بتبدأ مسوّدة', created['state'] == 'draft' and created['publishedAt'] is None, created)
    c.check('النوع المجهول والصورة الخارجية اتشالوا', [b['type'] for b in body] == ['paragraph', 'heading', 'list'], body)
    c.check('الرابط javascript اتحوّل نصًّا', 'javascript' not in body[0]['text'] and 'رابط خبيث' in body[0]['text'], body[0])
    c.check('البند الفاضي اتشال', body[2]['items'] == ['أ', 'ب'], body[2])
    c.check('الوسوم من غير تكرار', [t['label'] for t in created['content']['tags']] == ['فيزياء', 'Math'], created['content']['tags'])
    c.check('الرابط اللي اتكتب', created['slug'] == f'test-post-{STAMP}', created['slug'])

    c.check('المسوّدة مش في القايمة العامّة', created['slug'] not in store_slugs(HOST))
    c.check('ولا بالرابط', must(STORE_POST, {'h': HOST, 's': created['slug']})['storeBlogPost']['post'] is None)
    c.rejects('نشر مقالة فاضية', a(PUBLISH, {'id': must(CREATE, {'i': content(f'فاضية {STAMP}', [])}, token, A)['createBlogPost']['post']['id'], 'r': 0, 'at': None}))

    c.rejects('جدولة بعد أكتر من سنة', a(PUBLISH, {'id': pid, 'r': created['revision'], 'at': '2099-01-01T10:00:00.000Z'}))
    c.rejects('ميعاد في الماضي', a(PUBLISH, {'id': pid, 'r': created['revision'], 'at': '2020-01-01T00:00:00.000Z'}))
    current = must(GET, {'id': pid}, token, A)['blogPost']['post']
    soon = time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime(time.time() + 3600))
    sched = must(PUBLISH, {'id': pid, 'r': current['revision'], 'at': soon}, token, A)['publishBlogPost']['post']
    c.check('مجدولة', sched['state'] == 'scheduled', sched['state'])
    c.check('المجدولة مش ظاهرة للزائر', must(STORE_POST, {'h': HOST, 's': sched['slug']})['storeBlogPost']['post'] is None)
    c.check('ولا في الـfeed', sched['slug'] not in [p['slug'] for p in must(FEED, {'h': HOST})['storeBlogFeed']['posts']])

    MENUS = 'query{ platformMenus { menus { handle items { title type value } } } }'
    def blog_links():
        menus = must(MENUS, token=token, platform=A)['platformMenus']['menus']
        return {m['handle']: sum(1 for i in m['items'] if i['type'] == 'URL' and i['value'] == '/blog') for m in menus}
    c.check('مفيش رابط مدوّنة قبل أول نشر', all(count == 0 for count in blog_links().values()), blog_links())

    live = must(PUBLISH, {'id': pid, 'r': sched['revision'], 'at': None}, token, A)['publishBlogPost']['post']
    c.check('منشورة', live['state'] == 'published')
    links = blog_links()
    c.check('أول نشر بيضيف «المدوّنة» للقايمة الرئيسية والفوتر', links.get('main-menu') == 1 and links.get('footer-menu') == 1, links)
    c.check('ظاهرة للزائر', must(STORE_POST, {'h': HOST, 's': live['slug']})['storeBlogPost']['post'] is not None)

    edited = must(SAVE, {'id': pid, 'r': live['revision'], 'i': content(f'عنوان معدّل {STAMP}', [{'type': 'paragraph', 'text': 'متن جديد'}])}, token, A)['saveBlogPost']['post']
    c.check('الحفظ على المنشور بيروح مسوّدة', edited['draft'] and edited['draft']['title'] == f'عنوان معدّل {STAMP}' and edited['content']['title'] == f'مقالة الاختبار {STAMP}', edited)
    c.check('الزائر شايف القديم', must(STORE_POST, {'h': HOST, 's': live['slug']})['storeBlogPost']['post']['title'] == f'مقالة الاختبار {STAMP}')
    c.rejects('تعارض: حفظ برقم قديم', a(SAVE, {'id': pid, 'r': live['revision'], 'i': content('تبويب تاني', [])}))
    republished = must(PUBLISH, {'id': pid, 'r': edited['revision'], 'at': None}, token, A)['publishBlogPost']['post']
    c.check('والنشر التاني مابيكرّرش الرابط', blog_links().get('main-menu') == 1, blog_links())
    c.check('نشر التعديلات', republished['draft'] is None and must(STORE_POST, {'h': HOST, 's': live['slug']})['storeBlogPost']['post']['title'] == f'عنوان معدّل {STAMP}')

    moved = must(SLUG, {'id': pid, 's': f'new-link-{STAMP}'}, token, A)['changeBlogPostSlug']['post']
    c.check('الرابط القديم محفوظ', live['slug'] in moved['previousSlugs'], moved['previousSlugs'])
    c.check('القديم بيرجّع تحويل', must(STORE_POST, {'h': HOST, 's': live['slug']})['storeBlogPost']['redirect'] == f'new-link-{STAMP}')
    other = must(CREATE, {'i': content(f'تانية {STAMP}', [{'type': 'paragraph', 'text': 'x'}])}, token, A)['createBlogPost']['post']
    c.rejects('رابط مستخدم لمقالة تانية', a(SLUG, {'id': other['id'], 's': f'new-link-{STAMP}'}))
    c.rejects('ولا رابطها القديم', a(SLUG, {'id': other['id'], 's': live['slug']}))

    cat = must(CATEGORY, {'i': {'name': f'قسم {STAMP}', 'slug': f'cat-{STAMP}'}}, token, A)['saveBlogCategory']['category']
    cat2 = must(CATEGORY, {'i': {'name': f'قسم تاني {STAMP}'}}, token, A)['saveBlogCategory']['category']
    current = must(GET, {'id': pid}, token, A)['blogPost']['post']
    saved = must(SAVE, {'id': pid, 'r': current['revision'], 'i': content(current['content']['title'], [{'type': 'paragraph', 'text': 'x'}], category=cat['id'])}, token, A)['saveBlogPost']['post']
    must(PUBLISH, {'id': pid, 'r': saved['revision'], 'at': None}, token, A)
    listing = must(STORE_LIST, {'h': HOST, 'c': f'cat-{STAMP}'})['storeBlogPosts']
    c.check('صفحة القسم فيها المقالة', listing['total'] == 1 and not listing['notFound'], listing)
    c.check('عدّاد القسم اتعاد', any(row['slug'] == f'cat-{STAMP}' and row['postsCount'] == 1 for row in listing['categories']), listing['categories'])
    c.check('قسم مش موجود = notFound', must(STORE_LIST, {'h': HOST, 'c': 'nope'})['storeBlogPosts']['notFound'])
    c.rejects('قسم فيه مقالات مابيتمسحش', a(DEL_CATEGORY, {'id': cat['id']}))
    c.check('نقل المقالات', must(MOVE, {'f': cat['id'], 't': cat2['id']}, token, A)['moveBlogCategoryPosts']['count'] >= 1)
    c.check('وبعدها الحذف', a(DEL_CATEGORY, {'id': cat['id']})[1] is None)
    c.rejects('قسم منصّة تانية مابيتربطش', q(SAVE, {'id': must(CREATE, {'i': content(f'ب {STAMP}', [])}, token, B)['createBlogPost']['post']['id'], 'r': 0,
                                                    'i': content('x', [], category=cat2['id'])}, token, B))

    c.rejects('منصّة تانية مابتقراش المقالة بالمعرّف', q(GET, {'id': pid}, token, B))
    c.check('ولا تحذفها', must(DELETE, {'ids': [pid]}, token, B)['deleteBlogPosts']['count'] == 0)
    c.check('والمقالة لسه موجودة', must(GET, {'id': pid}, token, A)['blogPost']['post']['state'] == 'published')
    c.check('ولا تلاقيها بالرابط على نطاقها', must(STORE_POST, {'h': HOST_B, 's': f'new-link-{STAMP}'})['storeBlogPost']['post'] is None)

    visitor = f'e2evisitor{STAMP}'
    for _ in range(3):
        must(VIEW, {'h': HOST, 's': f'new-link-{STAMP}', 'v': visitor})
    views = must('query($id: ID!){ blogPost(id:$id){ post { views } } }', {'id': pid}, token, A)['blogPost']['post']['views']
    c.check('المشاهدة مرّة لكل زائر في اليوم', views == 1, views)
    c.check('مشاهدة مقالة مش موجودة بنفس الردّ', must(VIEW, {'h': HOST, 's': 'nope', 'v': visitor})['recordBlogPostView']['success'])

    ANALYTICS = 'query{ blogAnalytics(period: LAST_7_DAYS){ data { days views totals { views orders published } posts { id views orders conversion } } } }'
    stats = must(ANALYTICS, token=token, platform=A)['blogAnalytics']['data']
    row = next((post for post in stats['posts'] if post['id'] == pid), None)
    c.check('التحليلات: المشاهدة في يومها', len(stats['days']) == 7 and stats['views'][-1] >= 1 and stats['totals']['views'] >= 1, stats['totals'])
    c.check('والمقالة في الجدول بمشاهدتها وتحويل صفر', row and row['views'] == 1 and row['orders'] == 0 and row['conversion'] == 0, row)
    c.check('ومقالة اتنشرت في الفترة', stats['totals']['published'] >= 1, stats['totals'])
    c.check('منصّة تانية مالهاش أرقام الأولى', must(ANALYTICS, token=token, platform=B)['blogAnalytics']['data']['totals']['views'] == 0)

    for key, widget in [('blog', 'blog-feed'), ('article', 'article-body')]:
        page = must(TEMPLATE, {'h': HOST, 'k': key})['renderTemplate']['page']
        c.check(f'قالب {key} فيه {widget}', any(s['widget'] == widget for s in page['sections']), page)
    c.rejects('مفتاح قالب مش معروف', q(TEMPLATE, {'h': HOST, 'k': 'courses'}))

    c.check('الحذف', must(DELETE, {'ids': [pid]}, token, A)['deleteBlogPosts']['count'] == 1)
    c.check('المحذوفة مش ظاهرة', f'new-link-{STAMP}' not in store_slugs(HOST))
    restored = must(RESTORE, {'id': pid}, token, A)['restoreBlogPost']['post']
    c.check('بترجع مسوّدة', restored['state'] == 'draft', restored['state'])

    if os.environ.get('ADMIN_EMAIL') and os.environ.get('ADMIN_PASSWORD'):
        PUBLIC_API = lib.API
        lib.API = PUBLIC_API.replace('/graphql', '/admin/graphql')
        admin = must('mutation($i: AdminLoginInput!){ login(input:$i){ tokens { accessToken } } }',
                     {'i': {'type': 'EMAIL', 'identifier': os.environ['ADMIN_EMAIL'], 'password': os.environ['ADMIN_PASSWORD'], 'context': CONTEXT}})['login']['tokens']['accessToken']
        c.rejects('مقالة أكاديمي أو إس من غير لغة', q('mutation($i: CreateBlogPostInput!){ createAdminBlogPost(input:$i){ post { id } } }', {'i': content('x', [])}, admin))
        site = must('mutation($i: CreateBlogPostInput!){ createAdminBlogPost(input:$i){ post { id slug revision locale } } }',
                    {'i': content(f'مقالة الموقع {STAMP}', [{'type': 'paragraph', 'text': 'x'}, {'type': 'course', 'course': 'a' * 24}], locale='ar', slug=f'site-post-{STAMP}')}, admin)['createAdminBlogPost']['post']
        c.check('بلغتها', site['locale'] == 'ar')
        must('mutation($id: ID!, $r: Int!){ publishAdminBlogPost(id:$id, revision:$r){ success } }', {'id': site['id'], 'r': site['revision']}, admin)
        lib.API = PUBLIC_API
        public = must('query($l: String!, $s: String!){ siteBlogPost(locale:$l, slug:$s){ post { id body } } }', {'l': 'ar', 's': site['slug']})['siteBlogPost']['post']
        c.check('ظاهرة في الهبوط ومن غير بلوك كورس', public and all(b['type'] != 'course' for b in public['body']), public)
        c.check('ومش في اللغة التانية', must('query($l: String!, $s: String!){ siteBlogPost(locale:$l, slug:$s){ post { id } } }', {'l': 'en', 's': site['slug']})['siteBlogPost']['post'] is None)
        c.check('ومش على نطاق منصّة', must(STORE_POST, {'h': HOST, 's': site['slug']})['storeBlogPost']['post'] is None)
        c.check('والمنصّة مش في مدوّنة الموقع', all(p['slug'] != f'new-link-{STAMP}' for p in must('query{ siteBlogPosts(locale:"ar"){ posts { slug } } }')['siteBlogPosts']['posts']))
        lib.API = PUBLIC_API.replace('/graphql', '/admin/graphql')
        must('mutation($ids: [ID!]!){ deleteAdminBlogPosts(ids:$ids){ count } }', {'ids': [site['id']]}, admin)
        lib.API = PUBLIC_API
    else:
        print('\n   ↳ من غير ADMIN_EMAIL/ADMIN_PASSWORD: مدوّنة أكاديمي أو إس اتخطّت')
finally:
    for sub in (A, B):
        c.check(f'تنظيف: {sub}', q('mutation{ deletePlatform { success } }', token=token, platform=sub)[1] is None)

sys.exit(c.done())

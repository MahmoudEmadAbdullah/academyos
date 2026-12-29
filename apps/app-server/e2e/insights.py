from lib import Checks, e2e_platform, host_of, must, q, staff_token, student_token

INSIGHTS = """query{ platformInsights(limit: 8){ data { _id source periodStart periodEnd stage
                scores { overall content traffic conversion engagement completion }
                numbers summary { ar en } insights { title { ar en } description { ar en } severity }
                recommendations { title { ar en } reason { ar en } action } createdAt } } }"""
ACTIONS = {'courses', 'offers', 'theme', 'students', 'payment_methods', 'domains', 'analytics', None}
PARTS = ['content', 'traffic', 'conversion', 'engagement', 'completion']

c = Checks()
token = staff_token()
A = e2e_platform(token)
B = 'e2e-courses-b'

rows = must(INSIGHTS, None, token, A)['platformInsights']['data']
c.check('الاستعلام بيرجع قايمة', isinstance(rows, list), rows)

if not rows:
    print('ℹ️  المنصّة مالهاش تحليل لسه — اطلب «حلّل المنصّة» من أطلس وشغّل السويت تاني')
else:
    c.check('الأحدث أولًا', [r['createdAt'] for r in rows] == sorted((r['createdAt'] for r in rows), reverse=True))
    for row in rows:
        tag = row['createdAt'][:16]
        scores = row['scores']
        known = [scores[key] for key in PARTS if scores[key] is not None]
        c.check(f'{tag}: الدرجات في المدى', all(0 <= value <= 100 for value in known), scores)
        expected = round(sum(known) / len(known)) if known else None
        c.check(f'{tag}: العامّة متوسّط المعروف',
                scores['overall'] is not None and expected is not None and abs(scores['overall'] - expected) <= 1
                if known else scores['overall'] is None, (scores, expected))
        c.check(f'{tag}: ٣ ملاحظات و٣ توصيات بالكتير', len(row['insights']) <= 3 and len(row['recommendations']) <= 3,
                (len(row['insights']), len(row['recommendations'])))
        c.check(f'{tag}: الخطورة من القايمة', all(note['severity'] in ('GOOD', 'INFO', 'WARNING') for note in row['insights']),
                row['insights'])
        c.check(f'{tag}: المسارات من القايمة المسموحة', all(item['action'] in ACTIONS for item in row['recommendations']),
                [item['action'] for item in row['recommendations']])
        c.check(f'{tag}: الفترة ٣٠ يومًا', row['periodStart'] < row['periodEnd'], (row['periodStart'], row['periodEnd']))
        c.check(f'{tag}: الأرقام متخزّنة مع التحليل', isinstance(row['numbers'], dict) and 'enrollments30' in row['numbers'],
                row['numbers'])
        texts = [row['summary']] if row['summary'] else []
        texts += [note[key] for note in row['insights'] for key in ('title', 'description')]
        texts += [item[key] for item in row['recommendations'] for key in ('title', 'reason')]
        c.check(f'{tag}: كل نص باللغتين', all(value and value['ar'] and value['en'] for value in texts), texts[:2])
        if row['summary'] is None:
            c.check(f'{tag}: من غير نموذج = من غير نص', not row['insights'] and not row['recommendations'], row)

other = must(INSIGHTS, None, token, B)['platformInsights']['data']
mine = {row['_id'] for row in rows}
c.check('منصّة تانية ماشافتش تحليلات الأولى', not (mine & {row['_id'] for row in other}), other)
c.rejects('الطالب مايقراش التحليل', q(INSIGHTS, None, student_token(host_of(A)), A))
c.rejects('من غير توكن مرفوض', q(INSIGHTS, None, None, A))
c.rejects('من غير منصّة مرفوض', q(INSIGHTS, None, token))

raise SystemExit(c.done())

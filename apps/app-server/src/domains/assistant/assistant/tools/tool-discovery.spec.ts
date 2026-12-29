import { toolDescription, toolName } from '../shared/tool.types';
import { rankLexically } from '../utils/lexical-rank.util';
import { ALL_DOMAIN_TOOLS } from './domain-tools';

const docs = ALL_DOMAIN_TOOLS.map((tool) => ({ item: tool, name: toolName(tool), text: toolDescription(tool) }));
const top = (query: string, k = 3): string[] => rankLexically(query, docs, k).map((hit) => toolName(hit.item));

describe('اكتشاف أدوات المتابعة والكوبونات', () => {
  it.each([
    ['مين مادخلش الأسبوع ده', 'listAtRiskStudents'],
    ['طلاب في خطر', 'listAtRiskStudents'],
    ['مين اشتراكه هيخلص', 'listAtRiskStudents'],
    ['ذكّر الطلاب اللي وقفوا', 'remindAtRiskStudents'],
    ['ابعت تذكير للطلاب', 'remindAtRiskStudents'],
    ['طلبات لم تكتمل', 'listAbandonedCheckouts'],
    ['مين بدأ يشتري وماكمّلش', 'listAbandonedCheckouts'],
    ['ذكّر أصحاب الطلبات اللي ماكملتش', 'remindAbandonedCheckouts'],
    ['شغّل التذكير التلقائي', 'setCheckoutAutoRemind'],
    ['الكوبونات', 'listCoupons'],
    ['أكواد الخصم', 'listCoupons'],
    ['اعمل كوبون خصم', 'createCoupon'],
    ['وقّف كوبون', 'setCouponActive'],
    ['مقالات المدوّنة', 'listBlogPosts'],
    ['امتحاناتي', 'listExams'],
    ['فيه امتحان مستنّي تصحيح؟', 'listExams'],
    ['وصلت كام ورقة في التصحيح الورقي', 'listPaperExams'],
    ['مين محتاج متابعة بعد الامتحان', 'examReport'],
    ['الأبواب الضعيفة في الامتحان', 'examReport'],
    ['اكتبلي مقالة عن المذاكرة', 'draftBlogPost'],
  ])('«%s» ← %s', (query, tool) => {
    expect(top(query)).toContain(tool);
  });

  it('أسماء الأدوات فريدة', () => {
    const names = docs.map((doc) => doc.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('كل أداة كتابة ليها صفحة نتيجتها بتبان فيها', () => {
    const missing = ALL_DOMAIN_TOOLS.filter((tool) => tool.write && !tool.page).map(toolName);
    expect(missing).toEqual([]);
  });

  it('كل أداة كتابة جديدة معلَّمة `write` وليها صلاحية', () => {
    for (const name of ['remindAtRiskStudents', 'remindAbandonedCheckouts', 'setCheckoutAutoRemind', 'createCoupon', 'setCouponActive']) {
      const tool = ALL_DOMAIN_TOOLS.find((item) => toolName(item) === name)!;
      expect(tool.write).toBe(true);
      expect(tool.requiredActions?.length).toBeGreaterThan(0);
    }
  });
});

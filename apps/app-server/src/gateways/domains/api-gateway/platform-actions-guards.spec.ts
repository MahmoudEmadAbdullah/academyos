import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';
import * as ts from 'typescript';

const ROOT = __dirname;

const ANY_MEMBER: Record<string, string> = {
  platform: 'قشرة اللوحة — كل عضو لازم يعرف المنصّة وصلاحياته فيها',
  leavePlatform: 'العضو بيخرج بنفسه',
  deletePlatform: 'المالك بس — بيتفحص بـ`access.isOwner`',
  platformSubscription: 'كل عضو لازم يعرف إن اللوحة مقفولة وليه',
  platformNavCounts: 'شارات الشريط — كل رقم بيتحسب بصلاحية قسمه جوّه الـresolver، والباقي `null`',
  todayDesk: 'حصص اليوم ومهامّي — كل جزء بصلاحية قسمه جوّه الـresolver، والباقي `null`',
  overviewPulse: 'كروت الرئيسية — كل جزء بصلاحية قسمه جوّه الـresolver، والباقي `null`',
  overviewActivity: 'سجلّ النشاط — كل سطر بصلاحية العملية اللي اتسجّلت عليه (`payload.actions`)، والمقيّد عملياته بس',
  platformEntitlements: 'نفس السبب — للعرض، والفحص الحقيقي في الحارس',
  atlasCredits: 'شريط رصيد أطلس — أطلس لكل الأعضاء وأدواته بصلاحياتها',
  quotaPacks: 'كتالوج الحِزم — الشراء نفسه للمالك',
  buyQuotaPack: 'المالك بس — من محفظته',
  quoteSubscription: 'المالك بس — من محفظته',
  subscribe: 'المالك بس — من محفظته',
  setSubscriptionAutoRenew: 'المالك بس',
  notifications: 'مقيّدة بالمستلم من الجلسة وبصلاحية كل إشعار وقت القراءة',
  unreadNotifications: 'نفس قيد `notifications`',
  markNotificationsRead: 'إشعارات المنادي نفسه بس',
  assistantConversations: 'محادثات المنادي نفسه بس',
  assistantConversationMessages: 'محادثات المنادي نفسه بس',
  deleteAssistantConversation: 'محادثات المنادي نفسه بس',
  resetAssistantSession: 'جلسة المنادي نفسه بس',
  stopAssistantRun: 'أدوار المنادي نفسه بس — الخدمة بتقارن المنصّة والمستخدم',
};

type Operation = { name: string; file: string; guarded: boolean; scoped: boolean };

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return name.endsWith('.ts') && !name.endsWith('.spec.ts') ? [path] : [];
  });

function operationsOf(path: string): Operation[] {
  const source = readFileSync(path, 'utf8');
  if (!/@(Query|Mutation)\(/.test(source)) return [];
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const text = (node: ts.Node) => (ts.canHaveDecorators(node) ? (ts.getDecorators(node) ?? []).map((d) => d.getText(file)).join(' ') : '');
  const result: Operation[] = [];

  file.forEachChild((node) => {
    if (!ts.isClassDeclaration(node)) return;
    const onClass = text(node);
    for (const member of node.members) {
      if (!ts.isMethodDeclaration(member)) continue;
      const onMethod = text(member);
      if (!/@(Query|Mutation)\(/.test(onMethod)) continue;
      const all = `${onClass} ${onMethod}`;
      result.push({
        name: /name:\s*['"](\w+)['"]/.exec(onMethod)?.[1] ?? member.name.getText(file),
        file: relative(ROOT, path).replace(/\\/g, '/'),
        guarded: /PlatformAccessGuard/.test(all),
        scoped: /@RequirePlatformAction\(/.test(all),
      });
    }
  });
  return result;
}

const operations = files(ROOT).flatMap(operationsOf);
const platformOps = operations.filter((op) => op.guarded);

describe('api gateway platform actions', () => {
  it('فيه عمليات تتفحص أصلًا', () => expect(platformOps.length).toBeGreaterThan(100));

  it.each(platformOps.filter((op) => !(op.name in ANY_MEMBER)).map((op) => [op.name, op.file, op.scoped] as const))(
    '%s (%s) بيسمّي صلاحيته',
    (_name, _file, scoped) => expect(scoped).toBe(true),
  );

  it('القايمة المفتوحة مافيهاش اسم اتمسح أو اتحطّت عليه صلاحية', () => {
    const stale = Object.keys(ANY_MEMBER).filter((name) => !platformOps.some((op) => op.name === name && !op.scoped));
    expect(stale).toEqual([]);
  });
});

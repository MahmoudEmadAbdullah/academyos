import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';
import * as ts from 'typescript';

const ROOT = __dirname;

const REVIEWED = new Set<string>([
  'platform',
  'leavePlatform',
  'platformSubscription',
  'platformEntitlements',
  'platformNavCounts',
  'notifications',
  'unreadNotifications',
  'markNotificationsRead',
  'platformCourses',
  'platformCourse',
  'updateCourse',
  'publishCourse',
  'createCourseSection',
  'renameCourseSection',
  'deleteCourseSection',
  'createLesson',
  'updateLesson',
  'deleteLesson',
  'moveCourseItem',
  'reorderCourseItems',
  'courseReviews',
  'moderateCourseReview',
  'platformCertificates',
  'classSessions',
  'saveClassSession',
  'deleteClassSession',
  'scheduleTemplates',
  'saveScheduleTemplate',
  'previewScheduleTemplate',
  'publishScheduleTemplate',
  'deleteScheduleTemplate',
  'cancelClassSession',
  'restoreClassSession',
  'rescheduleClassSession',
  'sessionAttendance',
  'attendanceCode',
  'setAttendance',
  'attendanceOverview',
  'attendanceDesk',
  'attendanceSheet',
  'lessonFollowUp',
  'studentRecord',
  'learningOverview',
  'rooms',
  'platformStudents',
  'studentRoster',
  'overviewActivity',
  'overviewPulse',
  'todayDesk',
  'saveStudentNote',
  'platformStudentsSummary',
  'studentGroups',
  'studentGroup',
  'studentAccess',
  'platformStudentProgress',
  'lessonCheckpointAnswers',
  'studentGuardian',
  'lessonHeatmap',
  'coursesPerformance',
  'courseLearnersProgress',
  'exams',
  'exam',
  'saveExam',
  'deleteExam',
  'generateExamForms',
  'setExamForm',
  'deleteExamForm',
  'swapExamFormQuestion',
  'publishExam',
  'closeExam',
  'extendExam',
  'releaseExamResults',
  'scheduleExamResults',
  'withdrawExamResults',
  'voidExamQuestion',
  'examAttempts',
  'examAttempt',
  'examStats',
  'examGradingQueue',
  'examGradingAnswers',
  'examAiGradingPlan',
  'runExamAiGrading',
  'gradeExamAnswer',
  'approveAiGrades',
  'preparePaperSheets',
  'createPaperScanUpload',
  'registerPaperScans',
  'retryPaperScan',
  'paperProgress',
  'paperMarksQueue',
  'resolvePaperMark',
  'preparePaperBlankSheets',
  'paperStudentCodes',
  'paperLooseSheets',
  'assignPaperSheet',
  'createPaperScanLink',
  'revokePaperScanLinks',
  'setPaperAiReading',
  'paperOverview',
  'paperReviewCount',
  'questionBanks',
  'questions',
  'saveQuestionBank',
  'questionBankFolders',
  'saveQuestionBankFolder',
  'deleteQuestionBankFolder',
  'createLessonBanks',
  'assessmentCurriculum',
  'deleteQuestionBank',
  'saveQuestion',
  'deleteQuestions',
  'importQuestions',
  'questionImportTemplate',
  'createQuestionImportUpload',
  'importQuestionsFile',
  'bankPracticeStats',
  'platformOrders',
  'platformOrder',
  'ordersSummary',
  'approveOrder',
  'rejectOrder',
  'refundOrder',
  'media',
  'platformMedia',
  'createMediaUpload',
  'confirmMediaUpload',
  'updateMedia',
  'deleteMedia',
  'platformMediaUsage',
]);

type Operation = { name: string; file: string; marked: boolean; reason: boolean; readsScope: boolean };

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return name.endsWith('.ts') && !name.endsWith('.spec.ts') ? [path] : [];
  });

function operationsOf(path: string): Operation[] {
  const source = readFileSync(path, 'utf8');
  if (!/@CourseScoped\(/.test(source)) return [];
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  const text = (node: ts.Node) => (ts.canHaveDecorators(node) ? (ts.getDecorators(node) ?? []).map((d) => d.getText(file)).join(' ') : '');
  const result: Operation[] = [];

  file.forEachChild((node) => {
    if (!ts.isClassDeclaration(node)) return;
    for (const member of node.members) {
      if (!ts.isMethodDeclaration(member)) continue;
      const onMethod = text(member);
      if (!/@(Query|Mutation)\(/.test(onMethod)) continue;
      const marked = /@CourseScoped\(/.test(onMethod);
      result.push({
        name: /name:\s*['"](\w+)['"]/.exec(onMethod)?.[1] ?? member.name.getText(file),
        file: relative(ROOT, path).replace(/\\/g, '/'),
        marked,
        reason: /@CourseScoped\(\s*['"`]/.test(onMethod),
        readsScope: member.parameters.some((param) => /@CurrentStaffScope\(/.test(text(param))),
      });
    }
  });
  return result;
}

const scoped = files(ROOT).flatMap(operationsOf).filter((op) => op.marked);

describe('api gateway staff scope', () => {
  it('فيه عمليات متعلّمة أصلًا', () => expect(scoped.length).toBeGreaterThan(5));

  it.each(scoped.map((op) => [op.name, op.file, op] as const))('%s (%s) بيقرا النطاق أو مكتوب سببه', (_name, _file, op) => {
    expect(op.reason || op.readsScope).toBe(true);
  });

  it.each(scoped.map((op) => [op.name, op.file] as const))('%s (%s) اتراجع وموجود في REVIEWED', (name) => {
    expect(REVIEWED.has(name)).toBe(true);
  });

  it('REVIEWED مافيهاش اسم اتشال عنه المزخرف', () => {
    const stale = [...REVIEWED].filter((name) => !scoped.some((op) => op.name === name));
    expect(stale).toEqual([]);
  });
});

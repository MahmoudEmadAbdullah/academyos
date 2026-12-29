import { ProgressModule } from 'src/domains/courses/progress/progress.module';
import { Module } from '@nestjs/common';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { CdnStorageModule } from 'src/domains/cdn/storage/storage.module';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import {
  ExamAttempt,
  ExamAttemptSchema,
} from './attempts/schemas/exam-attempt.schema';
import * as attempts from './attempts/services';
import { Exam, ExamSchema } from './exams/schemas/exam.schema';
import { ExamForm, ExamFormSchema } from './exams/schemas/exam-form.schema';
import * as exams from './exams/services';
import * as grading from './grading/services';
import {
  PaperLooseSheet,
  PaperLooseSheetSchema,
} from './paper/schemas/paper-loose-sheet.schema';
import {
  PaperScanLink,
  PaperScanLinkSchema,
} from './paper/schemas/paper-scan-link.schema';
import { PaperScan, PaperScanSchema } from './paper/schemas/paper-scan.schema';
import {
  PaperSheet,
  PaperSheetSchema,
} from './paper/schemas/paper-sheet.schema';
import * as paper from './paper/services';
import * as paperGrading from './paper/grading/services';
import {
  PracticeCard,
  PracticeCardSchema,
} from './practice/schemas/practice-card.schema';
import {
  PracticeSession,
  PracticeSessionSchema,
} from './practice/schemas/practice-session.schema';
import * as practice from './practice/services';
import {
  QuestionBank,
  QuestionBankSchema,
} from './question-banks/schemas/question-bank.schema';
import {
  QuestionBankFolder,
  QuestionBankFolderSchema,
} from './question-banks/schemas/question-bank-folder.schema';
import {
  Question,
  QuestionSchema,
} from './question-banks/schemas/question.schema';
import * as banks from './question-banks/services';

const services = [
  banks,
  exams,
  attempts,
  grading,
  practice,
  paper,
  paperGrading,
]
  .flatMap((group) => Object.values(group))
  .filter(
    (value): value is new (...args: never[]) => unknown =>
      typeof value === 'function',
  );

@Module({
  imports: [
    NotifyModule,
    MongooseModule.forFeature([
      { name: QuestionBank.name, schema: QuestionBankSchema },
      { name: QuestionBankFolder.name, schema: QuestionBankFolderSchema },
      { name: Question.name, schema: QuestionSchema },
      { name: Exam.name, schema: ExamSchema },
      { name: ExamForm.name, schema: ExamFormSchema },
      { name: ExamAttempt.name, schema: ExamAttemptSchema },
      { name: PracticeCard.name, schema: PracticeCardSchema },
      { name: PracticeSession.name, schema: PracticeSessionSchema },
      { name: PaperSheet.name, schema: PaperSheetSchema },
      { name: PaperScan.name, schema: PaperScanSchema },
      { name: PaperLooseSheet.name, schema: PaperLooseSheetSchema },
      { name: PaperScanLink.name, schema: PaperScanLinkSchema },
    ]),
    CoursesModule,
    ProgressModule,
    AccessModule,
    PlatformAccountsModule,
    CdnStorageModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class ExamsDomainModule {}

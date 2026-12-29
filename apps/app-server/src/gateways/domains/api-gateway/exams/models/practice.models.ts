import {
  Field,
  ID,
  InputType,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { IsBoolean, IsMongoId, IsOptional, IsString } from 'class-validator';
import { PracticeSessionDocument } from 'src/domains/exams/practice/schemas/practice-session.schema';
import { PracticeOverview } from 'src/domains/exams/practice/services';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { PracticeReason, QuestionDifficulty, QuestionType } from '@academyos/enums';

registerEnumType(PracticeReason, { name: 'ApiPracticeReason' });

@ObjectType('ApiPracticeOption')
export class ApiPracticeOption {
  @Field(() => ID) _id: string;
  @Field(() => String) text: string;
}

@ObjectType('ApiPracticeItem')
export class ApiPracticeItem {
  @Field(() => ID) question: string;
  @Field(() => QuestionType) type: QuestionType;
  @Field(() => QuestionDifficulty) difficulty: QuestionDifficulty;
  @Field(() => PracticeReason) reason: PracticeReason;
  @Field(() => String) text: string;
  @Field(() => [ApiPracticeOption]) options: ApiPracticeOption[];
  @Field(() => [String]) tags: string[];
  @Field(() => Boolean) answered: boolean;
  @Field(() => ID, { nullable: true }) answerOption: string | null;
  @Field(() => Boolean, { nullable: true }) answerBoolean: boolean | null;
  @Field(() => Boolean, { nullable: true, description: 'null قبل الإجابة' })
  correct: boolean | null;
  @Field(() => ID, { nullable: true, description: 'null قبل الإجابة' })
  correctOption: string | null;
  @Field(() => Boolean, { nullable: true, description: 'null قبل الإجابة' })
  correctBoolean: boolean | null;
  @Field(() => String, { nullable: true, description: 'null قبل الإجابة' })
  explanation: string | null;
}

@ObjectType('ApiPracticeSession')
export class ApiPracticeSession {
  @Field(() => String) day: string;
  @Field(() => [ApiPracticeItem]) items: ApiPracticeItem[];
  @Field(() => Int) answered: number;
  @Field(() => Int) correct: number;
  @Field(() => Boolean) completed: boolean;
}

@ObjectType('ApiPracticeDay')
export class ApiPracticeDay {
  @Field(() => String) day: string;
  @Field(() => Boolean) done: boolean;
}

@ObjectType('ApiPracticeStreak')
export class ApiPracticeStreak {
  @Field(() => Int) current: number;
  @Field(() => Int) best: number;
}

@ObjectType('ApiPracticeTotals')
export class ApiPracticeTotals {
  @Field(() => Int) answered: number;
  @Field(() => Int) correct: number;
  @Field(() => Int, { description: 'أسئلة متاحة للتدريب' }) questions: number;
  @Field(() => Int, { description: 'أتقنها — جاوبها صح مرّات متتالية' })
  mastered: number;
  @Field(() => Int, { description: 'حان وقت مراجعتها' }) due: number;
}

@ObjectType('ApiPracticeTopic')
export class ApiPracticeTopic {
  @Field(() => String) tag: string;
  @Field(() => Int) answered: number;
  @Field(() => Int, { description: '٠–١٠٠' }) percent: number;
}

@ObjectType('ApiPracticeOverview')
export class ApiPracticeOverview {
  @Field(() => Boolean, { description: 'فيه بنك تدريب مفتوح للطالب' })
  available: boolean;
  @Field(() => String) day: string;
  @Field(() => ApiPracticeSession, {
    nullable: true,
    description: 'null = لسه مابدأش النهارده',
  })
  today: ApiPracticeSession | null;
  @Field(() => ApiPracticeStreak) streak: ApiPracticeStreak;
  @Field(() => [ApiPracticeDay]) week: ApiPracticeDay[];
  @Field(() => ApiPracticeTotals) totals: ApiPracticeTotals;
  @Field(() => [ApiPracticeTopic], { description: 'الأضعف أولًا' })
  topics: ApiPracticeTopic[];
}

@ObjectType('ApiPracticeOverviewResponse')
export class ApiPracticeOverviewResponse extends BaseResponse {
  @Field(() => ApiPracticeOverview) practice: ApiPracticeOverview;
}

@ObjectType('ApiPracticeSessionResponse')
export class ApiPracticeSessionResponse extends BaseResponse {
  @Field(() => ApiPracticeSession) session: ApiPracticeSession;
  @Field(() => ApiPracticeStreak, {
    nullable: true,
    description: 'بعد آخر إجابة بس — السلسلة بعد ما اليوم اتقفل',
  })
  streak?: ApiPracticeStreak | null;
}

@InputType('ApiAnswerPracticeInput')
export class ApiAnswerPracticeInput {
  @Field(() => String) @IsString() host: string;
  @Field(() => ID) @IsMongoId() question: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() option?:
    string | null;
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  boolean?: boolean | null;
}

@ObjectType('ApiPracticeHardQuestion')
export class ApiPracticeHardQuestion {
  @Field(() => ID) question: string;
  @Field(() => String) text: string;
  @Field(() => Int) answers: number;
  @Field(() => Int) percent: number;
}

@ObjectType('ApiPracticeWeakTopic')
export class ApiPracticeWeakTopic {
  @Field(() => String) tag: string;
  @Field(() => Int) answers: number;
  @Field(() => Int) percent: number;
}

@ObjectType('ApiBankPracticeStats')
export class ApiBankPracticeStats {
  @Field(() => Int) students: number;
  @Field(() => Int, { description: 'درّبوا في آخر ٧ أيام' })
  activeStudents: number;
  @Field(() => Int) answers: number;
  @Field(() => Int, { nullable: true }) accuracy: number | null;
  @Field(() => [ApiPracticeHardQuestion]) hardest: ApiPracticeHardQuestion[];
  @Field(() => [ApiPracticeWeakTopic]) weakTopics: ApiPracticeWeakTopic[];
}

@ObjectType('ApiBankPracticeStatsResponse')
export class ApiBankPracticeStatsResponse extends BaseResponse {
  @Field(() => ApiBankPracticeStats) stats: ApiBankPracticeStats;
  @Field(() => Boolean, {
    description: 'تذكير التدريب بالبريد مفعّل — إعداد للمنصّة كلها مش للبنك',
  })
  remind: boolean;
}

@ObjectType('ApiPracticeReminderResponse')
export class ApiPracticeReminderResponse extends BaseResponse {
  @Field(() => Boolean) remind: boolean;
}

export function toStorePractice(
  session: PracticeSessionDocument,
): ApiPracticeSession {
  const items = session.items.map((item) => {
    const answered = Boolean(item.answeredAt);
    return {
      question: String(item.question),
      type: item.type,
      difficulty: item.difficulty,
      reason: item.reason,
      text: item.text,
      options: item.options.map((option) => ({
        _id: String(option._id),
        text: option.text,
      })),
      tags: item.tags ?? [],
      answered,
      answerOption: item.answerOption ? String(item.answerOption) : null,
      answerBoolean: item.answerBoolean ?? null,
      correct: answered ? item.correct : null,
      correctOption:
        answered && item.correctOption ? String(item.correctOption) : null,
      correctBoolean: answered ? (item.correctBoolean ?? null) : null,
      explanation: answered ? (item.explanation ?? null) : null,
    };
  });

  return {
    day: session.day,
    items,
    answered: items.filter((item) => item.answered).length,
    correct: items.filter((item) => item.correct).length,
    completed: Boolean(session.completedAt),
  };
}

export function toStoreOverview(
  overview: PracticeOverview,
): ApiPracticeOverview {
  return {
    ...overview,
    today: overview.today ? toStorePractice(overview.today) : null,
  };
}

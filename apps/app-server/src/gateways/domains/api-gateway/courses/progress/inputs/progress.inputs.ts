import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { ArrayMaxSize, IsArray, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { MAX_PLAY_SEGMENTS, MAX_WATCH_RANGES } from 'src/shared/constants';

@InputType('ApiWatchRangeInput')
export class ApiWatchRangeInput {
  @Field(() => Int, { description: 'ثانية البداية من أول الفيديو' })
  @IsNumber() @Min(0) start: number;

  @Field(() => Int) @IsNumber() @Min(0) end: number;
}

@InputType('ApiRecordLessonProgressInput')
export class ApiRecordLessonProgressInput {
  @Field(() => String, { description: 'دومين المنصّة — الحارس بيحلّ المنصّة منه' })
  @IsString() host: string;

  @Field(() => String, { description: 'slug الكورس' }) @IsString() course: string;

  @Field(() => ID) @IsString() lesson: string;

  @Field(() => [ApiWatchRangeInput], {
    description: 'الفترات المتفرَّج عليها **تراكميًا من أول ما الصفحة فتحت** — التكرار مابيضرّش',
  })
  @IsArray() @ArrayMaxSize(MAX_WATCH_RANGES) ranges: ApiWatchRangeInput[];

  @Field(() => Int, { description: 'مكان المؤشّر دلوقتي — لـ«كمّل من مكانك»' })
  @IsInt() @Min(0) @Max(360_000) position: number;

  @Field(() => [ApiWatchRangeInput], {
    nullable: true,
    description: 'مقاطع التشغيل الخام من آخر نبضة اتقبلت — من غير دمج، منها عدّاد الإعادة',
  })
  @IsOptional() @IsArray() @ArrayMaxSize(MAX_PLAY_SEGMENTS) plays?: ApiWatchRangeInput[] | null;

  @Field(() => String, { nullable: true, description: 'معرّف فتحة الصفحة — بيتولّد في المشغّل' })
  @IsOptional() @IsString() @MaxLength(64) playId?: string | null;

  @Field(() => Int, { nullable: true, description: 'رقم النبضة جوّه الفتحة — بيزيد مع كل نبضة' })
  @IsOptional() @IsInt() @Min(1) seq?: number | null;
}

@InputType('ApiCompleteLessonInput')
export class ApiCompleteLessonInput {
  @Field(() => String) @IsString() host: string;
  @Field(() => String) @IsString() course: string;
  @Field(() => ID) @IsString() lesson: string;
}

@InputType('ApiAnswerCheckpointInput')
export class ApiAnswerCheckpointInput {
  @Field(() => String) @IsString() host: string;
  @Field(() => String) @IsString() course: string;
  @Field(() => ID) @IsString() lesson: string;
  @Field(() => ID) @IsString() checkpoint: string;
  @Field(() => Int, { description: 'فهرس الاختيار' }) @IsInt() @Min(0) @Max(20) answer: number;
}

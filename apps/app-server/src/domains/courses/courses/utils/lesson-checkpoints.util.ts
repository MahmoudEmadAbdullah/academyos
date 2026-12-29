import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import {
  CHECKPOINT_MAX_OPTIONS,
  CHECKPOINT_MIN_GAP_SEC,
  CHECKPOINT_MIN_OPTIONS,
  CHECKPOINT_OPTION_MAX,
  CHECKPOINT_QUESTION_MAX,
  MAX_LESSON_CHECKPOINTS,
} from 'src/shared/constants';
import { LessonCheckpointDto } from '../dto/course.dto';
import { LessonCheckpoint } from '../schemas/lesson.schema';

const invalid = (message: string) => new BadRequestException({ code: 'INVALID_CHECKPOINT', message });

export function buildCheckpoints(
  input: LessonCheckpointDto[],
  existing: LessonCheckpoint[],
  durationSec: number | null,
): LessonCheckpoint[] {
  if (input.length > MAX_LESSON_CHECKPOINTS) {
    throw invalid(`أقصى عدد أسئلة في الدرس ${MAX_LESSON_CHECKPOINTS}`);
  }

  const known = new Set((existing ?? []).map((row) => String(row._id)));

  const built = input.map((row): LessonCheckpoint => {
    const atSec = Math.floor(Number(row.atSec));
    if (!Number.isFinite(atSec) || atSec < 1) throw invalid('يجب أن يكون وقت السؤال بعد الثانية الأولى');
    if (durationSec && atSec >= Math.floor(durationSec)) {
      throw invalid('يجب أن يكون وقت السؤال قبل نهاية الفيديو');
    }

    const question = String(row.question ?? '').trim();
    if (!question) throw invalid('نص السؤال مطلوب');
    if (question.length > CHECKPOINT_QUESTION_MAX) throw invalid('نص السؤال طويل أوي');

    const options = (row.options ?? []).map((option) => String(option ?? '').trim());
    if (options.length < CHECKPOINT_MIN_OPTIONS || options.length > CHECKPOINT_MAX_OPTIONS) {
      throw invalid(`يحتاج السؤال إلى ${CHECKPOINT_MIN_OPTIONS}–${CHECKPOINT_MAX_OPTIONS} اختيارات`);
    }
    if (options.some((option) => !option)) throw invalid('يوجد اختيار فارغ');
    if (options.some((option) => option.length > CHECKPOINT_OPTION_MAX)) throw invalid('فيه اختيار طويل أوي');
    if (new Set(options).size !== options.length) throw invalid('فيه اختيارين بنفس النص');

    if (!Number.isInteger(row.correct) || row.correct < 0 || row.correct >= options.length) {
      throw invalid('حدّد الإجابة الصح من الاختيارات');
    }

    const kept = row.id && known.has(String(row.id));
    return {
      _id: kept ? new Types.ObjectId(String(row.id)) : new Types.ObjectId(),
      atSec,
      question,
      options,
      correct: row.correct,
    };
  });

  if (new Set(built.map((row) => String(row._id))).size !== built.length) {
    throw invalid('نفس السؤال مبعوت مرتين');
  }

  built.sort((a, b) => a.atSec - b.atSec);
  for (let i = 1; i < built.length; i += 1) {
    if (built[i].atSec - built[i - 1].atSec < CHECKPOINT_MIN_GAP_SEC) {
      throw invalid(`يجب أن يفصل بين كل سؤالين ${CHECKPOINT_MIN_GAP_SEC} ثوانٍ على الأقل`);
    }
  }

  return built;
}

export function activeCheckpoints(checkpoints: LessonCheckpoint[] | undefined, durationSec: number): LessonCheckpoint[] {
  return (checkpoints ?? [])
    .filter((row) => !(durationSec > 0) || row.atSec < durationSec)
    .sort((a, b) => a.atSec - b.atSec);
}

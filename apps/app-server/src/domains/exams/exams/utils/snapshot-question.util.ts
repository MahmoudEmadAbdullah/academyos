import { Types } from 'mongoose';
import { QuestionDocument } from '../../question-banks/schemas/question.schema';
import { FormQuestion } from '../schemas/exam-form.schema';

export const snapshotQuestion = (question: QuestionDocument): FormQuestion => ({
  _id: new Types.ObjectId(),
  source: question._id,
  type: question.type,
  difficulty: question.difficulty,
  score: question.score,
  text: question.text,
  options: question.options.map((option) => ({
    _id: option._id,
    text: option.text,
  })),
  correctOption: question.correctOption,
  correctBoolean: question.correctBoolean,
  modelAnswer: question.modelAnswer,
  rubric: question.rubric.map((point) => ({
    _id: point._id,
    text: point.text,
    score: point.score,
  })),
  explanation: question.explanation,
  tags: [...question.tags],
});

import { Injectable } from '@nestjs/common';
import { LessonDocument } from '../schemas/lesson.schema';
import { FindLessonService } from './find-lesson.service';

@Injectable()
export class DeleteLessonService {
  constructor(private readonly findLessonService: FindLessonService) {}

  async execute(platformId: string, id: string): Promise<LessonDocument> {
    const lesson = await this.findLessonService.execute(platformId, id);
    lesson.deleted = true;
    return lesson.save();
  }
}

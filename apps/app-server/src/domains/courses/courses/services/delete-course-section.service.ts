import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { AnyBulkWriteOperation, Model } from 'mongoose';
import { CourseSection, CourseSectionDocument } from '../schemas/course-section.schema';
import { Lesson, LessonDocument } from '../schemas/lesson.schema';
import { FindCourseSectionService } from './find-course-section.service';
import { NextCoursePositionService } from './next-course-position.service';

@Injectable()
export class DeleteCourseSectionService {
  constructor(
    @InjectModel(CourseSection.name) private readonly sectionModel: Model<CourseSectionDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
    private readonly findCourseSectionService: FindCourseSectionService,
    private readonly nextCoursePositionService: NextCoursePositionService,
  ) {}

  async execute(platformId: string, id: string): Promise<CourseSectionDocument> {
    const section = await this.findCourseSectionService.execute(platformId, id);
    const course = section.course;
    const target = section.parent;

    const [childSections, childLessons] = await Promise.all([
      this.sectionModel.find({ course, parent: section._id, deleted: false }).select('position').lean(),
      this.lessonModel.find({ course, section: section._id, deleted: false }).select('position').lean(),
    ]);

    const children = [
      ...childSections.map((doc) => ({ doc, lesson: false })),
      ...childLessons.map((doc) => ({ doc, lesson: true })),
    ].sort((a, b) => a.doc.position - b.doc.position);

    let position = await this.nextCoursePositionService.execute(course, target);

    const sectionOps: AnyBulkWriteOperation<CourseSectionDocument>[] = [];
    const lessonOps: AnyBulkWriteOperation<LessonDocument>[] = [];

    for (const { doc, lesson } of children) {
      const filter = { _id: doc._id };
      if (lesson) {
        lessonOps.push({ updateOne: { filter, update: { $set: { section: target, position } } } });
      } else {
        sectionOps.push({ updateOne: { filter, update: { $set: { parent: target, position } } } });
      }
      position++;
    }

    await Promise.all([
      sectionOps.length ? this.sectionModel.bulkWrite(sectionOps) : null,
      lessonOps.length ? this.lessonModel.bulkWrite(lessonOps) : null,
    ]);

    await this.sectionModel.updateOne({ _id: section._id }, { $set: { deleted: true } });
    return section;
  }
}

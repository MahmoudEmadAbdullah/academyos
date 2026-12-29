import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CourseSection, CourseSectionDocument } from '../schemas/course-section.schema';
import { Lesson, LessonDocument } from '../schemas/lesson.schema';
import { CourseItemRef } from '../dto/course.dto';
import { FindCourseSectionService } from './find-course-section.service';
import { FindPlatformCourseService } from './find-platform-course.service';
import { CourseItemType } from '@academyos/enums';

@Injectable()
export class ReorderCourseItemsService {
  constructor(
    @InjectModel(CourseSection.name) private readonly sectionModel: Model<CourseSectionDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findCourseSectionService: FindCourseSectionService,
  ) {}

  async execute(
    platformId: string,
    courseId: string,
    parentId: string | null,
    items: CourseItemRef[],
  ): Promise<Types.ObjectId> {
    const course = await this.findPlatformCourseService.execute(platformId, courseId);
    const parent = parentId
      ? ((await this.findCourseSectionService.execute(platformId, parentId, String(course._id)))._id as Types.ObjectId)
      : null;

    const [sections, lessons] = await Promise.all([
      this.sectionModel.find({ course: course._id, parent, deleted: false }).select('position').lean(),
      this.lessonModel.find({ course: course._id, section: parent, deleted: false }).select('position').lean(),
    ]);

    const current = new Map<string, number>();
    for (const doc of sections) current.set(`${CourseItemType.SECTION}:${String(doc._id)}`, doc.position);
    for (const doc of lessons) current.set(`${CourseItemType.LESSON}:${String(doc._id)}`, doc.position);

    const keys = items.map((item) => `${item.type}:${item.id}`);
    if (keys.length !== current.size || new Set(keys).size !== keys.length || keys.some((key) => !current.has(key))) {
      throw new BadRequestException('يجب أن تتضمّن قائمة الترتيب جميع عناصر القسم مرّة واحدة');
    }

    const sectionOps: { updateOne: { filter: object; update: object } }[] = [];
    const lessonOps: { updateOne: { filter: object; update: object } }[] = [];

    items.forEach((item, position) => {
      if (current.get(`${item.type}:${item.id}`) === position) return;
      const op = {
        updateOne: { filter: { _id: new Types.ObjectId(item.id) }, update: { $set: { position } } },
      };
      (item.type === CourseItemType.LESSON ? lessonOps : sectionOps).push(op);
    });

    await Promise.all([
      sectionOps.length ? this.sectionModel.bulkWrite(sectionOps as never) : null,
      lessonOps.length ? this.lessonModel.bulkWrite(lessonOps as never) : null,
    ]);

    return course._id as Types.ObjectId;
  }
}

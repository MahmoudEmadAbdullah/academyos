import { Injectable } from '@nestjs/common';
import { EmitEventService } from '../services/emit-event.service';
import { BusinessEvents, EventActorType } from '@academyos/enums';

type Id = { toString(): string } | string;

@Injectable()
export class CourseEvents {
  constructor(private readonly emitEventService: EmitEventService) {}

  created(course: { _id: Id; platform: Id }, by?: Id | null): void {
    void this.emitEventService.execute({
      type: BusinessEvents.COURSE_CREATED,
      platform: course.platform,
      entity: { kind: 'course', id: course._id },
      actor: by ? { kind: EventActorType.STAFF, id: by } : null,
      dedupeKey: `course_created:${String(course._id)}`,
    });
  }

  published(course: { _id: Id; platform: Id }): void {
    void this.emitEventService.execute({
      type: BusinessEvents.COURSE_PUBLISHED,
      platform: course.platform,
      entity: { kind: 'course', id: course._id },
      dedupeKey: `course_published:${String(course._id)}`,
    });
  }

  unpublished(course: { _id: Id; platform: Id }): void {
    void this.emitEventService.execute({
      type: BusinessEvents.COURSE_UNPUBLISHED,
      platform: course.platform,
      entity: { kind: 'course', id: course._id },
    });
  }

  lessonCreated(lesson: { _id: Id; platform: Id; course: Id; kind: string }): void {
    void this.emitEventService.execute({
      type: BusinessEvents.LESSON_CREATED,
      platform: lesson.platform,
      entity: { kind: 'lesson', id: lesson._id },
      dedupeKey: `lesson_created:${String(lesson._id)}`,
      payload: { course: String(lesson.course), kind: lesson.kind },
    });
  }
}

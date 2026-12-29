import { Injectable } from '@nestjs/common';
import { EmitEventService } from '../services/emit-event.service';
import { BusinessEvents, EventActorType } from '@academyos/enums';

type Id = { toString(): string } | string;

interface LessonRef {
  platform: Id;
  platformAccount: Id;
  lesson: Id;
  course: Id;
}

@Injectable()
export class LearningEvents {
  constructor(private readonly emitEventService: EmitEventService) {}

  enrollmentGranted(input: {
    platform: Id;
    platformAccount: Id;
    source: 'purchase' | 'grant' | 'join_code';
    ref: Id;
    scope?: string | null;
    course?: Id | null;
    by?: Id | null;
  }): void {
    void this.emitEventService.execute({
      type: BusinessEvents.ENROLLMENT_GRANTED,
      platform: input.platform,
      entity: { kind: 'platform_account', id: input.platformAccount },
      actor: input.by
        ? { kind: EventActorType.STAFF, id: input.by }
        : { kind: EventActorType.STUDENT, id: input.platformAccount },
      dedupeKey: `enrollment_granted:${input.source}:${String(input.platformAccount)}:${String(input.ref)}`,
      payload: {
        source: input.source,
        scope: input.scope ?? null,
        course: input.course ? String(input.course) : null,
      },
    });
  }

  groupAccessGranted(input: { platform: Id; group: Id; entitlement: Id; scope: string; by?: Id | null }): void {
    void this.emitEventService.execute({
      type: BusinessEvents.GROUP_ACCESS_GRANTED,
      platform: input.platform,
      entity: { kind: 'student_group', id: input.group },
      actor: input.by ? { kind: EventActorType.STAFF, id: input.by } : null,
      dedupeKey: `group_access_granted:${String(input.entitlement)}`,
      payload: { scope: input.scope },
    });
  }

  lessonStarted(ref: LessonRef): void {
    this.lesson(BusinessEvents.LESSON_STARTED, ref);
  }

  lessonCompleted(ref: LessonRef): void {
    this.lesson(BusinessEvents.LESSON_COMPLETED, ref);
  }

  courseCompleted(input: { platform: Id; platformAccount: Id; course: Id }): void {
    void this.emitEventService.execute({
      type: BusinessEvents.COURSE_COMPLETED,
      platform: input.platform,
      entity: { kind: 'course', id: input.course },
      actor: { kind: EventActorType.STUDENT, id: input.platformAccount },
      dedupeKey: `course_completed:${String(input.platformAccount)}:${String(input.course)}`,
    });
  }

  certificateIssued(input: { platform: Id; platformAccount: Id; course: Id; certificate: Id }): void {
    void this.emitEventService.execute({
      type: BusinessEvents.CERTIFICATE_ISSUED,
      platform: input.platform,
      entity: { kind: 'certificate', id: input.certificate },
      actor: { kind: EventActorType.STUDENT, id: input.platformAccount },
      dedupeKey: `certificate_issued:${String(input.certificate)}`,
      payload: { course: String(input.course) },
    });
  }

  private lesson(type: BusinessEvents, ref: LessonRef): void {
    void this.emitEventService.execute({
      type,
      platform: ref.platform,
      entity: { kind: 'lesson', id: ref.lesson },
      actor: { kind: EventActorType.STUDENT, id: ref.platformAccount },
      dedupeKey: `${type}:${String(ref.platformAccount)}:${String(ref.lesson)}`,
      payload: { course: String(ref.course) },
    });
  }
}

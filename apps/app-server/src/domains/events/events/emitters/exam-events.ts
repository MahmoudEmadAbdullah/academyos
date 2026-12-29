import { Injectable } from '@nestjs/common';
import { EmitEventService } from '../services/emit-event.service';
import { BusinessEvents, EventActorType } from '@academyos/enums';

type Id = { toString(): string } | string;

interface AttemptRef {
  platform: Id;
  exam: Id;
  platformAccount: Id;
}

@Injectable()
export class ExamEvents {
  constructor(private readonly emitEventService: EmitEventService) {}

  published(exam: { _id: Id; platform: Id }, by?: Id | null): void {
    void this.emitEventService.execute({
      type: BusinessEvents.EXAM_PUBLISHED,
      platform: exam.platform,
      entity: { kind: 'exam', id: exam._id },
      actor: by ? { kind: EventActorType.STAFF, id: by } : null,
      dedupeKey: `exam_published:${String(exam._id)}`,
    });
  }

  started(ref: AttemptRef): void {
    this.attempt(BusinessEvents.EXAM_STARTED, ref);
  }

  submitted(ref: AttemptRef): void {
    this.attempt(BusinessEvents.EXAM_SUBMITTED, ref);
  }

  graded(ref: AttemptRef & { score: number; maxScore: number }): void {
    this.attempt(BusinessEvents.EXAM_GRADED, ref, { score: ref.score, maxScore: ref.maxScore });
  }

  practiceCompleted(ref: { platform: Id; platformAccount: Id; day: string; correct: number; total: number }): void {
    void this.emitEventService.execute({
      type: BusinessEvents.PRACTICE_COMPLETED,
      platform: ref.platform,
      actor: { kind: EventActorType.STUDENT, id: ref.platformAccount },
      dedupeKey: `practice_completed:${String(ref.platformAccount)}:${ref.day}`,
      payload: { correct: ref.correct, total: ref.total },
    });
  }

  private attempt(type: BusinessEvents, ref: AttemptRef, payload?: Record<string, unknown>): void {
    void this.emitEventService.execute({
      type,
      platform: ref.platform,
      entity: { kind: 'exam', id: ref.exam },
      actor: { kind: EventActorType.STUDENT, id: ref.platformAccount },
      dedupeKey: `${type}:${String(ref.exam)}:${String(ref.platformAccount)}`,
      payload,
    });
  }
}

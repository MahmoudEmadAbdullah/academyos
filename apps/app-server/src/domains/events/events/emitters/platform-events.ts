import { Injectable } from '@nestjs/common';
import { EmitEventService } from '../services/emit-event.service';
import { BusinessEvents, EventActorType } from '@academyos/enums';

type Id = { toString(): string } | string;

@Injectable()
export class PlatformEvents {
  constructor(private readonly emitEventService: EmitEventService) {}

  created(platform: { _id: Id }, owner: Id): void {
    void this.emitEventService.execute({
      type: BusinessEvents.PLATFORM_CREATED,
      platform: platform._id,
      entity: { kind: 'platform', id: platform._id },
      actor: { kind: EventActorType.STAFF, id: owner },
      dedupeKey: `platform_created:${String(platform._id)}`,
    });
  }

  studentRegistered(platformAccount: { _id: Id; platform: Id }): void {
    void this.emitEventService.execute({
      type: BusinessEvents.STUDENT_REGISTERED,
      platform: platformAccount.platform,
      entity: { kind: 'platform_account', id: platformAccount._id },
      actor: { kind: EventActorType.STUDENT, id: platformAccount._id },
      dedupeKey: `student_registered:${String(platformAccount._id)}`,
    });
  }
}

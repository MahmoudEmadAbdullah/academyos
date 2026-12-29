import { BadRequestException, Injectable } from '@nestjs/common';
import { Types } from 'mongoose';
import { AssignContactService } from '../../crm/services';
import { contactNotFound, type CrmActor } from '../utils/crm-actor.util';
import { FindCrmContactService } from './find-crm-contact.service';

export const CRM_ASSIGN_BATCH_MAX = 100;

export interface AssignResult {
  assigned: number;
  conflicted: number;
}

@Injectable()
export class CrmAssignmentService {
  constructor(
    private readonly assignContactService: AssignContactService,
    private readonly findCrmContactService: FindCrmContactService,
  ) {}

  async assign(actor: CrmActor, contactIds: string[], owner: string | null, now = new Date()): Promise<AssignResult> {
    const ids = [...new Set(contactIds)].filter((id) => Types.ObjectId.isValid(id));
    if (!ids.length) throw contactNotFound();
    if (ids.length > CRM_ASSIGN_BATCH_MAX) throw new BadRequestException(`يمكن إسناد ${CRM_ASSIGN_BATCH_MAX} عميل بحدٍّ أقصى في المرّة الواحدة`);
    const target = owner ? await this.assignContactService.assertRep(owner) : null;

    let assigned = 0;
    let conflicted = 0;
    for (const id of ids) {
      const contact = await this.findCrmContactService.visible(actor, id);
      try {
        await this.assignContactService.execute(contact._id, target, { by: actor.id, reason: target ? 'إسناد يدوي' : 'إعادة إلى غير المسندين' }, now);
        assigned++;
      } catch (error) {
        if ((error as { status?: number }).status === 409) conflicted++;
        else throw error;
      }
    }
    return { assigned, conflicted };
  }

  async claim(actor: CrmActor, contactId: string, now = new Date()): Promise<void> {
    const contact = await this.findCrmContactService.visible(actor, contactId);
    if (contact.owner?.equals(actor.id)) return;
    await this.assignContactService.assertRep(actor.id);
    await this.assignContactService.execute(contact._id, actor.id, { by: actor.id, reason: 'استلام من غير المسندين', onlyIfUnowned: true }, now);
  }
}

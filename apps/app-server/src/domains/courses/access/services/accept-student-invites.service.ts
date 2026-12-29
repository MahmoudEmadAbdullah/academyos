import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { StudentInvite, StudentInviteDocument } from '../schemas/student-invite.schema';
import { SetGroupMembershipService } from './set-group-membership.service';

@Injectable()
export class AcceptStudentInvitesService {
  private readonly logger = new Logger(AcceptStudentInvitesService.name);

  constructor(
    @InjectModel(StudentInvite.name) private readonly model: Model<StudentInviteDocument>,
    private readonly setGroupMembershipService: SetGroupMembershipService,
  ) {}

  async execute(platformId: string, platformAccountId: string, email: string | null | undefined): Promise<void> {
    const normalized = String(email ?? '').trim().toLowerCase();
    if (!normalized) return;

    try {
      const invite = await this.model.findOneAndUpdate(
        { platform: new Types.ObjectId(platformId), email: normalized, acceptedAt: null },
        { $set: { acceptedAt: new Date() } },
      );
      if (!invite?.group) return;

      await this.setGroupMembershipService.execute(platformId, String(invite.group), [platformAccountId], true);
    } catch (error) {
      this.logger.warn(`دعوة ماتنفّذتش · platform=${platformId} — ${(error as Error).message}`);
    }
  }
}

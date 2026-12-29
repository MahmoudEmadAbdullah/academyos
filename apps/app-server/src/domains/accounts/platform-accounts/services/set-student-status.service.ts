import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { noteAudit } from 'src/shared/utils/audit-note.util';
import { RevokeAllSessionsService } from 'src/domains/users/auth/sessions/services';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from '../schemas/platform-account.schema';
import { PlatformAccountStatus, SessionRevokeReason, SessionSubject } from '@academyos/enums';

@Injectable()
export class SetStudentStatusService {
  private readonly logger = new Logger(SetStudentStatusService.name);

  constructor(
    @InjectModel(PlatformAccount.name)
    private readonly model: Model<PlatformAccountDocument>,
    private readonly revokeAllSessionsService: RevokeAllSessionsService,
  ) {}

  async execute(
    platformId: string,
    id: string,
    status: PlatformAccountStatus,
  ): Promise<PlatformAccountDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('الطالب غير موجود');

    const platformAccount = await this.model.findOneAndUpdate(
      {
        _id: new Types.ObjectId(id),
        platform: new Types.ObjectId(platformId),
        deleted: false,
      },
      { $set: { status } },
      { new: true },
    );

    if (!platformAccount) throw new NotFoundException('الطالب غير موجود');
    noteAudit({ account: id, changes: [{ field: 'studentStatus', before: null, after: status }] });

    if (status === PlatformAccountStatus.SUSPENDED) {
      await this.revokeAllSessionsService.execute({
        subject: String(platformAccount.account),
        subjectType: SessionSubject.ACCOUNT,
        reason: SessionRevokeReason.ACCOUNT_BLOCKED,
      });
    }

    this.logger.log(`student ${status} · platform=${platformId} student=${id}`);

    return platformAccount;
  }
}

import { ForbiddenException, HttpException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from '../schemas/platform-account.schema';
import { PlatformEvents } from 'src/domains/events/events/emitters';
import { PlatformEntitlementsService } from 'src/domains/billing/entitlements/services';
import { PlatformAccountSource, PlatformAccountStatus } from '@academyos/enums';

export interface EnrollResult {
  platformAccount: PlatformAccountDocument;
  created: boolean;
}

@Injectable()
export class EnrollAccountService {
  private readonly logger = new Logger(EnrollAccountService.name);

  constructor(
    @InjectModel(PlatformAccount.name)
    private readonly model: Model<PlatformAccountDocument>,
    private readonly platformEvents: PlatformEvents,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
  ) {}

  async execute(input: {
    platform: string;
    account: string;
    displayName?: string | null;
    source: PlatformAccountSource;
  }): Promise<EnrollResult> {
    const platform = new Types.ObjectId(input.platform);
    const account = new Types.ObjectId(input.account);

    const existing = await this.model.findOne({ platform, account, deleted: false });
    if (existing) return { platformAccount: existing, created: false };

    try {
      await this.platformEntitlementsService.requireActive({ _id: platform });
      await this.platformEntitlementsService.requireLimit({ _id: platform }, 'students');
    } catch (error) {
      if (!(error instanceof HttpException)) throw error;
      this.logger.warn(`تسجيل طالب اترفض بسبب الباقة · platform=${input.platform} · ${error.message}`);
      throw new ForbiddenException({
        code: 'PLATFORM_REGISTRATION_CLOSED',
        message: 'التسجيل في هذه المنصّة متوقّف مؤقّتًا. يُرجى التواصل مع إدارة المنصّة.',
      });
    }

    const platformAccount = await this.model.create({
      platform,
      account,
      displayName: input.displayName?.trim() || null,
      status: PlatformAccountStatus.ACTIVE,
      joinedAt: new Date(),
      source: input.source,
    });

    this.logger.log(`student enrolled · platform=${input.platform} account=${input.account}`);
    this.platformEvents.studentRegistered({ _id: platformAccount._id as Types.ObjectId, platform });

    return { platformAccount, created: true };
  }
}

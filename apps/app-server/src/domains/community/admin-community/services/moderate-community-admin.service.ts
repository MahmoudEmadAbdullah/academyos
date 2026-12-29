import { BadRequestException, Injectable } from '@nestjs/common';
import { ApplyCommunityVerdictService, ApplyProfileVerdictService, type CommunityVerdictAction } from 'src/domains/community/community/services';
import { normalizeCommunityBody } from 'src/domains/community/community/utils/community.util';
import {
  COMMUNITY_LIMITS,
  COMMUNITY_REASON_CODES,
  CommunityReasonCode,
  CommunityTargetType,
} from '@academyos/constants';

export interface ModerateCommunityAdminInput {
  type: CommunityTargetType | 'profile';
  id: string;
  action: Exclude<CommunityVerdictAction, 'review'>;
  reasonCode?: CommunityReasonCode | null;
  note?: string | null;
  revision?: boolean | null;
}

@Injectable()
export class ModerateCommunityAdminService {
  constructor(
    private readonly applyVerdict: ApplyCommunityVerdictService,
    private readonly applyProfile: ApplyProfileVerdictService,
  ) {}

  async execute(input: ModerateCommunityAdminInput, adminId: string) {
    if (input.action === 'reject' && !(COMMUNITY_REASON_CODES as readonly string[]).includes(String(input.reasonCode))) {
      throw new BadRequestException('يُرجى اختيار سبب الرفض');
    }
    if (input.revision && !['approve', 'reject'].includes(input.action)) throw new BadRequestException('الإجراء غير متاح للتعديل المنتظر');
    const note = input.note ? normalizeCommunityBody(input.note).slice(0, COMMUNITY_LIMITS.adminNote) || null : null;

    if (input.type === 'profile') {
      if (input.action !== 'approve' && input.action !== 'reject') throw new BadRequestException('الإجراء غير متاح للتعديل المنتظر');
      const member = await this.applyProfile.execute({
        member: input.id,
        action: input.action,
        by: 'admin',
        admin: adminId,
        reasonCode: input.action === 'reject' ? input.reasonCode : null,
        note,
      });
      if (!member) throw new BadRequestException('تغيّرت حالة هذا المحتوى أو تمت مراجعته بالفعل');
      return member;
    }

    const row = await this.applyVerdict.execute({
      type: input.type,
      id: input.id,
      action: input.action,
      by: 'admin',
      admin: adminId,
      reasonCode: input.action === 'reject' ? input.reasonCode : null,
      note,
      revision: Boolean(input.revision),
    });
    if (!row) throw new BadRequestException('تغيّرت حالة هذا المحتوى أو تمت مراجعته بالفعل');
    return row;
  }
}

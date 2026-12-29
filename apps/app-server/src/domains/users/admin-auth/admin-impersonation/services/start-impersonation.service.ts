import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, randomBytes } from 'crypto';
import { Model, Types } from 'mongoose';
import { IMPERSONATION_CODE_TTL_SEC } from 'src/shared/constants';
import { FindUserByIdService } from '../../../users/services';
import { ImpersonationGrant, ImpersonationGrantDocument } from '../schemas/impersonation-grant.schema';
import { ImpersonationActor, assertCanImpersonate, normalizeImpersonationReason } from '../utils/impersonation-rules.util';

export const hashImpersonationCode = (code: string): string => createHash('sha256').update(code).digest('hex');

export interface StartImpersonationInput {
  actor: ImpersonationActor;
  platform: { _id: string; subdomain: string; owner: string };
  reason: unknown;
  ip?: string | null;
}

@Injectable()
export class StartImpersonationService {
  constructor(
    @InjectModel(ImpersonationGrant.name) private readonly model: Model<ImpersonationGrantDocument>,
    private readonly findUserByIdService: FindUserByIdService,
  ) {}

  async execute(input: StartImpersonationInput): Promise<{ code: string; expiresAt: Date }> {
    const reason = normalizeImpersonationReason(input.reason);

    const owner = await this.findUserByIdService.execute(input.platform.owner);
    if (!owner) throw new NotFoundException('مالك المنصّة غير موجود');

    assertCanImpersonate(input.actor, {
      _id: String(owner._id),
      blocked: Boolean(owner.blocked),
      deleted: Boolean(owner.deleted),
      isAdmin: Boolean(owner.adminRole),
    });

    const code = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + IMPERSONATION_CODE_TTL_SEC * 1000);

    await this.model.create({
      admin: new Types.ObjectId(input.actor.userId),
      owner: owner._id,
      platform: new Types.ObjectId(input.platform._id),
      subdomain: input.platform.subdomain,
      reason,
      codeHash: hashImpersonationCode(code),
      expiresAt,
      ip: input.ip ?? null,
    });

    return { code, expiresAt };
  }
}

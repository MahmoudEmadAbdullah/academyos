import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthContext } from '../../../auth/dto/auth-context.dto';
import { ClientContextDto } from '../../../auth/sessions/dto/client-context.dto';
import { toSessionSummary } from '../../../auth/sessions/dto/session.types';
import { CreateSessionService } from '../../../auth/sessions/services';
import { FindUserByIdService } from '../../../users/services';
import { ResolveAdminScopesService } from '../../admin-scopes/services';
import { ImpersonationGrant, ImpersonationGrantDocument } from '../schemas/impersonation-grant.schema';
import { assertCanImpersonate } from '../utils/impersonation-rules.util';
import { hashImpersonationCode } from './start-impersonation.service';
import { AdminScope, ClientType, ImpersonationErrorCode, SessionSubject } from '@academyos/enums';

const invalid = () =>
  new ForbiddenException({ code: ImpersonationErrorCode.CODE_INVALID, message: 'رابط الدخول غير صالح أو انتهت صلاحيته.' });

@Injectable()
export class RedeemImpersonationService {
  constructor(
    @InjectModel(ImpersonationGrant.name) private readonly model: Model<ImpersonationGrantDocument>,
    private readonly findUserByIdService: FindUserByIdService,
    private readonly resolveAdminScopesService: ResolveAdminScopesService,
    private readonly createSessionService: CreateSessionService,
  ) {}

  async execute(input: { code: string; context: ClientContextDto; auth: AuthContext }) {
    if (typeof input.code !== 'string' || input.code.length < 20 || input.code.length > 200) throw invalid();

    const now = new Date();
    const grant = await this.model.findOneAndUpdate(
      { codeHash: hashImpersonationCode(input.code), redeemedAt: null, expiresAt: { $gt: now } },
      { $set: { redeemedAt: now } },
      { new: true },
    );
    if (!grant) throw invalid();

    const adminId = String(grant.admin);
    const admin = await this.resolveAdminScopesService.execute(adminId).catch(() => null);
    if (!admin || !(admin.isSuperAdmin || admin.scopes.includes(AdminScope.PLATFORMS_IMPERSONATE))) throw invalid();

    const owner = await this.findUserByIdService.execute(String(grant.owner));
    if (!owner) throw invalid();
    assertCanImpersonate(
      { userId: adminId, isSuperAdmin: admin.isSuperAdmin },
      { _id: String(owner._id), blocked: Boolean(owner.blocked), deleted: Boolean(owner.deleted), isAdmin: Boolean(owner.adminRole) },
    );

    const { session, tokens } = await this.createSessionService.execute({
      subjectType: SessionSubject.USER,
      subject: String(owner._id),
      role: owner.role,
      phone: owner.phone,
      email: owner.email,
      client: ClientType.PLATFORM_WEB,
      context: {
        ...input.context,
        deviceId: `support:${adminId}`,
        deviceName: 'AcademyOS support session',
        useCookies: false,
      },
      fingerprint: input.auth.fingerprint,
      impersonation: { admin: adminId, platform: String(grant.platform) },
    });

    await this.model.updateOne({ _id: grant._id }, { $set: { session: session._id } });

    return { user: owner.toObject(), tokens, session: toSessionSummary(session), subdomain: grant.subdomain };
  }
}

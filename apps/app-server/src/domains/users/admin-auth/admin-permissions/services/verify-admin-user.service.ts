import { Injectable, NotFoundException } from '@nestjs/common';
import { UserDocument } from '../../../users/schemas/user.schema';
import { FindUserByIdService } from '../../../users/services';
import {
  ResolveAdminScopesService,
  ResolvedAdminScopes,
} from '../../admin-scopes/services/resolve-admin-scopes.service';

export interface VerifiedAdminUser {
  user: UserDocument;
  admin: ResolvedAdminScopes;
}

@Injectable()
export class VerifyAdminUserService {
  constructor(
    private readonly findUserByIdService: FindUserByIdService,
    private readonly resolveAdminScopesService: ResolveAdminScopesService,
  ) {}

  async execute(userId: string): Promise<VerifiedAdminUser> {
    const user = await this.findUserByIdService.execute(userId);
    if (!user) throw new NotFoundException('المستخدم غير موجود');

    const admin = await this.resolveAdminScopesService.execute(userId);
    return { user, admin };
  }
}

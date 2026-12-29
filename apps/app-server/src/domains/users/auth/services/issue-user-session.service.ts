import { Injectable } from '@nestjs/common';
import { UserDocument } from '../../users/schemas/user.schema';
import { CreateSessionService } from '../sessions/services';
import { ClientContextDto } from '../sessions/dto/client-context.dto';
import { toSessionSummary } from '../sessions/dto/session.types';
import { AuthContext } from '../dto/auth-context.dto';
import { SessionSubject } from '@academyos/enums';

@Injectable()
export class IssueUserSessionService {
  constructor(private readonly createSessionService: CreateSessionService) {}

  async execute(user: UserDocument, context: ClientContextDto, auth: AuthContext) {
    const { session, tokens } = await this.createSessionService.execute({
      subjectType: SessionSubject.USER,
      subject: String(user._id),
      role: user.role,
      phone: user.phone,
      email: user.email,
      client: auth.client,
      context,
      fingerprint: auth.fingerprint,
    });

    return {
      user: user.toObject(),
      tokens,
      session: toSessionSummary(session),
    };
  }
}

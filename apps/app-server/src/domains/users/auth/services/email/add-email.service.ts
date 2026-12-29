import { Injectable } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { UserDocument } from '../../../users/schemas/user.schema';
import { CheckEmailService } from './check-email.service';
import { AuthErrorCode, OtpPurpose } from '@academyos/enums';

@Injectable()
export class AddEmailService {
  constructor(private readonly checkEmailService: CheckEmailService) {}

  async execute(user: UserDocument, input: { email: string }) {
    if (user.email && user.emailVerified) {
      throw AuthException.conflict(AuthErrorCode.IDENTIFIER_ALREADY_USED, 'لديك بريد إلكتروني موثّق بالفعل');
    }

    return this.checkEmailService.execute({ email: input.email, purpose: OtpPurpose.ADD_IDENTIFIER });
  }
}

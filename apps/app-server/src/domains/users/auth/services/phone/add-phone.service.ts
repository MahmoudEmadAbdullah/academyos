import { Injectable } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { UserDocument } from '../../../users/schemas/user.schema';
import { CheckPhoneService } from './check-phone.service';
import { AuthErrorCode, OtpPurpose } from '@academyos/enums';

@Injectable()
export class AddPhoneService {
  constructor(private readonly checkPhoneService: CheckPhoneService) {}

  async execute(user: UserDocument, input: { phone: string; country?: string }) {
    if (user.phone && user.phoneVerified) {
      throw AuthException.conflict(AuthErrorCode.IDENTIFIER_ALREADY_USED, 'لديك رقم هاتف موثّق بالفعل');
    }

    return this.checkPhoneService.execute({ ...input, purpose: OtpPurpose.ADD_IDENTIFIER });
  }
}

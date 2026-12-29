import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash } from 'crypto';
import { Model } from 'mongoose';
import { PhoneHelperService } from 'src/shared/helpers/services/phone-helper.service';
import {
  CONTACT_MESSAGE_MAX,
  CONTACT_MESSAGE_MIN,
  CONTACT_NAME_MAX,
  CONTACT_PHONE_COUNTRY,
  CONTACT_RATE_PER_EMAIL,
  CONTACT_RATE_PER_IP,
  CONTACT_RATE_WINDOW_MS,
  type SupportedLocale,
} from 'src/shared/constants';
import { normalizeEmail } from 'src/shared/utils/phone.util';
import { ContactMessage, ContactMessageDocument } from '../schemas/contact-message.schema';

export interface SubmitContactMessageInput {
  name: string;
  email: string;
  phone: string;
  message: string;
  locale: SupportedLocale;
  ip: string | null;
}

@Injectable()
export class SubmitContactMessageService {
  constructor(
    @InjectModel(ContactMessage.name) private readonly model: Model<ContactMessageDocument>,
    private readonly phoneHelperService: PhoneHelperService,
  ) {}

  async execute(input: SubmitContactMessageInput): Promise<void> {
    const name = input.name.trim().replace(/\s+/g, ' ');
    const message = input.message.trim();
    if (!name || name.length > CONTACT_NAME_MAX) throw new BadRequestException('يُرجى كتابة الاسم');
    if (message.length < CONTACT_MESSAGE_MIN || message.length > CONTACT_MESSAGE_MAX) {
      throw new BadRequestException(`يجب أن تكون الرسالة بين ${CONTACT_MESSAGE_MIN} و${CONTACT_MESSAGE_MAX} حرف`);
    }

    const email = normalizeEmail(input.email);
    if (!email) throw new BadRequestException('البريد الإلكتروني غير صالح');
    const phone = this.phoneHelperService.normalize(input.phone, CONTACT_PHONE_COUNTRY).e164;

    const ipHash = input.ip ? createHash('sha256').update(input.ip).digest('hex') : null;
    const since = new Date(Date.now() - CONTACT_RATE_WINDOW_MS);
    const [byEmail, byIp] = await Promise.all([
      this.model.countDocuments({ email, createdAt: { $gte: since } }),
      ipHash ? this.model.countDocuments({ ipHash, createdAt: { $gte: since } }) : 0,
    ]);
    if (byEmail >= CONTACT_RATE_PER_EMAIL || byIp >= CONTACT_RATE_PER_IP) {
      throw new HttpException('تم إرسال رسائل كثيرة خلال وقت قصير. يُرجى المحاولة لاحقًا.', HttpStatus.TOO_MANY_REQUESTS);
    }

    await this.model.create({ name, email, phone, message, locale: input.locale, ipHash });
  }
}

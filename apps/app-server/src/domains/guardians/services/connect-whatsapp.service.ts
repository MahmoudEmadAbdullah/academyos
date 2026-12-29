import { BadRequestException, ConflictException, HttpException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { WhatsAppCloudService } from 'src/infra/whatsapp/whatsapp-cloud.service';
import { seal } from 'src/shared/utils/secret-box.util';
import { PlatformWhatsapp, PlatformWhatsappDocument } from '../schemas/platform-whatsapp.schema';
import { generateWhatsappPin, initialTemplates } from '../utils/whatsapp-connection.util';
import { CheckWhatsappConnectionsService } from './check-whatsapp-connections.service';
import { WhatsappErrorCode } from '@academyos/enums';

export interface ConnectWhatsappInput {
  code: string;
  wabaId: string;
  phoneNumberId?: string | null;
  coexistence: boolean;
}

@Injectable()
export class ConnectWhatsappService {
  private readonly logger = new Logger(ConnectWhatsappService.name);

  constructor(
    @InjectModel(PlatformWhatsapp.name) private readonly model: Model<PlatformWhatsappDocument>,
    private readonly whatsAppCloudService: WhatsAppCloudService,
    private readonly checkWhatsappConnectionsService: CheckWhatsappConnectionsService,
    private readonly config: ConfigService,
  ) {}

  async execute(platformId: string, userId: string, input: ConnectWhatsappInput): Promise<PlatformWhatsappDocument> {
    const key = this.config.get<string>('paymentCredentialsKey') ?? '';
    if (!this.whatsAppCloudService.signupConfig() || !key) {
      throw new BadRequestException({
        code: !key ? WhatsappErrorCode.KEY_NOT_CONFIGURED : WhatsappErrorCode.SIGNUP_NOT_CONFIGURED,
        message: 'ربط واتساب غير مهيّأ على الخادم — يُرجى التواصل مع الدعم',
      });
    }

    const platform = new Types.ObjectId(platformId);
    if (await this.model.exists({ platform })) {
      throw new ConflictException({ code: WhatsappErrorCode.ALREADY_CONNECTED, message: 'هذه المنصّة مرتبطة برقم واتساب بالفعل، يُرجى فصله أولًا' });
    }

    const { token, phone, pin } = await this.setUp(input);

    let connection: PlatformWhatsappDocument;
    try {
      connection = await this.model.create({
        platform,
        wabaId: input.wabaId,
        phoneNumberId: phone.id,
        displayPhone: phone.displayPhone,
        verifiedName: phone.verifiedName,
        coexistence: input.coexistence,
        token: seal(token, key),
        pin: pin ? seal(pin, key) : null,
        templates: initialTemplates(),
        connectedBy: new Types.ObjectId(userId),
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException({ code: WhatsappErrorCode.NUMBER_TAKEN, message: 'هذا الرقم مرتبط بمنصّة أخرى' });
      }
      throw error;
    }

    return this.checkWhatsappConnectionsService.check(connection);
  }

  private async setUp(input: ConnectWhatsappInput) {
    try {
      const token = await this.whatsAppCloudService.exchangeCode(input.code);
      const phones = await this.whatsAppCloudService.phoneNumbers(input.wabaId, token);
      const phone = input.phoneNumberId ? phones.find((row) => row.id === input.phoneNumberId) : phones.length === 1 ? phones[0] : undefined;
      if (!phone) {
        throw new BadRequestException({ code: WhatsappErrorCode.NUMBER_NOT_GRANTED, message: 'لم نتمكّن من الوصول إلى هذا الرقم، يُرجى إعادة الربط واختيار الرقم نفسه' });
      }
      if (await this.model.exists({ phoneNumberId: phone.id })) {
        throw new ConflictException({ code: WhatsappErrorCode.NUMBER_TAKEN, message: 'هذا الرقم مرتبط بمنصّة أخرى' });
      }
      await this.whatsAppCloudService.subscribeApp(input.wabaId, token);
      const pin = input.coexistence ? null : generateWhatsappPin();
      if (pin) await this.whatsAppCloudService.registerPhone(phone.id, token, pin);
      return { token, phone, pin };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.warn(`whatsapp connect failed · ${(error as Error).message}`);
      throw new BadRequestException({ code: WhatsappErrorCode.SIGNUP_FAILED, message: 'تعذّر إكمال الربط مع واتساب، يُرجى المحاولة مرة أخرى' });
    }
  }
}

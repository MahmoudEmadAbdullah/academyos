import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DOMAIN_VERIFICATION_TXT_PREFIX } from 'src/shared/constants';
import { DomainHelperService } from 'src/shared/helpers/services';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { PlatformDomain, PlatformDomainDocument } from '../schemas/platform-domain.schema';
import { FindPlatformDomainByIdService } from './find-platform-domain-by-id.service';

@Injectable()
export class VerifyPlatformDomainService {
  constructor(
    @InjectModel(PlatformDomain.name) private readonly model: Model<PlatformDomainDocument>,
    private readonly findPlatformDomainByIdService: FindPlatformDomainByIdService,
    private readonly domainHelper: DomainHelperService,
    private readonly rabbitMqService: RabbitMqService,
  ) {}

  async execute(id: string, platformId: string): Promise<PlatformDomainDocument> {
    const row = await this.findPlatformDomainByIdService.execute(id, platformId);
    if (row.verified) return row;

    const records = await this.domainHelper.resolveTxt(`${DOMAIN_VERIFICATION_TXT_PREFIX}.${row.domain}`);
    if (!records.includes(row.verificationCode.toLowerCase())) {
      throw new BadRequestException(
        `لم نجد سجل TXT باسم ${DOMAIN_VERIFICATION_TXT_PREFIX}.${row.domain} بالقيمة المطلوبة — قد يأخذ الـ DNS وقتًا للانتشار`,
      );
    }

    const hasPrimary = await this.model.exists({ platform: row.platform, primary: true, deleted: false });

    row.verified = true;
    row.verifiedAt = new Date();
    row.enabled = true;
    row.primary = !hasPrimary;
    await row.save();

    await this.rabbitMqService.pushToQueue(
      QUEUES.PLATFORM_DOMAIN_VERIFIED,
      { platform: String(row.platform), domain: row.domain, www: row.www, domainId: String(row._id) },
      { useDLQ: true },
    );

    return row;
  }
}

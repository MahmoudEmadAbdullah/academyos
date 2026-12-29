import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { OtpBrand } from 'src/domains/users/verification/dto/otp-brand.dto';

@Injectable()
export class BuildPlatformBrandService {
  private readonly storefrontOrigin: string;

  constructor(private readonly config: ConfigService) {
    this.storefrontOrigin = config.get<string>('storefrontOrigin') ?? '';
  }

  execute(platform: PlatformDocument): OtpBrand {
    const logo = (platform.logo as unknown as { fileUrl?: string } | null)?.fileUrl ?? null;

    return {
      platform: String(platform._id),
      displayName: platform.name,
      senderId: null,
      fromDomain: null,
      replyTo: null,

      logoUrl: logo,
      locale: 'ar',
    };
  }
}

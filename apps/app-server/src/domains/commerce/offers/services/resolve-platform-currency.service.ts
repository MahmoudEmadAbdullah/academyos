import { Injectable } from '@nestjs/common';
import { FindCurrencyByIdService } from 'src/domains/metadata/currencies/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';

@Injectable()
export class ResolvePlatformCurrencyService {
  constructor(private readonly findCurrencyByIdService: FindCurrencyByIdService) {}

  async execute(platform: PlatformDocument): Promise<string | null> {
    const currencyRef = platform.settings?.currency as unknown;
    if (!currencyRef) return null;

    const populated = (currencyRef as { currencyCode?: string }).currencyCode;
    if (populated) return populated.toUpperCase();

    const currencyId = currencyRef;
    try {
      const currency = await this.findCurrencyByIdService.execute(String(currencyId));
      return currency.currencyCode.toUpperCase();
    } catch {
      return null;
    }
  }
}

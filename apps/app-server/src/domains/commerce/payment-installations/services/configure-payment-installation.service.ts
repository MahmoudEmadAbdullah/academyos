import { BadRequestException, Injectable } from '@nestjs/common';
import { getProvider } from '../../payment-providers/payment-providers.registry';
import { secretHint } from 'src/shared/utils/secret-box.util';
import { PaymentInstallationDocument } from '../schemas/payment-installation.schema';
import { FindPaymentInstallationService } from './find-payment-installation.service';
import { InstallationConfigService } from './installation-config.service';

const MAX_VALUE_LENGTH = 2000;

@Injectable()
export class ConfigurePaymentInstallationService {
  constructor(
    private readonly findPaymentInstallationService: FindPaymentInstallationService,
    private readonly installationConfigService: InstallationConfigService,
  ) {}

  async execute(
    platformId: string,
    id: string,
    input: { label?: string | null; values: Record<string, unknown> },
  ): Promise<PaymentInstallationDocument> {
    const installation = await this.findPaymentInstallationService.execute(platformId, id);
    const provider = getProvider(installation.provider);

    const known = new Set(provider.fields.map((field) => field.key));
    const unknown = Object.keys(input.values).filter((key) => !known.has(key));
    if (unknown.length) throw new BadRequestException(`حقول غير معروفة: ${unknown.join('، ')}`);

    let secretsChanged = false;

    for (const field of provider.fields) {
      const raw = input.values[field.key];
      if (raw === undefined) continue;

      const value = typeof raw === 'string' ? raw.trim() : '';
      if (value.length > MAX_VALUE_LENGTH) throw new BadRequestException(`«${field.label}» طويل زيادة`);

      if (field.type === 'secret') {
        if (!value) continue;
        installation.secrets.set(field.key, this.installationConfigService.seal(value));
        installation.secretHints.set(field.key, secretHint(value));
        secretsChanged = true;
        continue;
      }

      if (field.type === 'select' && value && !field.options?.some((option) => option.value === value)) {
        throw new BadRequestException(`قيمة «${field.label}» ليست من الاختيارات المتاحة`);
      }

      if (value) installation.settings.set(field.key, value);
      else installation.settings.delete(field.key);
    }

    if (input.label !== undefined) installation.label = input.label?.trim() || null;

    installation.configured = provider.fields.every((field) =>
      !field.required ||
      (field.type === 'secret' ? installation.secrets.has(field.key) : Boolean(installation.settings.get(field.key))),
    );

    if (secretsChanged || provider.gateway) {
      installation.lastTestOk = null;
      installation.lastTestError = null;
      installation.lastTestedAt = null;
      if (provider.gateway) installation.enabled = false;
    }
    if (!installation.configured) installation.enabled = false;

    return installation.save();
  }
}

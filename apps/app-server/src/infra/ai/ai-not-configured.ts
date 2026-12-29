import { ServiceUnavailableException } from '@nestjs/common';

export function aiNotConfigured(provider: string, variable: string): never {
  throw new ServiceUnavailableException({
    code: 'AI_NOT_CONFIGURED',
    message: `مزوّد الذكاء الاصطناعي «${provider}» غير مفعّل على هذه البيئة (${variable})`,
  });
}

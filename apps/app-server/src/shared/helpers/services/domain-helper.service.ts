import { BadRequestException, Injectable } from '@nestjs/common';
import { promises as dns } from 'dns';
import { DOMAIN_PATTERN } from 'src/shared/constants';

@Injectable()
export class DomainHelperService {
  normalize(raw: string): string {
    const domain = (raw ?? '')
      .trim()
      .toLowerCase()
      .replace(/^[a-z]+:\/\//, '')
      .replace(/[/?#].*$/, '')
      .replace(/:\d+$/, '')
      .replace(/\.$/, '');

    if (!DOMAIN_PATTERN.test(domain)) {
      throw new BadRequestException('اسم الدومين غير صالح');
    }

    return domain;
  }

  async resolveTxt(name: string): Promise<string[]> {
    try {
      const records = await dns.resolveTxt(name);
      return records.map((chunks) => chunks.join('').trim().replace(/^["']|["']$/g, '').toLowerCase());
    } catch {
      return [];
    }
  }
}

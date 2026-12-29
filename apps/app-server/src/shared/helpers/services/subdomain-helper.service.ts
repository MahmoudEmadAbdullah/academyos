import { BadRequestException, Injectable } from '@nestjs/common';
import { BLOCKED_BRAND_NAMES, BLOCKED_SUBDOMAIN_FRAGMENTS, BLOCKED_SUBDOMAIN_TERMS_EXTRA, BLOCKED_SUBDOMAIN_WORDS, BRAND_FRAGMENTS, BRAND_FRAGMENTS_EXTRA, RESERVED_SUBDOMAINS, SAFE_SUBDOMAIN_FRAGMENTS, SUBDOMAIN_MAX_LENGTH, SUBDOMAIN_MIN_LENGTH } from 'src/shared/constants';
import { SUBDOMAIN_PATTERN } from '@academyos/constants';

const LEET_MAP: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b',
};

const dehyphen = (v: string) => v.replace(/-/g, '');
const leet = (v: string) => dehyphen(v).replace(/[0134578]/g, (c) => LEET_MAP[c] ?? c);
const variants = (v: string): string[] => [v, dehyphen(v), leet(v)];
const scrubSafe = (v: string) => SAFE_SUBDOMAIN_FRAGMENTS.reduce((acc, safe) => acc.split(safe).join(''), v);

@Injectable()
export class SubdomainHelperService {
  private readonly brandFragments = [...BRAND_FRAGMENTS, ...BRAND_FRAGMENTS_EXTRA];
  private readonly blockedWords = new Set([...BLOCKED_SUBDOMAIN_WORDS, ...BLOCKED_SUBDOMAIN_TERMS_EXTRA]);
  private readonly blockedFragments = [...BLOCKED_SUBDOMAIN_FRAGMENTS, ...BLOCKED_SUBDOMAIN_TERMS_EXTRA];

  normalize(raw: string): string {
    const value = (raw ?? '').trim().toLowerCase();

    if (value.length < SUBDOMAIN_MIN_LENGTH || value.length > SUBDOMAIN_MAX_LENGTH) {
      throw new BadRequestException(`يجب أن يكون طول الاسم بين ${SUBDOMAIN_MIN_LENGTH} و${SUBDOMAIN_MAX_LENGTH} حرفًا`);
    }

    if (!SUBDOMAIN_PATTERN.test(value)) {
      throw new BadRequestException('الاسم يقبل حروف إنجليزية صغيرة وأرقام وشرطات داخلية فقط');
    }

    if (value.startsWith('xn--') || value.includes('--')) {
      throw new BadRequestException('الاسم يحتوي على صيغة غير مسموحة');
    }

    const forms = variants(value);
    const tokens = value.split('-');

    if (forms.some((f) => RESERVED_SUBDOMAINS.has(f) || BLOCKED_BRAND_NAMES.has(f))) {
      throw new BadRequestException('هذا الاسم محجوز');
    }

    if (forms.some((f) => this.brandFragments.some((brand) => f.includes(brand)))) {
      throw new BadRequestException('هذا الاسم محجوز للمنصة');
    }

    const wordCandidates = [...forms, ...tokens.flatMap(variants)];
    if (wordCandidates.some((w) => this.blockedWords.has(w))) {
      throw new BadRequestException('هذا الاسم غير مسموح به');
    }

    const scrubbed = [dehyphen(value), leet(value)].map(scrubSafe);
    if (scrubbed.some((f) => this.blockedFragments.some((frag) => f.includes(frag)))) {
      throw new BadRequestException('هذا الاسم غير مسموح به');
    }

    return value;
  }
}

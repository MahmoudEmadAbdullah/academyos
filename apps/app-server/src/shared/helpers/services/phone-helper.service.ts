import { BadRequestException, Injectable } from '@nestjs/common';
import { CountryCode, parsePhoneNumberFromString } from 'libphonenumber-js';
import { phoneLengthByCountry } from 'src/shared/constants';
import { arabicToEnglishNumbers } from 'src/shared/utils/phone.util';

export interface NormalizedPhone {
  e164: string;
  nationalNumber: string;
  countryCode: string;
}

@Injectable()
export class PhoneHelperService {
  normalize(raw: string, countryCode: string): NormalizedPhone {
    const code = countryCode.toUpperCase() as CountryCode;
    const parsed = parsePhoneNumberFromString(arabicToEnglishNumbers(raw), code);

    if (!parsed || !parsed.isValid() || !parsed.isPossible()) {
      throw new BadRequestException('رقم الهاتف غير صالح أو ليس رقم موبايل');
    }

    const expectedLength = phoneLengthByCountry[code];
    const nationalNumber = parsed.nationalNumber.toString();

    if (expectedLength && nationalNumber.length !== expectedLength) {
      throw new BadRequestException(
        `رقم الهاتف يجب أن يكون ${expectedLength} أرقام لدولة ${code}`,
      );
    }

    return { e164: parsed.number, nationalNumber, countryCode: code };
  }

  isValid(raw: string, countryCode: string): boolean {
    try {
      this.normalize(raw, countryCode);
      return true;
    } catch {
      return false;
    }
  }
}

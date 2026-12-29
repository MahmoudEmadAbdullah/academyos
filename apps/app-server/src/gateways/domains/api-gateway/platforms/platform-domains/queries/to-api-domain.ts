import { DOMAIN_VERIFICATION_TXT_PREFIX } from 'src/shared/constants';
import { PlatformDomainDocument } from 'src/domains/platforms/platform-domains/schemas/platform-domain.schema';

export const toApiDomain = (row: PlatformDomainDocument) => ({
  ...row.toObject(),
  verificationRecordName: `${DOMAIN_VERIFICATION_TXT_PREFIX}.${row.domain}`,
});

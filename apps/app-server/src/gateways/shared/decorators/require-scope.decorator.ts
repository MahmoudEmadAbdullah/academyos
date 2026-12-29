import { SetMetadata } from '@nestjs/common';
import { AdminScope } from '@academyos/enums';

export const REQUIRED_SCOPES_KEY = 'requiredScopes';

export const RequireScope = (...scopes: AdminScope[]) =>
  SetMetadata(REQUIRED_SCOPES_KEY, scopes);

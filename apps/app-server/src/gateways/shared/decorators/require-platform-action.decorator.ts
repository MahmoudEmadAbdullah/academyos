import { SetMetadata } from '@nestjs/common';
import { PlatformAction } from '@academyos/enums';

export const REQUIRED_PLATFORM_ACTIONS_KEY = 'requiredPlatformActions';

export const RequirePlatformAction = (...actions: PlatformAction[]) =>
  SetMetadata(REQUIRED_PLATFORM_ACTIONS_KEY, actions);

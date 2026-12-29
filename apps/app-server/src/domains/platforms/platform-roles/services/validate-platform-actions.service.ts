import { BadRequestException, Injectable } from '@nestjs/common';
import { withImpliedPlatformReads } from '../utils/platform-actions.util';
import { PlatformAction } from '@academyos/enums';

@Injectable()
export class ValidatePlatformActionsService {
  private readonly valid = new Set<string>(Object.values(PlatformAction));

  execute(actions: string[]): PlatformAction[] {
    const invalid = actions.filter((action) => !this.valid.has(action));
    if (invalid.length) {
      throw new BadRequestException(`صلاحيات غير معروفة: ${invalid.join(', ')}`);
    }
    return withImpliedPlatformReads([...new Set(actions)] as PlatformAction[]);
  }
}

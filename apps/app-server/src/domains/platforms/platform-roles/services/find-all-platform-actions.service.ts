import { Injectable } from '@nestjs/common';
import { PLATFORM_ACTION_GROUPS, PlatformActionGroup } from 'src/shared/constants';
import { requestLocale } from 'src/shared/i18n/request-locale';
import { PLATFORM_ACTIONS_EN } from '../i18n/platform-actions.en';
import { PlatformAction } from '@academyos/enums';

@Injectable()
export class FindAllPlatformActionsService {
  execute(): PlatformActionGroup[] {
    if (requestLocale() !== 'en') return PLATFORM_ACTION_GROUPS;
    const en = <T extends string | undefined>(text: T): T => (text ? ((PLATFORM_ACTIONS_EN[text] ?? text) as T) : text);
    return PLATFORM_ACTION_GROUPS.map((group) => ({
      ...group,
      title: en(group.title),
      description: en(group.description),
      domains: group.domains.map((domain) => ({
        ...domain,
        title: en(domain.title),
        description: en(domain.description),
        actions: domain.actions.map((entry) => ({ ...entry, description: en(entry.description) })),
      })),
    }));
  }

  flat(): PlatformAction[] {
    return Object.values(PlatformAction);
  }
}

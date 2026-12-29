import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import { actionArea } from 'src/domains/events/events/utils/overview-activity.util';
import { REQUIRED_PLATFORM_ACTIONS_KEY } from 'src/gateways/shared/decorators/require-platform-action.decorator';
import { PlatformAction } from '@academyos/enums';

const AREA_OF: Record<string, string> = {
  platform_students: 'students',
  platform_guardians: 'students',
  platform_attendance: 'attendance',
  platform_tuition: 'money',
  platform_payments: 'money',
  platform_offers: 'money',
  platform_courses: 'content',
  platform_exams: 'content',
  platform_reviews: 'content',
  platform_blog: 'content',
  platform_media: 'content',
  platform_schedule: 'schedule',
  platform_members: 'team',
};

const ACTION_NAME = new Map<string, string>(
  Object.entries(PlatformAction).map(([name, value]) => [
    value as string,
    name,
  ]),
);

const RESOLVER_TYPE = 'graphql:resolver_type';
const RESOLVER_NAME = 'graphql:resolver_name';

@Injectable()
export class OperationAreaService implements OnApplicationBootstrap {
  private readonly actionOf = new Map<string, string>();

  constructor(
    private readonly discovery: DiscoveryService,
    private readonly scanner: MetadataScanner,
    private readonly reflector: Reflector,
  ) {}

  onApplicationBootstrap() {
    for (const wrapper of this.discovery.getProviders()) {
      const instance = wrapper.instance as Record<string, unknown> | null;
      if (!instance || typeof instance !== 'object' || !wrapper.metatype)
        continue;
      const prototype = Object.getPrototypeOf(instance) as object;
      for (const method of this.scanner.getAllMethodNames(prototype)) {
        const handler = (prototype as Record<string, unknown>)[
          method
        ] as () => unknown;
        if (this.reflector.get<string>(RESOLVER_TYPE, handler) !== 'Mutation')
          continue;
        const actions =
          this.reflector.getAllAndOverride<PlatformAction[] | undefined>(
            REQUIRED_PLATFORM_ACTIONS_KEY,
            [handler, wrapper.metatype as () => unknown],
          ) ?? [];
        if (!actions.length) continue;
        const name =
          this.reflector.get<string>(RESOLVER_NAME, handler) ?? method;
        if (!this.actionOf.has(name)) this.actionOf.set(name, actions[0]);
      }
    }
  }

  change(change: {
    field: string;
    before?: string | null;
    after?: string | null;
  }) {
    const name = (value: string | null | undefined) =>
      change.field === 'permission' && value
        ? (ACTION_NAME.get(value) ?? value)
        : (value ?? null);
    return {
      field: change.field,
      before: name(change.before),
      after: name(change.after),
    };
  }

  area(operation: string, recorded?: string[] | null): string {
    const action = recorded?.[0] ?? this.actionOf.get(operation) ?? '';
    return AREA_OF[actionArea(action)] ?? 'settings';
  }
}

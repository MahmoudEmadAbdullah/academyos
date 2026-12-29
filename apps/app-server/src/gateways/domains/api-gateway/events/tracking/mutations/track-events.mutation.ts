import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { verifyAccessToken } from 'src/shared/utils/access-token.util';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services';
import { TrackStorefrontEventsService } from 'src/domains/events/events/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { GatewayContext } from 'src/gateways/shared/context/gateway-context';
import { GqlCtx } from 'src/gateways/shared/decorators';
import { ApiTrackEventsInput } from '../inputs/track-events.input';
import { ApiTrackEventsResponse } from '../models/track-events.model';
import { SessionSubject } from '@academyos/enums';

const OK: ApiTrackEventsResponse = { success: true, message: 'ok' };

@Resolver()
export class TrackEventsMutation {
  constructor(
    private readonly trackStorefrontEventsService: TrackStorefrontEventsService,
    private readonly resolvePlatformByHostService: ResolvePlatformByHostService,
    private readonly findPlatformAccountService: FindPlatformAccountService,
  ) {}

  @Mutation(() => ApiTrackEventsResponse, { name: 'trackEvents', description: 'حركة الزائر والطالب في الستورفرونت' })
  async trackEvents(
    @Args('input', { type: () => ApiTrackEventsInput }) input: ApiTrackEventsInput,
    @GqlCtx() ctx: GatewayContext,
  ): Promise<ApiTrackEventsResponse> {
    try {
      const platform = await this.resolvePlatformByHostService.execute(input.host);
      const platformId = String(platform._id);

      await this.trackStorefrontEventsService.execute({
        platform: platformId,
        visitor: input.visitor,
        session: input.session,
        platformAccount: await this.studentOf(ctx, platformId),
        events: input.events,
        referrer: input.referrer,
        ownHost: input.host,
        utm: input.utm,
        ip: ctx.fingerprint.ip,
        userAgent: ctx.fingerprint.userAgent,
        ...geoOf(ctx),
      });
    } catch {
    }

    return OK;
  }

  private async studentOf(ctx: GatewayContext, platformId: string): Promise<string | null> {
    const header = ctx.req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : null;
    if (!token) return null;

    const result = verifyAccessToken(token);
    if (result.status !== 'ok') return null;

    const { payload } = result;
    if (payload.type !== SessionSubject.ACCOUNT || !payload.pa) return null;

    const platformAccount = await this.findPlatformAccountService.byId(platformId, payload.pa);
    return platformAccount ? String(platformAccount._id) : null;
  }
}

const header = (ctx: GatewayContext, name: string): string | null => {
  const raw = ctx.req.headers[name];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value?.trim() || null;
};

const geoOf = (ctx: GatewayContext): { country: string | null; city: string | null } => {
  const city = header(ctx, 'x-vercel-ip-city') ?? header(ctx, 'cf-ipcity');
  let decoded = city;
  try {
    decoded = city ? decodeURIComponent(city) : null;
  } catch {
    decoded = city;
  }
  return { country: header(ctx, 'cf-ipcountry') ?? header(ctx, 'x-vercel-ip-country'), city: decoded };
};

import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import { GraphQLResolveInfo } from 'graphql';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { UNRECORDED_OPERATIONS } from 'src/shared/constants';
import { currentAuditNote } from 'src/shared/utils/audit-note.util';
import { EmitEventService } from 'src/domains/events/events/services';
import { GatewayContext } from '../context/gateway-context';
import { REQUIRED_PLATFORM_ACTIONS_KEY } from '../decorators/require-platform-action.decorator';
import { EventActorType, EventRecordType, PlatformAction } from '@academyos/enums';

@Injectable()
export class RecordOperationInterceptor implements NestInterceptor {
  constructor(
    private readonly emitEventService: EmitEventService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType<GqlContextType>() !== 'graphql') return next.handle();

    const gql = GqlExecutionContext.create(context);
    const info = gql.getInfo<GraphQLResolveInfo | undefined>();

    if (info?.parentType?.name !== 'Mutation' || UNRECORDED_OPERATIONS.has(info.fieldName)) {
      return next.handle();
    }

    const startedAt = Date.now();
    const actions =
      this.reflector.getAllAndOverride<PlatformAction[] | undefined>(REQUIRED_PLATFORM_ACTIONS_KEY, [context.getHandler(), context.getClass()]) ?? [];
    const record = (ok: boolean, code: string | null) =>
      this.record(gql.getContext<GatewayContext>(), info.fieldName, ok, code, Date.now() - startedAt, actions);

    return next.handle().pipe(
      tap({
        next: (result: unknown) => record((result as { success?: boolean } | null)?.success !== false, null),
        error: (error: unknown) => record(false, errorCode(error)),
      }),
    );
  }

  private record(ctx: GatewayContext, operation: string, ok: boolean, code: string | null, ms: number, actions: PlatformAction[]): void {
    const audit = ok ? currentAuditNote() : null;
    void this.emitEventService.execute({
      recordType: EventRecordType.OPERATION,
      type: operation,
      platform: ctx.student?.platform ?? ctx.platform?._id ?? null,
      actor: actorOf(ctx),
      payload: {
        ok,
        code,
        ms,
        client: ctx.client,
        ...(actions.length ? { actions } : {}),
        ...(audit ? { audit } : {}),
        ...(ctx.user?.impersonator ? { impersonator: ctx.user.impersonator } : {}),
      },
    });
  }
}

const actorOf = (ctx: GatewayContext) => {
  if (ctx.student) return { kind: EventActorType.STUDENT, id: ctx.student.platformAccount };
  if (ctx.admin && ctx.user) return { kind: EventActorType.ADMIN, id: ctx.user._id };
  if (ctx.user) return { kind: EventActorType.STAFF, id: ctx.user._id };
  return { kind: EventActorType.VISITOR, id: null };
};

const errorCode = (error: unknown): string | null => {
  const response = (error as { response?: { code?: unknown } })?.response;
  if (typeof response?.code === 'string') return response.code;
  const name = (error as { name?: unknown })?.name;
  return typeof name === 'string' ? name : null;
};

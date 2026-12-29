import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { GatewayContext } from '../context/gateway-context';

export const CurrentPlatform = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    GqlExecutionContext.create(context).getContext<GatewayContext>().platform,
);

export const CurrentPlatformAccess = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    GqlExecutionContext.create(context).getContext<GatewayContext>().platformAccess,
);

export const CurrentPlatformThemeId = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    GqlExecutionContext.create(context).getContext<GatewayContext>().platformThemeId ?? null,
);

export const CurrentGuardian = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => GqlExecutionContext.create(context).getContext<GatewayContext>().guardian,
);

export const CurrentStudent = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    GqlExecutionContext.create(context).getContext<GatewayContext>().student,
);

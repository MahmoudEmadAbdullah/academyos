import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { GatewayContext } from '../context/gateway-context';

export const GqlCtx = createParamDecorator(
  (_data: unknown, context: ExecutionContext): GatewayContext =>
    GqlExecutionContext.create(context).getContext<GatewayContext>(),
);

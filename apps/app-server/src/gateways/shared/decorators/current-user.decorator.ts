import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AuthUser, GatewayContext } from '../context/gateway-context';

export const CurrentUser = createParamDecorator(
  (field: keyof AuthUser | undefined, context: ExecutionContext) => {
    const user = GqlExecutionContext.create(context).getContext<GatewayContext>().user;
    return field ? user?.[field] : user;
  },
);

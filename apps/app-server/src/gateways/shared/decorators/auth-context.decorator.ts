import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AuthContext } from 'src/domains/users/auth/dto/auth-context.dto';
import { GatewayContext } from '../context/gateway-context';

export const AuthCtx = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthContext => {
    const ctx = GqlExecutionContext.create(context).getContext<GatewayContext>();
    return { client: ctx.client, fingerprint: ctx.fingerprint };
  },
);

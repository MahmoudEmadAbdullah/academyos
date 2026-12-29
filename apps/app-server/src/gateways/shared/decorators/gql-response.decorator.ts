import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Response } from 'express';
import { GatewayContext } from '../context/gateway-context';

export const GqlRes = createParamDecorator(
  (_data: unknown, context: ExecutionContext): Response =>
    GqlExecutionContext.create(context).getContext<GatewayContext>().res,
);

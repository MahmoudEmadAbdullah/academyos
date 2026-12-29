import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { StaffScope } from 'src/shared/utils/staff-scope.util';
import { GatewayContext } from '../context/gateway-context';

export const COURSE_SCOPED_KEY = 'courseScoped';

export const CourseScoped = (reason?: string) => SetMetadata(COURSE_SCOPED_KEY, reason ?? true);

export const CurrentStaffScope = createParamDecorator(
  (_data: unknown, context: ExecutionContext): StaffScope =>
    GqlExecutionContext.create(context).getContext<GatewayContext>().platformAccess?.scope ?? null,
);

import { Query, Resolver } from '@nestjs/graphql';
import { AdminHealthResponse } from '../models/health-response.model';

@Resolver()
export class HealthQuery {
  @Query(() => AdminHealthResponse, { name: 'health' })
  health(): AdminHealthResponse {
    return { success: true, message: 'الخدمة تعمل', status: 'ok', timestamp: new Date().toISOString() };
  }
}

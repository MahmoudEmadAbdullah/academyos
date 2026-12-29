import { Query, Resolver } from '@nestjs/graphql';
import { ApiHealthResponse } from '../models/health-response.model';

@Resolver()
export class HealthQuery {
  @Query(() => ApiHealthResponse, { name: 'health' })
  health(): ApiHealthResponse {
    return { success: true, message: 'الخدمة تعمل', status: 'ok', timestamp: new Date().toISOString() };
  }
}

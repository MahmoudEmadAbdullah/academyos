import { Args, Query, Resolver } from '@nestjs/graphql';
import { CheckSubdomainAvailabilityService } from 'src/domains/platforms/platforms/services';
import { ApiSubdomainCheckResponse } from '../models/platform.model';

@Resolver()
export class CheckSubdomainQuery {
  constructor(private readonly checkSubdomainAvailabilityService: CheckSubdomainAvailabilityService) {}

  @Query(() => ApiSubdomainCheckResponse, { name: 'checkSubdomain' })
  async checkSubdomain(@Args('subdomain') subdomain: string): Promise<ApiSubdomainCheckResponse> {
    try {
      const normalized = await this.checkSubdomainAvailabilityService.execute(subdomain);
      return { success: true, message: 'الاسم متاح', subdomain: normalized, available: true };
    } catch (error) {
      return { success: true, message: (error as Error).message ?? 'الاسم غير متاح', subdomain: subdomain.trim().toLowerCase(), available: false };
    }
  }
}

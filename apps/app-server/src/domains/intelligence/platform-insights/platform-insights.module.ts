import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { PlatformHealthModule } from '../platform-health/platform-health.module';
import { PlatformInsight, PlatformInsightSchema } from './schemas/platform-insight.schema';
import {
  FindPlatformInsightsService,
  GeneratePlatformInsightService,
  RunWeeklyInsightsService,
  ScorePlatformService,
} from './services';

const services = [
  ScorePlatformService,
  GeneratePlatformInsightService,
  FindPlatformInsightsService,
  RunWeeklyInsightsService,
];

@Module({
  imports: [
    MongooseModule.forFeature([{ name: PlatformInsight.name, schema: PlatformInsightSchema }]),
    PlatformHealthModule,
    PlatformsModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class PlatformInsightsModule {}

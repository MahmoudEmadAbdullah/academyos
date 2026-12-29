import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { PlatformHealth, PlatformHealthSchema } from './schemas/platform-health.schema';
import { PlatformMetrics, PlatformMetricsSchema } from './schemas/platform-metrics.schema';
import {
  PlatformStageTransition,
  PlatformStageTransitionSchema,
} from './schemas/platform-stage-transition.schema';
import {
  ClassifyPlatformService,
  ComputePlatformMetricsService,
  FindAllPlatformHealthService,
  GetPlatformHealthService,
  RunPlatformClassificationService,
} from './services';

const services = [
  ClassifyPlatformService,
  ComputePlatformMetricsService,
  RunPlatformClassificationService,
  GetPlatformHealthService,
  FindAllPlatformHealthService,
];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PlatformMetrics.name, schema: PlatformMetricsSchema },
      { name: PlatformHealth.name, schema: PlatformHealthSchema },
      { name: PlatformStageTransition.name, schema: PlatformStageTransitionSchema },
    ]),
    PlatformsModule,
    CoursesModule,
    PlatformAccountsModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class PlatformHealthModule {}

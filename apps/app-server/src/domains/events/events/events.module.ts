import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CourseEvents, ExamEvents, LearningEvents, OrderEvents, PlatformEvents } from './emitters';
import { Event, EventSchema } from './schemas/event.schema';
import { PlatformDailyStats, PlatformDailyStatsSchema } from './schemas/platform-daily-stats.schema';
import {
  EmitEventService,
  FindCourseViewersService,
  FindOverviewActivityService,
  FindPlatformEventsService,
  GetPlatformAnalyticsPeriodService,
  RecordEventService,
  TrackStorefrontEventsService,
} from './services';

const services = [
  EmitEventService,
  RecordEventService,
  GetPlatformAnalyticsPeriodService,
  TrackStorefrontEventsService,
  FindPlatformEventsService,
  FindCourseViewersService,
  FindOverviewActivityService,
];
const emitters = [OrderEvents, CourseEvents, LearningEvents, PlatformEvents, ExamEvents];

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Event.name, schema: EventSchema },
      { name: PlatformDailyStats.name, schema: PlatformDailyStatsSchema },
    ]),
  ],
  providers: [...services, ...emitters],
  exports: [MongooseModule, ...services, ...emitters],
})
export class EventsModule {}

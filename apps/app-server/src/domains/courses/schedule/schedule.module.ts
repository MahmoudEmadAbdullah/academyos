import { Module } from '@nestjs/common';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { StudentNoticesModule } from 'src/domains/notifications/notices/student-notices.module';
import { AppsMeetingsModule } from 'src/domains/apps/meetings/meetings.module';
import { AccessModule } from '../access/access.module';
import { CoursesModule } from '../courses/courses.module';
import { ClassSession, ClassSessionSchema } from './schemas/class-session.schema';
import { ScheduleTemplate, ScheduleTemplateSchema } from './schemas/schedule-template.schema';
import { Room, RoomSchema } from './schemas/room.schema';
import { ScheduleBoard, ScheduleBoardSchema } from './schemas/schedule-board.schema';
import { InstructorsModule } from '../instructors/instructors.module';
import {
  DeleteClassSessionService,
  FindClassSessionsService,
  RunSessionRemindersService,
  SaveClassSessionService,
  ManageRoomsService,
  ManageScheduleTemplatesService,
  ChangeClassSessionStatusService,
  FindStoreTimetableService,
  ManageScheduleBoardsService,
} from './services';

const services = [
  SaveClassSessionService,
  DeleteClassSessionService,
  FindClassSessionsService,
  RunSessionRemindersService,
  ManageRoomsService,
  ManageScheduleTemplatesService,
  ChangeClassSessionStatusService,
  FindStoreTimetableService,
  ManageScheduleBoardsService,
];

@Module({
  imports: [
    NotifyModule,
    MongooseModule.forFeature([
      { name: ClassSession.name, schema: ClassSessionSchema },
      { name: ScheduleTemplate.name, schema: ScheduleTemplateSchema },
      { name: Room.name, schema: RoomSchema },
      { name: ScheduleBoard.name, schema: ScheduleBoardSchema },
    ]),
    InstructorsModule,
    CoursesModule,
    AccessModule,
    PlatformAccountsModule,
    StudentNoticesModule,
    AppsMeetingsModule,
  ],
  providers: services,
  exports: [MongooseModule, ...services],
})
export class ClassScheduleModule {}

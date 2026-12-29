import { Module } from '@nestjs/common';
import { CrmModule } from '../crm/crm.module';
import {
  CrmActivitiesService,
  CrmAssignmentService,
  CrmDealsService,
  CrmMyDayService,
  CrmReportService,
  CrmTasksService,
  CrmTeamService,
  FindCrmContactService,
  FindCrmContactsService,
  ManageCrmContactService,
  PresentCrmContactsService,
} from './services';

const services = [
  CrmActivitiesService,
  CrmAssignmentService,
  CrmDealsService,
  CrmMyDayService,
  CrmReportService,
  CrmTasksService,
  CrmTeamService,
  FindCrmContactService,
  FindCrmContactsService,
  ManageCrmContactService,
  PresentCrmContactsService,
];

@Module({
  imports: [CrmModule],
  providers: services,
  exports: services,
})
export class AdminCrmModule {}

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CrmActivity, CrmActivitySchema } from './schemas/crm-activity.schema';
import { CrmContact, CrmContactSchema } from './schemas/crm-contact.schema';
import { CrmDeal, CrmDealSchema } from './schemas/crm-deal.schema';
import { CrmInbound, CrmInboundSchema } from './schemas/crm-inbound.schema';
import { CrmRep, CrmRepSchema } from './schemas/crm-rep.schema';
import { CrmTask, CrmTaskSchema } from './schemas/crm-task.schema';
import { AssignContactService, CaptureContactService, CrmSweepService, RouteContactService, SyncContactTasksService } from './services';

const services = [AssignContactService, CaptureContactService, CrmSweepService, RouteContactService, SyncContactTasksService];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CrmContact.name, schema: CrmContactSchema },
      { name: CrmActivity.name, schema: CrmActivitySchema },
      { name: CrmTask.name, schema: CrmTaskSchema },
      { name: CrmDeal.name, schema: CrmDealSchema },
      { name: CrmRep.name, schema: CrmRepSchema },
      { name: CrmInbound.name, schema: CrmInboundSchema },
    ]),
  ],
  providers: services,
  exports: [...services, MongooseModule],
})
export class CrmModule {}

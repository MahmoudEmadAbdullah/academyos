import { InstructorsModule } from 'src/domains/courses/instructors/instructors.module';
import { BlogModule } from 'src/domains/blog/blog/blog.module';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { OffersModule } from 'src/domains/commerce/offers/offers.module';
import { OrdersModule } from 'src/domains/commerce/orders/orders.module';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { CertificatesModule } from 'src/domains/courses/certificates/certificates.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { MediaModule } from 'src/domains/media/media/media.module';
import { MenusModule } from 'src/domains/navigation/menus/menus.module';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { PlatformThemesModule } from 'src/domains/themes/platform-themes/platform-themes.module';
import { UsersModule } from 'src/domains/users/users/users.module';
import { PlatformHealthModule } from 'src/domains/intelligence/platform-health/platform-health.module';
import { PlatformInsightsModule } from 'src/domains/intelligence/platform-insights/platform-insights.module';
import {
  AssistantConversation,
  AssistantConversationSchema,
} from './schemas/assistant-conversation.schema';
import {
  AssistantMessage,
  AssistantMessageSchema,
} from './schemas/assistant-message.schema';
import { AssistantBan, AssistantBanSchema } from './schemas/assistant-ban.schema';
import {
  AtlasRunService,
  BuildToolServicesService,
  CheckAssistantBanService,
  CheckScopeService,
  ConversationPersistenceService,
  DeleteConversationService,
  FindConversationMessagesService,
  FindConversationsService,
  LoadPlatformContextService,
  MetaToolExecutorService,
  RunAssistantService,
  RunStoreService,
  SessionManagerService,
  StreamLoopService,
  ToolIndexService,
} from './services';
import { NotifyModule } from 'src/domains/notifications/notify/notify.module';
import { CouponsModule } from 'src/domains/commerce/coupons/coupons.module';
import { RetentionDomainModule } from 'src/domains/retention/retention.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';

const services = [
  AtlasRunService,
  BuildToolServicesService,
  CheckAssistantBanService,
  CheckScopeService,
  ConversationPersistenceService,
  DeleteConversationService,
  FindConversationMessagesService,
  FindConversationsService,
  LoadPlatformContextService,
  MetaToolExecutorService,
  RunAssistantService,
  RunStoreService,
  SessionManagerService,
  StreamLoopService,
  ToolIndexService,
];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AssistantConversation.name, schema: AssistantConversationSchema },
      { name: AssistantMessage.name, schema: AssistantMessageSchema },
      { name: AssistantBan.name, schema: AssistantBanSchema },
    ]),
    PlatformsModule,
    BlogModule,
    UsersModule,
    CoursesModule,
    InstructorsModule,
    AccessModule,
    CertificatesModule,
    PlatformAccountsModule,
    OrdersModule,
    OffersModule,
    MediaModule,
    MenusModule,
    PlatformThemesModule,
    PlatformHealthModule,
    PlatformInsightsModule,
    CouponsModule,
    RetentionDomainModule,
    ExamsDomainModule,
    NotifyModule,
  ],
  providers: services,
  exports: [MongooseModule, ...services],
})
export class AssistantModule {}

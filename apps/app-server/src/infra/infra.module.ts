import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';
import { RabbitMqModule } from './rabbit-mq/rabbit-mq.module';
import { AwsModule } from './aws/aws.module';
import { AiModule } from './ai/ai.module';
import { WhatsAppModule } from './whatsapp/whatsapp.module';
import { AgendaModule } from './agenda/agenda.module';
import { RealtimeModule } from './realtime/realtime.module';

@Module({
  imports: [
    DatabaseModule,
    RedisModule,
    RealtimeModule,
    RabbitMqModule,
    AwsModule,
    AiModule,
    WhatsAppModule,
    AgendaModule,
  ],
})

export class InfraModule { }

import { Logger, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';

const logger = new Logger('DatabaseModule');

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const uri = configService.get<string>('MONGODB_URI');
        if (!uri) {
          logger.error('❌ MONGODB_URI is not defined in env');
          process.exit(1);
        }

        logger.log('✅ Connecting to MongoDB...');
        return { uri, family: 4, serverSelectionTimeoutMS: 5000 };
      },
    }),
  ],
})

export class DatabaseModule { }

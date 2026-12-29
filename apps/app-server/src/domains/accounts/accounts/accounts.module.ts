import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Account, AccountSchema } from './schemas/account.schema';
import { FindOrCreateAccountService, FindAccountByIdService } from './services';

const services = [FindOrCreateAccountService, FindAccountByIdService];

@Module({
  imports: [MongooseModule.forFeature([{ name: Account.name, schema: AccountSchema }])],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class AccountsModule {}

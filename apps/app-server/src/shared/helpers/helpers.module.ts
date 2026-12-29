import { Global, Module } from '@nestjs/common';
import {
  PhoneHelperService,
  PaginationHelperService,
  SubdomainHelperService,
  DomainHelperService,
} from './services';

const services = [
  PhoneHelperService,
  PaginationHelperService,
  SubdomainHelperService,
  DomainHelperService,
];

@Global()
@Module({
  providers: [...services],
  exports: [...services],
})
export class HelpersModule {}

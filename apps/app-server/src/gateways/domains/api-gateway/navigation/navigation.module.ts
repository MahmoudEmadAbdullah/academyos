import { Module } from '@nestjs/common';
import { ApiMenusModule } from './menus/menus.module';

@Module({ imports: [ApiMenusModule] })
export class ApiNavigationDomainModule {}

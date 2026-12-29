import { Module } from '@nestjs/common';
import { AdminThemesGatewayModule } from './themes/themes.module';

@Module({ imports: [AdminThemesGatewayModule] })
export class AdminThemesDomainModule {}

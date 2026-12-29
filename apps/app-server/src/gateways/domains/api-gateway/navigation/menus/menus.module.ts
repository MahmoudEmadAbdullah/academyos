import { Module } from '@nestjs/common';
import { MenusModule } from 'src/domains/navigation/menus/menus.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { PlatformMenusQuery } from './queries/platform-menus.query';
import { MenuMutations } from './mutations/menu.mutations';

@Module({
  imports: [MenusModule, GatewaySharedModule],
  providers: [PlatformMenusQuery, MenuMutations],
})
export class ApiMenusModule {}

import { Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { MenuItemType } from '@academyos/enums';

registerEnumType(MenuItemType, { name: 'ApiMenuItemType' });

@ObjectType('ApiMenuChild')
export class ApiMenuChild {
  @Field(() => String) id: string;
  @Field(() => String) title: string;
  @Field(() => MenuItemType) type: MenuItemType;
  @Field(() => String, { nullable: true }) value: string | null;
  @Field(() => Boolean) newTab: boolean;
}

@ObjectType('ApiMenuItem')
export class ApiMenuItem extends ApiMenuChild {
  @Field(() => [ApiMenuChild]) children: ApiMenuChild[];
}

@ObjectType('ApiMenu')
export class ApiMenu {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) title: string;
  @Field(() => String, { description: 'القالب بيشاور على القائمة بيه — `main-menu`' }) handle: string;
  @Field(() => [ApiMenuItem]) items: ApiMenuItem[];
  @Field(() => Date, { nullable: true }) updatedAt?: Date;
}

@ObjectType('ApiMenusResponse')
export class ApiMenusResponse extends BaseResponse {
  @Field(() => [ApiMenu]) menus: ApiMenu[];
}

@ObjectType('ApiMenuResponse')
export class ApiMenuResponse extends BaseResponse {
  @Field(() => ApiMenu) menu: ApiMenu;
}

import { Field, ID, ObjectType } from '@nestjs/graphql';
import { JsonScalar } from 'src/gateways/shared/scalars/json.scalar';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ThemePageState } from '@academyos/enums';

@ObjectType('ApiThemePageBlock')
export class ApiThemePageBlock {
  @Field(() => ID) id: string;
  @Field(() => String) type: string;
  @Field(() => JsonScalar) settings: unknown;
}

@ObjectType('ApiThemePageSection')
export class ApiThemePageSection {
  @Field(() => ID) id: string;
  @Field(() => String) widget: string;
  @Field(() => Boolean) visible: boolean;
  @Field(() => JsonScalar) settings: unknown;
  @Field(() => [ApiThemePageBlock]) blocks: ApiThemePageBlock[];
}

@ObjectType('ApiThemePage')
export class ApiThemePage {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) key: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
  @Field(() => ThemePageState) state: ThemePageState;
  @Field(() => [ApiThemePageSection]) sections: ApiThemePageSection[];
  @Field(() => Boolean) isSystem: boolean;
  @Field(() => String, { description: '`page` أو `group` (هيدر/فوتر مشترك)' }) kind: string;
  @Field(() => Boolean, { description: 'ينفع يتضاف لها أقسام' }) allowAdd: boolean;
  @Field(() => Boolean) allowRemove: boolean;
  @Field(() => Boolean) allowReorder: boolean;
}

@ObjectType('ApiThemePagesResponse')
export class ApiThemePagesResponse extends BaseResponse {
  @Field(() => [ApiThemePage]) data: ApiThemePage[];
}

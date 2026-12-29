import { Module } from '@nestjs/common';
import { ThemeEditorModule } from 'src/domains/themes/theme-editor/theme-editor.module';
import { RenderModule } from 'src/domains/themes/render/render.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { EditorStateQuery } from './queries/editor-state.query';
import { PreviewLinkQuery } from './queries/preview-link.query';
import {
  AddSectionMutation,
  UpdateSectionMutation,
  ToggleSectionMutation,
  ReorderSectionsMutation,
  RemoveSectionMutation,
} from './mutations/section.mutations';
import {
  AddBlockMutation,
  UpdateBlockMutation,
  RemoveBlockMutation,
  ReorderBlocksMutation,
} from './mutations/block.mutations';
import {
  UpdatePageMetaMutation,
  UpdateThemeSettingsMutation,
  ResetThemeMutation,
  PublishThemeMutation,
  DiscardThemeMutation,
} from './mutations/theme.mutations';

const queries = [EditorStateQuery, PreviewLinkQuery];
const mutations = [
  AddSectionMutation,
  UpdateSectionMutation,
  ToggleSectionMutation,
  ReorderSectionsMutation,
  RemoveSectionMutation,
  AddBlockMutation,
  UpdateBlockMutation,
  RemoveBlockMutation,
  ReorderBlocksMutation,
  UpdatePageMetaMutation,
  UpdateThemeSettingsMutation,
  ResetThemeMutation,
  PublishThemeMutation,
  DiscardThemeMutation,
];

@Module({
  imports: [ThemeEditorModule, RenderModule, GatewaySharedModule],
  providers: [...queries, ...mutations],
})
export class ApiThemeEditorModule {}

import type { ComponentType } from 'react';
import type {
  Block,
  PageData,
  PlatformSummary,
  Section,
  StudentSummary,
} from './platform';

export interface WidgetProps<S = Record<string, unknown>> {
  section: Section;
  settings: S;
  blocks: Block[];
  platform: PlatformSummary;
  student?: StudentSummary | null;
  context?: PageContext;
}

export interface PageContext {
  blogFeed?: import('@/views/blog/model').BlogFeedModel;
  article?: import('@/views/blog/model').ArticleModel;
}

export type Widget<S = Record<string, unknown>> = ComponentType<WidgetProps<S>>;

export interface LayoutProps {
  platform: PlatformSummary;
  page?: PageData;
  student?: StudentSummary | null;
  before?: React.ReactNode;
  after?: React.ReactNode;
  children: React.ReactNode;
}

export interface ThemeLayout {
  id: string;
  Layout: ComponentType<LayoutProps>;
  widgets: Record<string, Widget<never>>;
  views: import('@/views').ThemeViews;
  defaultTokens?: import('./platform').DesignTokens;
}

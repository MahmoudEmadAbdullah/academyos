export const EDITOR_SOURCE = 'academyos-editor' as const;
export const PREVIEW_SOURCE = 'academyos-preview' as const;

export const SECTION_ATTR = 'data-academyos-section';

export const ALIVE_EVERY_MS = 5_000;

// Rendered on public pages too, unlike SECTION_ATTR.
export const BLOCK_ATTR = 'data-academyos-block';

export const REORDER_EVENT = 'academyos:reorder';

export interface ReorderDetail {
  sectionIds: string[];
  activeId?: string;
}

export type EditorMessage =
  | { source: typeof EDITOR_SOURCE; type: 'refresh' }
  | {
      source: typeof EDITOR_SOURCE;
      type: 'highlight';
      sectionId: string | null;
      blockId?: string | null;
      label?: string;
    }
  | { source: typeof EDITOR_SOURCE; type: 'hover'; sectionId: string | null }
  | {
      source: typeof EDITOR_SOURCE;
      type: 'reorder';
      sectionIds: string[];
      activeId?: string;
    }
  | {
      source: typeof EDITOR_SOURCE;
      type: 'tokens';
      tokens: Record<string, unknown>;
    }
  | {
      source: typeof EDITOR_SOURCE;
      type: 'reorderBlocks';
      sectionId: string;
      blockIds: string[];
      activeId?: string;
    }
  | {
      source: typeof EDITOR_SOURCE;
      type: 'visibility';
      sectionId: string;
      visible: boolean;
    }
  | {
      source: typeof EDITOR_SOURCE;
      type: 'focus';
      sectionId: string;
      blockId?: string | null;
    };

export type PreviewMessage =
  | { source: typeof PREVIEW_SOURCE; type: 'ready'; sections: PreviewSection[] }
  | { source: typeof PREVIEW_SOURCE; type: 'alive' }
  | { source: typeof PREVIEW_SOURCE; type: 'select'; sectionId: string; blockId?: string }
  | { source: typeof PREVIEW_SOURCE; type: 'hover'; sectionId: string | null }
  | { source: typeof PREVIEW_SOURCE; type: 'navigate'; href: string }
  | { source: typeof PREVIEW_SOURCE; type: 'insert'; sectionId: string; after: boolean };

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type PreviewPayload = DistributiveOmit<PreviewMessage, 'source'>;

export interface PreviewSection {
  id: string;
  widget: string;
  visible: boolean;
}

export const isEditorMessage = (data: unknown): data is EditorMessage =>
  typeof data === 'object' &&
  data !== null &&
  (data as { source?: unknown }).source === EDITOR_SOURCE;

export const isPreviewMessage = (data: unknown): data is PreviewMessage =>
  typeof data === 'object' &&
  data !== null &&
  (data as { source?: unknown }).source === PREVIEW_SOURCE;

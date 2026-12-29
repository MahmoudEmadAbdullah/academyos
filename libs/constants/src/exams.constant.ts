import { RubricState } from '@academyos/enums';

export const RUBRIC_STATE_WEIGHT: Record<RubricState, number> = {
  [RubricState.MET]: 1,
  [RubricState.PARTIAL]: 0.5,
  [RubricState.MISSED]: 0,
};

export const PRACTICE_PAGE_PATH = '/account/practice';

export const PAPER_SCAN_IMAGE_MAX_BYTES = 15 * 1024 * 1024;

export const PAPER_SCAN_PDF_MAX_BYTES = 150 * 1024 * 1024;

export const PAPER_SCAN_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;

import type { PaperLayout } from './paper-layout.util';

export const layoutOfSheet = (
  form: {
    paperLayout?: PaperLayout | null;
    paperGenericLayout?: PaperLayout | null;
  },
  generic: boolean,
): PaperLayout | null =>
  generic ? (form.paperGenericLayout ?? null) : (form.paperLayout ?? null);

import type { ReactNode } from "react";

export const rich = {
  num: (chunks: ReactNode) => <span className="num">{chunks}</span>,
  b: (chunks: ReactNode) => <b>{chunks}</b>,
  mark: (chunks: ReactNode) => <mark>{chunks}</mark>,
};

import type { Metadata } from "next";

import { BuilderShell } from "./_components/builder-shell";

export const metadata: Metadata = {
  title: "محرّر القالب",
};

export default function BuilderPage() {
  return <BuilderShell />;
}

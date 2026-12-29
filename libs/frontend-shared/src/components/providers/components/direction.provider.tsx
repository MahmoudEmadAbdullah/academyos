"use client";

import { DirectionProvider as BaseDirectionProvider } from "@base-ui/react/direction-provider";

export function DirectionProvider({
  children,
  direction,
}: {
  children: React.ReactNode;
  direction: "rtl" | "ltr";
}) {
  return (
    <BaseDirectionProvider direction={direction}>
      {children}
    </BaseDirectionProvider>
  );
}

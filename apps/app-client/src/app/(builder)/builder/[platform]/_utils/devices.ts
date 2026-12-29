export type Device = "desktop" | "tablet" | "mobile";

export const DEVICES = [
  { id: "desktop", labelKey: "desktop", width: null },
  { id: "tablet", labelKey: "tablet", width: 834 },
  { id: "mobile", labelKey: "mobile", width: 390 },
] as const satisfies readonly { id: Device; labelKey: string; width: number | null }[];

export const deviceWidth = (device: Device): number | null =>
  DEVICES.find((option) => option.id === device)?.width ?? null;

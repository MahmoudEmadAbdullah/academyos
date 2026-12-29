export function identityColor(): string {
  if (typeof window === "undefined") return "#2346d8";
  const style = getComputedStyle(document.documentElement);
  return (style.getPropertyValue("--color-primary") || style.getPropertyValue("--primary")).trim() || "#2346d8";
}

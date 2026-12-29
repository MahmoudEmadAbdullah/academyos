import { cn } from "cn";

export function LtrText({
  children,
  className,
  numeric = false,
}: {
  children: React.ReactNode;
  className?: string;
  numeric?: boolean;
}) {
  return (
    <bdi
      dir="ltr"
      className={cn("inline-block text-start", numeric && "tabular-nums", className)}
    >
      {children}
    </bdi>
  );
}

export function PhoneText({
  phone,
  className,
}: {
  phone?: string | null;
  className?: string;
}) {
  if (!phone) return null;
  return (
    <LtrText numeric className={className}>
      {phone}
    </LtrText>
  );
}

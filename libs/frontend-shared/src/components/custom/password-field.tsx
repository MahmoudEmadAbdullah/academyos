"use client";

import { useState } from "react";
import { IconEye as Eye, IconEyeOff as EyeOff } from "@easy-edu/icons";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Input } from "../ui/input";

type Props = React.ComponentProps<typeof Input> & { invalid?: boolean };

export function PasswordField({ className, invalid, ...props }: Props) {
  const t = useTranslations("auth");
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        aria-invalid={invalid}
        className={cn("h-11 pe-11", className)}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? t("hidePassword") : t("showPassword")}
        className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

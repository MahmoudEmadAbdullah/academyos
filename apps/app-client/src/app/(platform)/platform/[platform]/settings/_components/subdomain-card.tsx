"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFormState, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  IconAlertCircle as AlertCircle,
  IconAlertTriangle as AlertTriangle,
  IconBolt as Bolt,
  IconCheck as Check,
  IconClock as Clock,
  IconX as X,
} from "@easy-edu/icons";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { FieldDescription, FieldError } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useSubdomainCheck } from "@/hooks/platforms/use-subdomain-check";
import { ApiError } from "@/lib/apis/graphql-client";
import { SETTINGS_ROOT } from "@/lib/constants/navigation.constant";
import { subdomainSchema, type SubdomainInput } from "@/lib/schemes/platforms.schema";
import { platformHref } from "@/lib/utils/platform-path";
import { subdomainCooldown } from "@/lib/utils/subdomain-cooldown";

import { useUpdateSubdomain } from "../_hooks/use-platform-settings";
import { OptionCard } from "./option-card";

export function SubdomainCard() {
  const t = useTranslations("platformDomains");
  const ts = useTranslations("platformSettings");
  const date = useDateFormat();
  const router = useRouter();
  const { platform, can } = usePlatform();
  const update = useUpdateSubdomain();
  const [confirming, setConfirming] = useState(false);

  const editable = can("PLATFORM_SETTINGS_WRITE");
  const cooldown = subdomainCooldown(platform.subdomainChangedAt);
  const canEdit = editable && !cooldown.locked;

  const host = platform.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const suffix = host.startsWith(platform.subdomain)
    ? host.slice(platform.subdomain.length)
    : `.${host}`;

  const form = useForm<SubdomainInput>({
    resolver: zodResolver(subdomainSchema),
    defaultValues: { subdomain: platform.subdomain },
  });
  const values = useWatch({ control: form.control });
  const { errors, isSubmitting } = useFormState({ control: form.control });

  const next = values.subdomain ?? "";
  const changed = next !== platform.subdomain;
  const check = useSubdomainCheck(next, canEdit && changed && !errors.subdomain);
  const checking = changed && (check.isFetching || check.isStale);
  const available = changed && !checking && check.data?.available === true;
  const taken = changed && !checking && check.data?.available === false;

  const onSubmit = async (input: SubdomainInput) => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    try {
      const result = await update.mutateAsync(input.subdomain);
      if (result.success) {
        setConfirming(false);
        router.replace(platformHref(result.platform.subdomain, `${SETTINGS_ROOT}/domains`));
        router.refresh();
      }
    } catch {
      setConfirming(false);
    }
  };

  return (
    <OptionCard
      icon={Bolt}
      title={t("freeTitle")}
      badge={
        <Badge variant="success" bordered>
          {t("freeBadge")}
        </Badge>
      }
      features={[t("freeFeature1"), t("freeFeature2"), t("freeFeature3")]}
      footer={
        editable ? (
          <div className="flex gap-2">
            <Button
              type="submit"
              form="subdomain-form"
              className="h-10 flex-1"
              variant={confirming ? "destructive" : "default"}
              disabled={!canEdit || !changed || checking || taken || isSubmitting}
            >
              {isSubmitting && <Spinner className="size-3.5" />}
              {confirming ? ts("addressConfirm") : ts("addressChange")}
            </Button>
            {confirming && (
              <Button
                type="button"
                variant="outline"
                className="h-10"
                onClick={() => setConfirming(false)}
                disabled={isSubmitting}
              >
                {ts("cancel")}
              </Button>
            )}
          </div>
        ) : (
          <FieldDescription>{ts("readOnly")}</FieldDescription>
        )
      }
    >
      <form
        id="subdomain-form"
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-2"
        noValidate
      >
        <label htmlFor="subdomain" className="text-sm font-medium">
          {t("freeLabel")}
        </label>

        <div
          className={cn(
            "flex h-11 items-stretch overflow-hidden rounded-lg border border-input bg-background transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
            (errors.subdomain || taken) && "border-destructive",
            available && "border-success/60",
          )}
          dir="ltr"
        >
          <span className="grid w-10 shrink-0 place-items-center text-muted-foreground">
            {checking ? (
              <Spinner className="size-3.5" />
            ) : available ? (
              <Check className="size-4 text-success" />
            ) : taken ? (
              <X className="size-4 text-destructive" />
            ) : (
              <span className="size-3 rounded-full border-2 border-current" />
            )}
          </span>
          <Input
            id="subdomain"
            autoComplete="off"
            spellCheck={false}
            disabled={!canEdit || isSubmitting}
            className="h-full flex-1 rounded-none border-0 bg-transparent px-0 font-mono text-start focus-visible:ring-0"
            {...form.register("subdomain", {
              setValueAs: (value: string) => value.toLowerCase().replace(/\s+/g, "-"),
            })}
          />
          <span className="flex shrink-0 items-center border-s border-input bg-muted/50 px-3 font-mono text-sm text-muted-foreground">
            {suffix}
          </span>
        </div>

        {errors.subdomain ? (
          <FieldError errors={[errors.subdomain]} />
        ) : taken ? (
          <FieldError>{check.data?.message}</FieldError>
        ) : available ? (
          <FieldDescription className="text-success">{check.data?.message}</FieldDescription>
        ) : (
          <FieldDescription>
            {t.rich("freeHint", {
              suffix,
              domain: (chunks) => <LtrText className="font-mono">{chunks}</LtrText>,
            })}
          </FieldDescription>
        )}
      </form>

      {cooldown.locked && (
        <Alert variant="warning">
          <Clock />
          <AlertDescription>
            {ts("addressCooldown", {
              days: cooldown.daysLeft,
              date: date.long(cooldown.availableAt, ""),
            })}
          </AlertDescription>
        </Alert>
      )}

      {changed && confirming && (
        <Alert variant="destructive">
          <AlertTriangle />
          <AlertDescription>{ts("addressWarning")}</AlertDescription>
        </Alert>
      )}

      {update.isError && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>
            {update.error instanceof ApiError ? update.error.message : ts("saveError")}
          </AlertDescription>
        </Alert>
      )}
    </OptionCard>
  );
}

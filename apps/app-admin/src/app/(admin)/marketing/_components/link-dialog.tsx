"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconCircleCheck, IconLink } from "@easy-edu/icons";

import { CopyButton } from "@academyos/frontend-shared/components/custom/copy-button";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";

import {
  type Campaign,
  LINK_STATUSES,
  type Link,
  type LinkStatus,
  SLUG_PATTERN,
  useCreateLink,
  useMarketingCampaigns,
  useMarketingItems,
  useMarketingOptions,
  useUpdateLink,
} from "../_hooks/use-marketing";
import { useReportSettings } from "./shared";

const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export function LinkDialog({ open, target, campaign, onClose }: { open: boolean; target: Link | null; campaign?: Campaign | null; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-xl">{open && <Body key={target?._id ?? "new"} target={target} campaign={campaign ?? null} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function Body({ target, campaign, onClose }: { target: Link | null; campaign: Campaign | null; onClose: () => void }) {
  const t = useTranslations("marketing.linkForm");
  const labels = useTranslations("marketing");
  const common = useTranslations("common");
  const options = useMarketingOptions();
  const [settings] = useReportSettings();
  const campaigns = useMarketingCampaigns(settings, "active");
  const contents = useMarketingItems("content", false, settings);
  const audiences = useMarketingItems("audience", false, settings);
  const create = useCreateLink();
  const update = useUpdateLink();

  const [campaignId, setCampaignId] = useState(target?.campaign?._id ?? campaign?._id ?? "");
  const [source, setSource] = useState(target?.source ?? "");
  const [medium, setMedium] = useState(target?.medium ?? "");
  const [content, setContent] = useState(target?.content?._id ?? "");
  const [audience, setAudience] = useState(target?.audience?._id ?? "");
  const [destination, setDestination] = useState(target?.destination ?? "https://academyos.example/ar");
  const [slug, setSlug] = useState(target?.slug ?? "");
  const [title, setTitle] = useState(target?.title ?? "");
  const [expiresAt, setExpiresAt] = useState(toLocalInput(target?.expiresAt ?? null));
  const [status, setStatus] = useState<LinkStatus>(target?.status ?? "active");
  const [created, setCreated] = useState<string | null>(null);

  const hosts = useMemo(() => options.data?.linkHosts ?? [], [options.data]);
  const destinationValid = useMemo(() => {
    try {
      const url = new URL(destination);
      const host = url.hostname.toLowerCase();
      const local = host === "localhost" || host === "127.0.0.1";
      return (url.protocol === "https:" || (local && url.protocol === "http:")) && hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
    } catch {
      return false;
    }
  }, [destination, hosts]);
  const slugValid = !slug || SLUG_PATTERN.test(slug);
  const valid = target ? destinationValid : Boolean(campaignId && source && medium && destinationValid && slugValid);

  const preview = useMemo(() => {
    if (!destinationValid) return null;
    const url = new URL(destination);
    for (const key of [...url.searchParams.keys()]) if (key.startsWith("utm_")) url.searchParams.delete(key);
    const code = (list: { _id: string; code: string }[] | undefined, id: string) => list?.find((item) => item._id === id)?.code;
    const pairs: [string, string | undefined][] = [
      ["utm_source", source],
      ["utm_medium", medium],
      ["utm_campaign", code(campaigns.data?.data, campaignId) ?? target?.campaign?.code ?? campaign?.code],
      ["utm_content", code(contents.data, content)],
      ["utm_term", code(audiences.data, audience)],
    ];
    for (const [key, value] of pairs) if (value) url.searchParams.set(key, value);
    return url.toString();
  }, [destination, destinationValid, source, medium, campaignId, content, audience, campaigns.data, contents.data, audiences.data, campaign, target]);

  const submit = () => {
    if (!valid) return;
    if (target) {
      update.mutate(
        {
          id: target._id,
          input: { title: title.trim() || null, destination, status, ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : { clearExpiry: true }) },
        },
        { onSuccess: onClose },
      );
      return;
    }
    create.mutate(
      {
        input: {
          campaign: campaignId,
          source,
          medium,
          content: content || null,
          audience: audience || null,
          destination,
          slug: slug || null,
          title: title.trim() || null,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        },
      },
      { onSuccess: (result) => setCreated(result.data.shortUrl) },
    );
  };

  const action = target ? update : create;

  if (created) {
    return (
      <>
        <DialogHeader className="gap-1">
          <DialogTitle className="text-lg font-semibold">{t("createdTitle")}</DialogTitle>
          <DialogDescription>{t("createdHint")}</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2 rounded-xl border bg-muted/40 px-4 py-3">
          <IconCircleCheck className="size-5 shrink-0 text-success" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate font-mono text-sm" dir="ltr">
            {created}
          </span>
          <CopyButton value={created} />
        </div>
        <DialogFooter>
          <Button onClick={onClose}>{common("close")}</Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t(target ? "editTitle" : "createTitle")}</DialogTitle>
        <DialogDescription>{t(target ? "editHint" : "hint")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        {!target && (
          <>
            <Field>
              <FieldLabel htmlFor="link-campaign">{t("campaign")}</FieldLabel>
              <NativeSelect id="link-campaign" value={campaignId} disabled={Boolean(campaign)} onChange={(event) => setCampaignId(event.target.value)}>
                <option value="">{t("choose")}</option>
                {(campaign ? [campaign] : (campaigns.data?.data ?? [])).map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="link-source">{t("source")}</FieldLabel>
                <NativeSelect id="link-source" value={source} onChange={(event) => setSource(event.target.value)}>
                  <option value="">{t("choose")}</option>
                  {options.data?.sources.map((value) => (
                    <option key={value} value={value}>
                      {labels.has(`source.${value}`) ? labels(`source.${value}`) : value}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="link-medium">{t("medium")}</FieldLabel>
                <NativeSelect id="link-medium" value={medium} onChange={(event) => setMedium(event.target.value)}>
                  <option value="">{t("choose")}</option>
                  {options.data?.mediums.map((value) => (
                    <option key={value} value={value}>
                      {labels.has(`medium.${value}`) ? labels(`medium.${value}`) : value}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="link-content">{t("content")}</FieldLabel>
                <NativeSelect id="link-content" value={content} onChange={(event) => setContent(event.target.value)}>
                  <option value="">{t("none")}</option>
                  {contents.data?.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="link-audience">{t("audience")}</FieldLabel>
                <NativeSelect id="link-audience" value={audience} onChange={(event) => setAudience(event.target.value)}>
                  <option value="">{t("none")}</option>
                  {audiences.data?.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
          </>
        )}

        <Field>
          <FieldLabel htmlFor="link-destination">{t("destination")}</FieldLabel>
          <Input
            id="link-destination"
            dir="ltr"
            value={destination}
            aria-invalid={destination.length > 0 && !destinationValid}
            onChange={(event) => setDestination(event.target.value.trim())}
          />
          <p className={destination && !destinationValid ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{t("destinationHint", { hosts: hosts.join("، ") })}</p>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          {!target && (
            <Field>
              <FieldLabel htmlFor="link-slug">{t("slug")}</FieldLabel>
              <Input
                id="link-slug"
                dir="ltr"
                value={slug}
                maxLength={40}
                placeholder={t("slugPlaceholder")}
                aria-invalid={!slugValid}
                className="font-mono"
                onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              />
              <p className={slugValid ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>{t("slugHint")}</p>
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="link-title">{t("title")}</FieldLabel>
            <Input id="link-title" value={title} maxLength={120} placeholder={t("titlePlaceholder")} onChange={(event) => setTitle(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="link-expires">{t("expiresAt")}</FieldLabel>
            <Input id="link-expires" type="datetime-local" dir="ltr" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
          </Field>
          {target && (
            <Field>
              <FieldLabel htmlFor="link-status">{t("status")}</FieldLabel>
              <NativeSelect id="link-status" value={status} onChange={(event) => setStatus(event.target.value as LinkStatus)}>
                {LINK_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {labels(`linkStatus.${value}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
        </div>

        {preview && !target && (
          <div className="space-y-1 rounded-xl border bg-muted/40 px-4 py-3">
            <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <IconLink className="size-4" aria-hidden="true" />
              {t("preview")}
            </p>
            <p className="break-all font-mono text-xs" dir="ltr">
              {preview}
            </p>
          </div>
        )}

        {action.error && (
          <Alert variant="destructive">
            <IconAlertCircle />
            <AlertDescription>{action.error.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {common("cancel")}
        </Button>
        <Button disabled={!valid || action.isPending} onClick={submit}>
          {action.isPending && <Spinner />}
          {t(target ? "save" : "create")}
        </Button>
      </DialogFooter>
    </>
  );
}

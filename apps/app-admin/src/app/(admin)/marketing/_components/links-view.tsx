"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconPlus } from "@easy-edu/icons";

import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { ToolbarSearch } from "@/components/custom/toolbar-search";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";

import { LINK_STATUSES, type LinkStatus, useCampaignLinks } from "../_hooks/use-marketing";
import { LinkDialog } from "./link-dialog";
import { LinksTable } from "./links-table";
import { FilterChips, ReportControls, useReportSettings } from "./shared";

const FILTERS: (LinkStatus | null)[] = [null, ...LINK_STATUSES];

export function LinksView() {
  const t = useTranslations("marketing");
  const { can } = useAdmin();
  const [settings, setSettings] = useReportSettings();
  const [status, setStatus] = useState<LinkStatus | null>("active");
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const links = useCampaignLinks({ status, search }, settings);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("links.title")}
        subtitle={t("links.subtitle")}
        actions={
          can("MARKETING_WRITE") && (
            <Button className="h-10" onClick={() => setCreating(true)}>
              <IconPlus data-icon="inline-start" />
              {t("links.create")}
            </Button>
          )
        }
      />
      <ListCard
        toolbar={
          <>
            <ToolbarSearch value={search} onValueChange={setSearch} placeholder={t("links.searchPlaceholder")} />
            <ReportControls settings={settings} onChange={setSettings} fetching={links.isFetching} onRefresh={() => links.refetch()} showModel={false} />
            <FilterChips options={FILTERS} value={status} onChange={setStatus} label={t("col.status")} labelOf={(value) => (value ? t(`linkStatus.${value}`) : t("all"))} />
          </>
        }
      >
        <LinksTable links={links.data ?? []} loading={links.isPending} fetching={links.isFetching} error={links.error} onRetry={() => links.refetch()} showCampaign />
      </ListCard>
      <LinkDialog open={creating} target={null} onClose={() => setCreating(false)} />
    </div>
  );
}

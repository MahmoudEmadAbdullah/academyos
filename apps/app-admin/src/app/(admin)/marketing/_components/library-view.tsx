"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconArchive, IconBooks, IconPencil, IconPlus, IconRestore } from "@easy-edu/icons";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { ListCard } from "@/components/custom/list-card";
import { PageHeader } from "@/components/custom/page-header";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import { type Item, type Shelf, useCreateItem, useMarketingItems, useMarketingOptions, useUpdateItem } from "../_hooks/use-marketing";
import { FilterChips, ReportControls, useMetricFormat, useReportSettings } from "./shared";
import { MARKETING_SHELVES } from "@academyos/constants";

export function LibraryView() {
  const t = useTranslations("marketing");
  const fmt = useMetricFormat();
  const { can } = useAdmin();
  const canWrite = can("MARKETING_WRITE");
  const [settings, setSettings] = useReportSettings();
  const [shelf, setShelf] = useState<Shelf>("content");
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const items = useMarketingItems(shelf, archived, settings);
  const update = useUpdateItem();
  const kindLabel = (kind: string) => (t.has(`kind.${kind}`) ? t(`kind.${kind}`) : kind);

  const columns: DataColumn<Item>[] = [
    {
      key: "name",
      label: t("col.name"),
      primary: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">
            <bdi className="font-mono">{shelf === "content" ? "utm_content" : "utm_term"}={row.code}</bdi>
          </p>
        </div>
      ),
    },
    { key: "kind", label: t("col.kind"), render: (row) => <span>{kindLabel(row.kind)}{row.category ? ` · ${row.category}` : ""}</span> },
    { key: "status", label: t("col.status"), render: (row) => (row.status === "archived" ? <Badge variant="muted">{t("archived")}</Badge> : <Badge variant="success">{t("activeItem")}</Badge>) },
    { key: "visitors", label: t("col.visitors"), num: true, sortValue: (row) => row.metrics?.visitors ?? 0, render: (row) => fmt.number(row.metrics?.visitors ?? 0) },
    { key: "signups", label: t("col.signups"), num: true, sortValue: (row) => row.metrics?.signups ?? 0, render: (row) => <span className="font-semibold">{fmt.number(row.metrics?.signups ?? 0)}</span> },
    { key: "customers", label: t("col.customers"), num: true, sortValue: (row) => row.metrics?.customers ?? 0, render: (row) => fmt.number(row.metrics?.customers ?? 0) },
    { key: "revenue", label: t("col.revenue"), num: true, sortValue: (row) => row.metrics?.firstRevenueMinor ?? 0, render: (row) => fmt.money(row.metrics?.firstRevenueMinor ?? 0) },
    {
      key: "actions",
      label: "",
      actions: true,
      render: (row) =>
        canWrite ? (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setEditing(row)}>
              <IconPencil data-icon="inline-start" />
              {t("edit")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={update.isPending}
              onClick={() => update.mutate({ id: row._id, input: { status: row.status === "archived" ? "active" : "archived" } })}
            >
              {row.status === "archived" ? <IconRestore data-icon="inline-start" /> : <IconArchive data-icon="inline-start" />}
              {row.status === "archived" ? t("restore") : t("archive")}
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("library.title")}
        subtitle={t("library.subtitle")}
        actions={
          canWrite && (
            <Button className="h-10" onClick={() => setEditing("new")}>
              <IconPlus data-icon="inline-start" />
              {t(`library.create.${shelf}`)}
            </Button>
          )
        }
      />
      <ListCard
        toolbar={
          <>
            <FilterChips options={[...MARKETING_SHELVES]} value={shelf} onChange={(value) => value && setShelf(value)} label={t("library.title")} labelOf={(value) => (value ? t(`library.shelf.${value}`) : "")} />
            <ReportControls settings={settings} onChange={setSettings} fetching={items.isFetching} onRefresh={() => items.refetch()} showModel={false} />
            <label className="flex h-9 items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={archived} onCheckedChange={(value) => setArchived(Boolean(value))} />
              {t("library.showArchived")}
            </label>
          </>
        }
      >
        <DataTable
          columns={columns}
          data={items.data ?? []}
          rowKey={(row) => row._id}
          isLoading={items.isPending}
          isFetching={items.isFetching}
          error={items.error}
          onRetry={() => items.refetch()}
          caption={t("library.title")}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconBooks} size="lg" />
              <div className="space-y-1">
                <p className="font-medium">{t(`library.empty.${shelf}`)}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{t("library.emptyHint")}</p>
              </div>
            </div>
          }
        />
      </ListCard>
      <ItemDialog shelf={shelf} target={editing === "new" ? null : editing} open={editing !== null} onClose={() => setEditing(null)} />
    </div>
  );
}

function ItemDialog({ shelf, target, open, onClose }: { shelf: Shelf; target: Item | null; open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">{open && <ItemBody key={target?._id ?? `new-${shelf}`} shelf={target?.shelf ?? shelf} target={target} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function ItemBody({ shelf, target, onClose }: { shelf: Shelf; target: Item | null; onClose: () => void }) {
  const t = useTranslations("marketing");
  const common = useTranslations("common");
  const options = useMarketingOptions();
  const create = useCreateItem();
  const update = useUpdateItem();
  const action = target ? update : create;
  const kinds = (shelf === "content" ? options.data?.contentKinds : options.data?.audienceKinds) ?? [];
  const [name, setName] = useState(target?.name ?? "");
  const [kind, setKind] = useState(target?.kind ?? "");
  const [category, setCategory] = useState(target?.category ?? "");
  const [description, setDescription] = useState(target?.description ?? "");
  const [thumbnail, setThumbnail] = useState(target?.thumbnail ?? "");
  const valid = name.trim().length >= 2 && Boolean(kind) && (!thumbnail || /^https?:\/\//i.test(thumbnail));

  const submit = () => {
    if (!valid) return;
    const input = { name: name.trim(), kind, category: category.trim() || null, description: description.trim() || null, thumbnail: thumbnail.trim() || null };
    if (target) update.mutate({ id: target._id, input }, { onSuccess: onClose });
    else create.mutate({ input: { ...input, shelf } }, { onSuccess: onClose });
  };

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="text-lg font-semibold">{t(target ? `library.edit.${shelf}` : `library.create.${shelf}`)}</DialogTitle>
        <DialogDescription>{t(`library.hint.${shelf}`)}</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <Field>
          <FieldLabel htmlFor="item-name">{t("col.name")}</FieldLabel>
          <Input id="item-name" autoFocus value={name} maxLength={120} placeholder={t(`library.namePlaceholder.${shelf}`)} onChange={(event) => setName(event.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="item-kind">{t("col.kind")}</FieldLabel>
            <NativeSelect id="item-kind" value={kind} onChange={(event) => setKind(event.target.value)}>
              <option value="">{t("linkForm.choose")}</option>
              {kinds.map((value) => (
                <option key={value} value={value}>
                  {t.has(`kind.${value}`) ? t(`kind.${value}`) : value}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="item-category">{t("library.category")}</FieldLabel>
            <Input id="item-category" value={category} maxLength={60} placeholder={t("library.categoryPlaceholder")} onChange={(event) => setCategory(event.target.value)} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="item-description">{t("library.description")}</FieldLabel>
          <Textarea id="item-description" rows={3} value={description} maxLength={1000} onChange={(event) => setDescription(event.target.value)} />
        </Field>
        {shelf === "content" && (
          <Field>
            <FieldLabel htmlFor="item-thumbnail">{t("library.thumbnail")}</FieldLabel>
            <Input id="item-thumbnail" dir="ltr" value={thumbnail} placeholder="https://" onChange={(event) => setThumbnail(event.target.value.trim())} />
          </Field>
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
          {t(target ? "save" : "add")}
        </Button>
      </DialogFooter>
    </>
  );
}

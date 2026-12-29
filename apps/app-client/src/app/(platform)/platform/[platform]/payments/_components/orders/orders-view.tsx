"use client";

import { ExportCsvButton } from "@academyos/frontend-shared/components/custom/export-csv-button";
import { useFetch } from "@/hooks/core/use-fetch";
import { collectPages } from "@academyos/frontend-shared/lib/utils/csv";
import PLATFORM_ORDERS from "../../_graphql/queries/platform-orders";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { IconReceiptOff } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { SearchBar, type SearchTab } from "@/components/custom/search-bar";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import type { Order, OrderStatus } from "@/lib/types/commerce";

import { usePlatformOrders } from "../../_hooks/use-orders";
import { OrderStatusBadge } from "../order-status-badge";
import { ProviderMark } from "../provider-mark";
import { OrderSheet } from "./order-sheet";
import { SummaryCards } from "./summary-cards";

type StatusFilter = OrderStatus | "ALL";

export function OrdersView() {
  const t = useTranslations("payments.orders");
  const tStatus = useTranslations("payments.status");
  const date = useDateFormat();
  const money = useMoneyFormat();

  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const [openId, setOpenId] = useState<string | null>(null);

  const orders = usePlatformOrders({
    status: status === "ALL" ? undefined : status,
    search: search.trim(),
    page,
    limit: pageSize,
  });

  const tabs = useMemo<SearchTab<StatusFilter>[]>(
    () =>
      (["ALL", "AWAITING_REVIEW", "PAID", "PENDING", "REJECTED", "EXPIRED", "REFUNDED"] as const).map((value) => ({
        value,
        label: value === "ALL" ? t("filterAll") : tStatus(value),
      })),
    [t, tStatus],
  );

  const columns = useMemo<DataColumn<Order>[]>(
    () => [
      {
        key: "order",
        label: t("colOrder"),
        primary: true,
        render: (order) => (
          <div className="min-w-0 space-y-0.5">
            <p className="truncate font-medium">{order.snapshot.title}</p>
            <p dir="ltr" className="font-mono text-xs text-muted-foreground rtl:text-end">
              {order.code}
            </p>
          </div>
        ),
      },
      {
        key: "student",
        label: t("colStudent"),
        render: (order) => (
          <div className="min-w-0 space-y-0.5">
            <p className="truncate">{order.student?.name ?? "—"}</p>
            <p className="truncate text-xs text-muted-foreground" dir="ltr">
              {order.student?.phone ?? order.student?.email ?? ""}
            </p>
          </div>
        ),
      },
      {
        key: "amount",
        label: t("colAmount"),
        num: true,
        sortValue: (order) => order.snapshot.amountMinor,
        render: (order) => (
          <span className="font-medium tabular-nums">{money(order.snapshot.amountMinor, order.snapshot.currency)}</span>
        ),
      },
      {
        key: "method",
        label: t("colMethod"),
        render: (order) => (
          <span className="inline-flex items-center gap-2">
            <ProviderMark color={order.method.brandColor} mark={order.method.brandMark} logo={order.method.logo} size="sm" />
            <span className="text-sm">{order.method.name}</span>
          </span>
        ),
      },
      {
        key: "status",
        label: t("colStatus"),
        render: (order) => <OrderStatusBadge status={order.status} />,
      },
      {
        key: "createdAt",
        label: t("colDate"),
        num: true,
        sortValue: (order) => order.createdAt,
        render: (order) => date.long(order.createdAt),
      },
      {
        key: "actions",
        label: "",
        align: "end",
        actions: true,
        render: (order) => (
          <Button size="sm" variant="outline" onClick={() => setOpenId(order._id)}>
            {t("details")}
          </Button>
        ),
      },
    ],
    [t, date, money],
  );

  const filtering = status !== "ALL" || Boolean(search.trim());

  const fetchQuery = useFetch();
  const exportOrders = async () => {
    const rows = await collectPages((at) =>
      fetchQuery<{ platformOrders: { data: Order[]; pagination: { hasNext: boolean } } }>({
        query: PLATFORM_ORDERS,
        variables: { input: { page: at, limit: 100, status: status === "ALL" ? undefined : status, search: search.trim() || undefined } },
      }).then((data) => data.platformOrders),
    );

    return {
      headers: [t("colOrder"), t("colStudent"), t("exportPhone"), t("exportEmail"), t("exportOffer"), t("colAmount"), t("exportCurrency"), t("colMethod"), t("colStatus"), t("colDate"), t("paidAt")],
      rows: rows.map((order) => [
        order.code,
        order.student?.name,
        order.student?.phone,
        order.student?.email,
        order.snapshot.title,
        order.snapshot.amountMinor / 100,
        order.snapshot.currency,
        order.method.name,
        tStatus(order.status),
        order.createdAt.slice(0, 10),
        order.paidAt?.slice(0, 10),
      ]),
    };
  };

  return (
    <div className="space-y-6">
      <SummaryCards />

      <div className="flex flex-col gap-4">
        <div className="flex justify-end">
          <ExportCsvButton label={t("export")} failedLabel={t("exportFailed")} filename="orders" load={exportOrders} />
        </div>
        <SearchBar
          value={search}
          onValueChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder={t("searchPlaceholder")}
          tabs={tabs}
          tab={status}
          onTabChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          pending={orders.isFetching}
        />

        <DataTable
          columns={columns}
          data={orders.data?.data ?? []}
          rowKey={(order) => order._id}
          isLoading={orders.isPending}
          isFetching={orders.isFetching}
          error={orders.error}
          errorMessage={t("loadError")}
          onRetry={() => orders.refetch()}
          pagination={orders.data?.pagination}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconReceiptOff className="size-9 text-icon" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-medium">{filtering ? t("emptyFilteredTitle") : t("emptyTitle")}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{filtering ? t("emptyFilteredHint") : t("emptyHint")}</p>
              </div>
            </div>
          }
        />
      </div>

      <OrderSheet orderId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

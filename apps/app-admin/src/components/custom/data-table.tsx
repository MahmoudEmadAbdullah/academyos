"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  IconArrowDown,
  IconArrowUp,
  IconArrowsSort,
  IconAlertCircle,
} from "@easy-edu/icons";
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type SortingState,
} from "@tanstack/react-table";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@academyos/frontend-shared/components/ui/table";

import { DataPager, type PageInfo } from "@academyos/frontend-shared/components/custom/data-pager";

export type { PageInfo };

export type DataColumn<T> = {
  key: string;
  label: React.ReactNode;
  render: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
  align?: "start" | "end";
  num?: boolean;
  primary?: boolean;
  actions?: boolean;
  headClassName?: string;
  cellClassName?: string;
};

type Props<T> = {
  columns: DataColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;

  isLoading?: boolean;
  isFetching?: boolean;
  error?: unknown;
  errorMessage?: string;
  onRetry?: () => void;

  emptyState?: React.ReactNode;
  pagination?: PageInfo;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  dimRow?: (row: T) => boolean;
  skeletonRows?: number;
  caption?: string;
  className?: string;
};

export function DataTable<T>({
  columns,
  data,
  rowKey,
  isLoading,
  isFetching,
  error,
  errorMessage,
  onRetry,
  emptyState,
  pagination,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [12, 24, 48],
  dimRow,
  skeletonRows = 5,
  caption,
  className,
}: Props<T>) {
  const t = useTranslations("common");
  const [sorting, setSorting] = useState<SortingState>([]);

  const byKey = useMemo(
    () => new Map(columns.map((column) => [column.key, column])),
    [columns],
  );

  const tableColumns = useMemo<ColumnDef<T>[]>(
    () =>
      columns.map((column) =>
        column.sortValue
          ? {
              id: column.key,
              accessorFn: column.sortValue,
              enableSorting: true,
              cell: (info) => column.render(info.row.original),
            }
          : {
              id: column.key,
              enableSorting: false,
              cell: (info) => column.render(info.row.original),
            },
      ),
    [columns],
  );

  const table = useReactTable({
    data,
    columns: tableColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getRowId: rowKey,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    manualFiltering: true,
  });

  const rows = table.getRowModel().rows;

  if (isLoading) {
    return (
      <div className={cn("flex min-w-0 flex-col gap-2", className)}>
        {Array.from({ length: skeletonRows }).map((_, index) => (
          <Skeleton key={index} className="h-[58px] rounded-xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive" className={className}>
        <IconAlertCircle />
        <AlertDescription className="flex flex-wrap items-center gap-3">
          <span>{errorMessage ?? t("unexpectedError")}</span>
          {onRetry && (
            <Button size="sm" variant="outline" className="ms-auto" onClick={onRetry}>
              {t("retry")}
            </Button>
          )}
        </AlertDescription>
      </Alert>
    );
  }

  if (rows.length === 0)
    return <div className={cn("min-w-0", className)}>{emptyState}</div>;

  const pager =
    pagination && onPageChange && (pagination.totalPages > 1 || onPageSizeChange) ? (
      <DataPager
        pagination={pagination}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        pageSizeOptions={pageSizeOptions}
      />
    ) : null;

  return (
    <div className={cn("@container flex min-w-0 flex-col gap-3", className)}>
      <div
        aria-busy={isFetching || undefined}
        className={cn("transition-opacity", isFetching && "opacity-60")}
      >
        <div className="hidden overflow-hidden rounded-[20px] border bg-card @3xl:block">
          <Table>
            {caption && <TableCaption className="sr-only">{caption}</TableCaption>}

            <TableHeader className="bg-gradient-to-b from-secondary/60 to-transparent">
              {table.getHeaderGroups().map((group) => (
                <TableRow key={group.id} className="hover:bg-transparent">
                  {group.headers.map((header) => {
                    const column = byKey.get(header.column.id);
                    if (!column) return null;

                    const sorted = header.column.getIsSorted();

                    return (
                      <TableHead
                        key={header.id}
                        aria-sort={
                          sorted === "asc"
                            ? "ascending"
                            : sorted === "desc"
                              ? "descending"
                              : undefined
                        }
                        className={cn(
                          "h-9 px-3 text-[0.8125rem] text-foreground first:ps-4 last:pe-4",
                          column.align === "end" && "text-end",
                          column.headClassName,
                        )}
                      >
                        {column.sortValue ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className={cn(
                              "inline-flex items-center gap-1.5 transition-colors hover:text-primary",
                              sorted && "text-primary",
                            )}
                          >
                            {column.label}
                            <SortMark state={sorted} />
                          </button>
                        ) : (
                          column.label
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-dim={dimRow?.(row.original) || undefined}
                  className="group/row border-border/60 hover:bg-secondary/40"
                >
                  {row.getVisibleCells().map((cell) => {
                    const column = byKey.get(cell.column.id);
                    if (!column) return null;

                    return (
                      <TableCell
                        key={cell.id}
                        {...(column.num ? { "data-num": "" } : {})}
                        className={cn(
                          "px-3 py-2 text-[0.8125rem] first:ps-4 last:pe-4",
                          "first:relative first:before:absolute first:before:inset-y-2.5 first:before:start-0 first:before:w-[3px] first:before:origin-center first:before:scale-y-0 first:before:rounded-full first:before:bg-primary first:before:transition-transform first:before:duration-200 group-hover/row:first:before:scale-y-100",
                          column.align === "end" && "text-end",
                          column.num && "whitespace-nowrap text-xs",
                          dimRow?.(row.original) && "text-muted-foreground",
                          column.cellClassName,
                        )}
                      >
                        {column.render(row.original)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {pager && <div className="border-t bg-muted/40 px-5 pt-2 pb-3">{pager}</div>}
        </div>

        <ul className="flex flex-col gap-2 @3xl:hidden">
          {rows.map((row) => (
            <RowCard
              key={row.id}
              row={row}
              columns={columns}
              dim={Boolean(dimRow?.(row.original))}
            />
          ))}
        </ul>
      </div>

      {pager && <div className="@3xl:hidden">{pager}</div>}
    </div>
  );
}

function RowCard<T>({
  row,
  columns,
  dim,
}: {
  row: Row<T>;
  columns: DataColumn<T>[];
  dim: boolean;
}) {
  const primary = columns.find((column) => column.primary);
  const actions = columns.find((column) => column.actions);
  const rest = columns.filter((column) => !column.primary && !column.actions);

  return (
    <li
      className={cn(
        "rounded-2xl border bg-card p-3.5",
        dim && "bg-muted/40 text-muted-foreground",
      )}
    >
      {primary && <div className="min-w-0">{primary.render(row.original)}</div>}

      {rest.length > 0 && (
        <dl className="mt-3 grid gap-1.5 border-t border-dashed pt-3 text-xs">
          {rest.map((column) => (
            <div key={column.key} className="flex gap-3">
              <dt className="w-24 shrink-0 text-muted-foreground">{column.label}</dt>
              <dd className="min-w-0" {...(column.num ? { "data-num": "" } : {})}>
                {column.render(row.original)}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {actions && (
        <div className="mt-3 flex justify-end">{actions.render(row.original)}</div>
      )}
    </li>
  );
}

function SortMark({ state }: { state: false | "asc" | "desc" }) {
  if (state === "asc") return <IconArrowUp className="size-3.5 text-primary" />;
  if (state === "desc") return <IconArrowDown className="size-3.5 text-primary" />;
  return <IconArrowsSort className="size-3.5 opacity-40" />;
}

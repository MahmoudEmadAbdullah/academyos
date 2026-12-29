import * as React from "react"
import {
  IconChevronLeft,
  IconChevronRight,
  IconDots,
} from "@easy-edu/icons";
import { cn } from "cn"

import { Button } from "./button"

export function getPageRange(
  page: number,
  totalPages: number,
  siblings = 1,
): (number | "gap")[] {
  const total = Math.max(1, totalPages)
  const current = Math.min(Math.max(1, page), total)

  const span = (from: number, to: number) =>
    Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index)

  const window = siblings * 2 + 5
  if (total <= window) return span(1, total)

  const leftGap = current - siblings > 3
  const rightGap = current + siblings < total - 2

  if (!leftGap && rightGap) return [...span(1, siblings * 2 + 3), "gap", total]
  if (leftGap && !rightGap) return [1, "gap", ...span(total - (siblings * 2 + 2), total)]

  return [1, "gap", ...span(current - siblings, current + siblings), "gap", total]
}

function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      data-slot="pagination"
      className={cn("flex items-center gap-1", className)}
      {...props}
    />
  )
}

function PaginationList({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-list"
      className={cn("flex items-center gap-1", className)}
      {...props}
    />
  )
}

function PaginationButton({
  isActive,
  className,
  ...props
}: React.ComponentProps<typeof Button> & { isActive?: boolean }) {
  return (
    <Button
      data-slot="pagination-button"
      size="icon-sm"
      variant={isActive ? "default" : "ghost"}
      aria-current={isActive ? "page" : undefined}
      className={cn("font-mono text-xs tabular-nums", className)}
      {...props}
    />
  )
}

function PaginationPrevious({ className, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button data-slot="pagination-previous" size="icon-sm" variant="ghost" className={className} {...props}>
      <IconChevronLeft className="size-4 rtl:rotate-180" />
    </Button>
  )
}

function PaginationNext({ className, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button data-slot="pagination-next" size="icon-sm" variant="ghost" className={className} {...props}>
      <IconChevronRight className="size-4 rtl:rotate-180" />
    </Button>
  )
}

function PaginationEllipsis({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="pagination-ellipsis"
      aria-hidden="true"
      className={cn("grid size-7 place-items-center text-muted-foreground", className)}
      {...props}
    >
      <IconDots className="size-4" />
    </span>
  )
}

export {
  Pagination,
  PaginationList,
  PaginationButton,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
}

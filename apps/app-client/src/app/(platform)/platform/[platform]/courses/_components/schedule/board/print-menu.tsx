"use client";

import { useLocale, useTranslations } from "next-intl";
import { IconPrinter } from "@easy-edu/icons";

import { buttonVariants } from "@academyos/frontend-shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";

import { printHtml } from "../../../../exams/_hooks/paper-print";
import type { ScheduleBoard } from "../../../_hooks/use-schedule-board";
import { boardSheet, type Labels } from "./board-print";
import { usePlatform } from "@/components/providers/components/platform.provider";

type Names = {
  course: Map<string, string>;
  instructor: Map<string, string>;
  group: Map<string, string>;
  room: Map<string, string>;
};

export function PrintMenu({
  board,
  names,
  rooms,
  current,
}: {
  board: ScheduleBoard;
  names: Names;
  rooms: { _id: string; name: string }[];
  current: {
    label: string;
    entries: ScheduleBoard["entries"];
    hide: "instructor" | "group" | null;
    room?: string | null;
  } | null;
}) {
  const t = useTranslations("schedule.board");
  const locale = useLocale();
  const term =
    board.startsOn && board.endsOn
      ? t("printTerm", { from: board.startsOn, to: board.endsOn })
      : null;
  const { platform } = usePlatform();
  const labels = (name: string): Labels => ({
    title: t("printTitle", { name }),
    term,
    time: t("time"),
    day: t("entry.day"),
    online: t("online"),
    platformName: platform.name,
    logoUrl: platform.logo?.fileUrl ?? null,
    primary: identityColor(),
    printedOn: t("printedOn", {
      date: new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG", {
        dateStyle: "long",
      }).format(new Date()),
    }),
    empty: t("printEmpty"),
    pageOf: (page, total) => t("printPage", { page, total }),
  });
  const instructors = [
    ...new Set(
      board.entries.map((row) => row.instructor).filter(Boolean) as string[],
    ),
  ];
  const groups = [
    ...new Set(
      board.entries.map((row) => row.group).filter(Boolean) as string[],
    ),
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={buttonVariants({ variant: "outline", size: "sm" })}
        disabled={!board.entries.length}
      >
        <IconPrinter />
        {t("print")}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="max-h-80 min-w-56 overflow-y-auto"
      >
        {current ? (
          <>
            <DropdownMenuItem
              onClick={() =>
                void printHtml(
                  boardSheet(
                    board,
                    current.room && current.room !== "online"
                      ? rooms.filter((room) => room._id === current.room)
                      : rooms,
                    names,
                    labels(current.label),
                    locale,
                    {
                      entries: current.entries,
                      hide: current.hide,
                      online: current.room === "online" ? "only" : "auto",
                    },
                  ),
                )
              }
            >
              {t("printMenu.current", { name: current.label })}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem
          onClick={() =>
            void printHtml(
              boardSheet(board, rooms, names, labels(platform.name), locale),
            )
          }
        >
          {t("printMenu.all")}
        </DropdownMenuItem>
        {instructors.length ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t("printMenu.instructor")}</DropdownMenuLabel>
              {instructors.map((id) => {
                const name = names.instructor.get(id) ?? "—";
                return (
                  <DropdownMenuItem
                    key={id}
                    onClick={() =>
                      void printHtml(
                        boardSheet(board, rooms, names, labels(name), locale, {
                          entries: board.entries.filter(
                            (row) => row.instructor === id,
                          ),
                          hide: "instructor",
                        }),
                      )
                    }
                  >
                    {name}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
          </>
        ) : null}
        {groups.length ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t("printMenu.group")}</DropdownMenuLabel>
              {groups.map((id) => {
                const name = names.group.get(id) ?? "—";
                return (
                  <DropdownMenuItem
                    key={id}
                    onClick={() =>
                      void printHtml(
                        boardSheet(board, rooms, names, labels(name), locale, {
                          entries: board.entries.filter(
                            (row) => row.group === id,
                          ),
                          hide: "group",
                        }),
                      )
                    }
                  >
                    {name}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function identityColor(): string {
  if (typeof window === "undefined") return "#2346d8";
  const style = getComputedStyle(document.documentElement);
  return (
    (
      style.getPropertyValue("--color-primary") ||
      style.getPropertyValue("--primary")
    ).trim() || "#2346d8"
  );
}

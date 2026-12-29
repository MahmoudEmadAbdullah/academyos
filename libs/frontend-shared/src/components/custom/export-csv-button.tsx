"use client";

import { useState } from "react";
import { IconDownload } from "@easy-edu/icons";

import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";
import { downloadCsv, toCsv } from "../../lib/utils/csv";

export function ExportCsvButton({
  label,
  failedLabel,
  filename,
  load,
}: {
  label: string;
  failedLabel: string;
  filename: string;
  load: () => Promise<{ headers: string[]; rows: (string | number | null | undefined)[][] }>;
}) {
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");

  const run = async () => {
    setState("loading");
    try {
      const { headers, rows } = await load();
      downloadCsv(`${filename}-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(headers, rows));
      setState("idle");
    } catch {
      setState("failed");
    }
  };

  return (
    <Button variant="outline" size="sm" disabled={state === "loading"} onClick={run}>
      {state === "loading" ? <Spinner data-icon="inline-start" /> : <IconDownload data-icon="inline-start" />}
      {state === "failed" ? failedLabel : label}
    </Button>
  );
}

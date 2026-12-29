"use client";

import { useEffect, useState } from "react";
import { IconSearch } from "@easy-edu/icons";

export function ToolbarSearch({
  value,
  onValueChange,
  placeholder,
  debounceMs = 350,
}: {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  debounceMs?: number;
}) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (draft === value) return;
    const timer = setTimeout(() => onValueChange(draft), debounceMs);
    return () => clearTimeout(timer);
  }, [draft, value, onValueChange, debounceMs]);

  return (
    <div className="relative min-w-0 flex-1">
      <IconSearch className="pointer-events-none absolute start-3.5 top-1/2 size-4.5 -translate-y-1/2 text-primary" aria-hidden="true" />
      <input
        type="search"
        value={draft}
        aria-label={placeholder}
        placeholder={placeholder}
        onChange={(event) => setDraft(event.target.value)}
        className="h-11 w-full rounded-xl border bg-background ps-11 pe-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
    </div>
  );
}

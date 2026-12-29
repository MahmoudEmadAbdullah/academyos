export function WidgetCube({ accent = false }: { accent?: boolean }) {
  return (
    <svg className="cube" viewBox="0 0 24 24" stroke={accent ? "var(--primary)" : "currentColor"} aria-hidden="true">
      <path d="M12 3 19.8 7.5v9L12 21l-7.8-4.5v-9Z" />
      <path d="M12 12 19.8 7.5M12 12 4.2 7.5M12 12v9" stroke={accent ? "var(--coral)" : undefined} />
    </svg>
  );
}

export function Aurora({ grid = false, veil }: { grid?: boolean; veil?: string }) {
  return (
    <>
      <span className="aur-spin" aria-hidden="true" />
      <span className="aur-veil" aria-hidden="true" style={veil ? { background: veil } : undefined} />
      {grid && <span className="aur-grid" aria-hidden="true" />}
    </>
  );
}

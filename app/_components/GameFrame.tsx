/** Empty outline of a game screen, shown while the map area resolves. */
export default function GameFrame({ label = "Loading the map" }: { label?: string }) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden" aria-busy="true">
      <div className="h-11 shrink-0 border-b border-ink" />
      <div className="h-[104px] shrink-0 border-b border-ink sm:h-[112px]" />
      <div className="grid min-h-0 flex-1 place-items-center bg-sea text-sm text-muted">
        {label}
      </div>
    </div>
  );
}

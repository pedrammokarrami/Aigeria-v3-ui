export function MobileHeader() {
  return (
    <header
      data-testid="mobile-header"
      className="relative z-20 flex h-14 w-full shrink-0 items-center justify-start border-b border-white/10 px-4"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="hud-chamfer-sm flex h-9 w-9 shrink-0 items-center justify-center border border-cyan-400/45 bg-cyan-500/18 shadow-[0_0_16px_rgba(34,211,238,0.22)]">
          <span className="font-hud text-sm font-bold tracking-wider text-cyan-200">
            AG
          </span>
        </div>
        <span className="font-hud truncate text-base font-bold tracking-[0.22em] text-white">
          AIGAMERIA
        </span>
      </div>
    </header>
  );
}

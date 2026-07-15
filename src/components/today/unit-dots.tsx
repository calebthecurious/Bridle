/** max dots; the first `used` are filled. A day's unit budget at a glance. */
export function UnitDots({ used, max }: { used: number; max: number }) {
  const filled = Math.min(max, Math.max(0, Math.round(used)));

  return (
    <div className="flex flex-col gap-2">
      <div className="text-muted-foreground flex items-baseline justify-between text-sm">
        <span>Units used</span>
        <span className="text-foreground tabular-nums">
          {used} / {max}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: max }, (_, i) => (
          <span
            key={i}
            className={`h-5 w-5 rounded-full ${
              i < filled ? 'bg-primary' : 'border-border border bg-transparent'
            }`}
            aria-hidden
          />
        ))}
      </div>
    </div>
  );
}

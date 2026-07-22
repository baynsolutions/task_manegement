/** Read-only 5-star display. Safe in server or client components. */
export function Stars({
  value,
  className = "",
}: {
  value: number;
  className?: string;
}) {
  const filled = Math.round(value);
  return (
    <span
      className={`inline-flex leading-none ${className}`}
      aria-label={`${value} out of 5`}
      title={`${value} / 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={n <= filled ? "text-amber-500" : "text-zinc-300"}
        >
          ★
        </span>
      ))}
    </span>
  );
}

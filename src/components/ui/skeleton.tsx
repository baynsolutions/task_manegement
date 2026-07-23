type SkeletonProps = {
  className?: string;
};

/** Pulse placeholder block — use for loading layouts. */
export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-md bg-line/80 ${className}`.trim()}
      aria-hidden
    />
  );
}

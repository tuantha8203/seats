/** Shimmering placeholder blocks shown while a page's data loads. */
export function Skeleton({
  bars = 1,
  className = '',
}: Readonly<{ bars?: number; className?: string }>) {
  return (
    <div
      className={`skeleton ${className}`.trim()}
      aria-busy="true"
      aria-live="polite"
    >
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} className="bar" />
      ))}
    </div>
  )
}

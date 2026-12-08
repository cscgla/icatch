/**
 * GazeRing — the circular "fill on gaze" indicator.
 *  progress: 0..1  (0 = empty ring, 1 = full ring)
 *
 * Only size / progress / color are needed; the rest let mockups match a
 * design exactly (ring radius, stroke, track colour, CSS sizing).
 */
export default function GazeRing({
  size = 24,
  progress = 0,
  color = "#2563eb", // blue-600
  fill,
  track = "#e2e8f0",
  strokeWidth = 2.5,
  radius,
  className,
}: {
  size?: number;
  progress?: number;
  color?: string;
  /** Alias for `color`. */
  fill?: string;
  track?: string;
  strokeWidth?: number;
  /** Defaults to the largest ring that fits `size`. */
  radius?: number;
  className?: string;
}) {
  const r = radius ?? (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  const mid = size / 2;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={className} aria-hidden>
      <circle cx={mid} cy={mid} r={r} fill="none" stroke={track} strokeWidth={strokeWidth} />
      {p > 0 && (
        <circle
          cx={mid}
          cy={mid}
          r={r}
          fill="none"
          stroke={fill ?? color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p)}
          transform={`rotate(-90 ${mid} ${mid})`}
        />
      )}
    </svg>
  );
}

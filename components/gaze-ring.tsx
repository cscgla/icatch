// Circular dwell-progress ring used throughout the iCatch UI.
// `progress` is 0–1: how much of the gaze hold has completed.

type GazeRingProps = {
  size?: number;
  radius?: number;
  strokeWidth?: number;
  progress: number;
  track?: string;
  fill?: string;
  className?: string;
};

export default function GazeRing({
  size = 28,
  radius = 11,
  strokeWidth = 3,
  progress,
  track = "#c7d6f7",
  fill = "#1d4ed8",
  className,
}: GazeRingProps) {
  const c = size / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = Math.max(0, Math.min(1, progress)) * circumference;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx={c} cy={c} r={radius} stroke={track} strokeWidth={strokeWidth} />
      {progress > 0 && (
        <circle
          cx={c}
          cy={c}
          r={radius}
          stroke={fill}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          transform={`rotate(-90 ${c} ${c})`}
        />
      )}
    </svg>
  );
}

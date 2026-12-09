/* The PayNow demo's first screen: shown on /paynow and as the preview on /demos. */

/* ------------------------------------------------------------------ */
/* Gaze ring (empty / filling / full)                                  */
/* ------------------------------------------------------------------ */

export function GazeRing({
  size = 24,
  progress = 0,
  color = "#2563eb",
}: {
  size?: number;
  progress?: number;
  color?: string;
}) {
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
      {p > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Phone: banking home tiles + icons                                   */
/* ------------------------------------------------------------------ */

const tiles = [
  {
    label: "Log In",
    progress: 0,
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
        <circle cx="8" cy="8" r="4" />
        <path strokeLinecap="round" d="m11 11 7 7M15 15l2-2M18 18l2-2" />
      </svg>
    ),
  },
  {
    label: "Digital Token",
    progress: 0,
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
        <rect x="6" y="3" width="12" height="18" rx="2" />
        <path strokeLinecap="round" d="M9 7h6M9 11h6M9 15h3" />
      </svg>
    ),
  },
  {
    label: "PayNow",
    progress: 0.7,
    active: true,
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 9h12l-3-3M20 15H8l3 3" />
      </svg>
    ),
  },
  {
    label: "Overseas Transfer",
    progress: 0,
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18" />
      </svg>
    ),
  },
  {
    label: "Scan & Pay",
    progress: 0,
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3" />
        <rect x="9" y="9" width="6" height="6" rx="1" />
      </svg>
    ),
  },
  {
    label: "Apply & More Services",
    progress: 0,
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 4h9l4 4v12H5z" />
        <path strokeLinecap="round" d="m15 12 3-3M8 14h5M8 17h4" />
      </svg>
    ),
  },
];

export function PhoneScreen() {
  return (
    <div className="flex h-full w-full flex-col bg-white text-slate-900">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="relative">
          <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-800" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9" />
          </svg>
          <span className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
            76
          </span>
        </div>
        <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-800" fill="none" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 5h16v11H8l-4 4V5Z" />
        </svg>
      </div>

      {/* Scam alert */}
      <div className="mx-4 rounded-xl border border-slate-200 p-3 text-xs leading-relaxed text-slate-700">
        <span className="font-bold">[Scam Alert] Online Shopping Scams:</span> Scam deals often look too
        good to be true. Never pay if a seller asks you to move the transaction outside the shopping
        platform. Verify the seller and stay on the platform.
      </div>

      {/* Balance banner */}
      <div className="relative flex h-28 items-center justify-between overflow-hidden bg-blue-50">
        <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="m9 6 6 6-6 6" />
        </svg>
        <div className="flex h-full items-end gap-1 py-4" aria-hidden>
          {[45, 60, 95, 95, 45, 70, 55, 80].map((h, i) => (
            <span key={i} className="w-3 rounded-t bg-blue-200" style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-sm text-slate-500">Look and hold to</span>
          <span className="text-lg font-extrabold text-slate-700">PEEK BALANCE</span>
        </div>
        <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="m15 6-6 6 6 6" />
        </svg>
      </div>

      {/* iCATCH tile grid */}
      <div className="px-4 py-3">
        <p className="mb-3 text-sm">
          <span className="font-bold text-blue-600">iCATCH</span>{" "}
          <span className="text-slate-500">Look at a target to select</span>
        </p>
        <div className="grid grid-cols-3 gap-3">
          {tiles.map((t) => (
            <div
              key={t.label}
              className={`relative flex h-24 flex-col items-center justify-center gap-2 rounded-2xl border px-2 text-center ${t.active ? "border-blue-600 ring-1 ring-blue-600" : "border-slate-200"
                }`}
            >
              <span className="absolute right-2 top-2">
                <GazeRing size={18} progress={t.progress ?? 0} />
              </span>
              <span>{t.icon}</span>
              <span className="text-xs font-semibold leading-tight">{t.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Back button pinned to the bottom */}
      <div className="border-t border-slate-100 p-3">
        <section
          className="flex h-12 w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-base font-bold text-slate-900 hover:bg-slate-50"
        >
          <GazeRing size={22} progress={0} />
          Back
        </section>
      </div>
    </div>
  );
}

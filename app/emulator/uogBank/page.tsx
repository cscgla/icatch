/**
 * BankingHome — the iCATCH mobile banking home screen shown inside a
 * phone frame (same style as the emulator).
 */
import GazeRing from "../../../components/gaze-ring";
import Notch from "../notch";

type Tile = {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  progress?: number;
};

/* ---- tile icons ---- */
const KeyIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <circle cx="8" cy="8" r="4" />
    <path strokeLinecap="round" d="m11 11 7 7M15 15l2-2M18 18l2-2" />
  </svg>
);
const TokenIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <rect x="6" y="3" width="12" height="18" rx="2" />
    <path strokeLinecap="round" d="M9 7h6M9 11h6M9 15h3" />
  </svg>
);
const PayNowIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 9h12l-3-3M20 15H8l3 3" />
  </svg>
);
const GlobeIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18" />
  </svg>
);
const ScanIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3" />
    <rect x="9" y="9" width="6" height="6" rx="1" />
  </svg>
);
const ApplyIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 4h9l4 4v12H5z" />
    <path strokeLinecap="round" d="m15 12 3-3M8 14h5M8 17h4" />
  </svg>
);

const tiles: Tile[] = [
  { label: "Log In", icon: KeyIcon, active: true, progress: 0.7 },
  { label: "Digital Token", icon: TokenIcon, progress: 0.05 },
  { label: "PayNow", icon: PayNowIcon, progress: 0.05 },
  { label: "Overseas Transfer", icon: GlobeIcon, progress: 0.05 },
  { label: "Scan & Pay", icon: ScanIcon, progress: 0.05 },
  { label: "Apply & More Services", icon: ApplyIcon, progress: 0.05 },
];

export default function BankingHome() {
  return (
    <PhoneFrame>
      <div className="flex h-full w-full flex-col overflow-y-auto bg-white text-slate-900">
        <Notch />
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 py-3">
          <div className="relative">
            <BellIcon />
            <span className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
              76
            </span>
          </div>
          <ChatIcon />
        </div>

        {/* Scam alert */}
        <div className="mx-4 rounded-xl border border-slate-200 p-3 text-xs leading-relaxed text-slate-700">
          <span className="font-bold">[Scam Alert] Online Shopping Scams:</span>{" "}
          Scam deals often look too good to be true. Never pay if a seller asks
          you to move the transaction outside the shopping platform. Verify the
          seller and stay on the platform.
        </div>

        {/* Balance banner */}
        <div className="relative mt-3 flex h-28 items-center justify-between overflow-hidden bg-blue-50 px-3">
          <Chevron dir="right" />
          <div className="flex h-full items-end gap-1 py-4" aria-hidden>
            {[45, 60, 95, 95, 45, 70, 55, 80].map((h, i) => (
              <span key={i} className="w-3 rounded-t bg-blue-200" style={{ height: `${h}%` }} />
            ))}
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-sm text-slate-500">Look and hold to</span>
            <span className="text-lg font-extrabold text-slate-700">PEEK BALANCE</span>
          </div>
          <Chevron dir="left" />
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
      </div>
    </PhoneFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Phone frame (same look as the emulator)                             */
/* ------------------------------------------------------------------ */
function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center p-4">
      <div className="relative h-[760px] w-[380px] overflow-hidden rounded-[3rem] border-[10px] border-black bg-black shadow-2xl">
        {/* Notch */}
        <div className="absolute left-1/2 top-0 z-10 h-6 w-32 -translate-x-1/2 rounded-b-2xl bg-black" />

        {/* Screen */}
        <div className="h-full w-full overflow-hidden rounded-[2.2rem] bg-white">
          {children}
        </div>

        {/* Home indicator */}
        <div className="absolute bottom-2 left-1/2 z-10 h-1 w-32 -translate-x-1/2 rounded-full bg-slate-300" />
      </div>
    </div>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-800" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9" />
    </svg>
  );
}
function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-800" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 5h16v11H8l-4 4V5Z" />
    </svg>
  );
}
function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d={dir === "right" ? "m9 6 6 6-6 6" : "m15 6-6 6 6 6"}
      />
    </svg>
  );
}
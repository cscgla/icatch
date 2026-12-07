// Static illustrations for the home page: product mockups that show how
// gaze selection looks on real screens. Placeholder copy is in [brackets].

import GazeRing from "@/components/gaze-ring";

/* ---------- Hero card: gaze ring filling inside a camera frame ---------- */
export function HeroGazeCard() {
  return (
    <div className="flex w-full max-w-[380px] flex-col items-center gap-4 rounded-[28px] border border-line bg-white px-8 py-10 shadow-[0_24px_48px_-24px_rgba(15,42,107,0.25)]">
      <div className="flex h-[156px] w-[200px] items-center justify-center rounded-[20px] border-2 border-ring bg-[#f7faff]">
        <svg width="160" height="120" viewBox="0 0 160 120" aria-hidden="true">
          <path
            d="M14 30V14h16M146 30V14h-16M14 90v16h16M146 90v16h-16"
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="80" cy="60" r="34" fill="none" stroke="#d6e2f8" strokeWidth="9" />
          <circle
            cx="80"
            cy="60"
            r="34"
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray="160 214"
            transform="rotate(-90 80 60)"
          />
          <circle cx="80" cy="60" r="16" fill="#fff" stroke="#d6e2f8" strokeWidth="2" />
          <circle cx="80" cy="60" r="6" fill="#1d4ed8" />
        </svg>
      </div>
      <p className="text-center text-lg font-bold">Hold gaze to fill the ring</p>
      <p className="text-center text-[15px] text-slate-600">No swipe or pinch required.</p>
    </div>
  );
}

/* ---------- Safe Pay Hold countdown ring ---------- */
export function SafePayRing() {
  return (
    <div className="flex flex-col items-center gap-3" aria-hidden="true">
      <div className="relative flex h-[180px] w-[180px] items-center justify-center">
        <svg width="180" height="180" viewBox="0 0 180 180" className="absolute inset-0">
          <circle cx="90" cy="90" r="72" fill="none" stroke="#1e3a7a" strokeWidth="14" />
          <circle
            cx="90"
            cy="90"
            r="72"
            fill="none"
            stroke="#7ea6f5"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray="330 453"
            transform="rotate(-90 90 90)"
          />
        </svg>
        <span className="font-mono text-4xl font-semibold">2.2s</span>
      </div>
      <span className="text-sm text-on-navy">Hold to confirm payment</span>
    </div>
  );
}

/* ---------- PayNow transfer phone ---------- */
function GazeOption({ label, progress = 0 }: { label: string; progress?: number }) {
  const active = progress > 0;
  return (
    <button
      type="button"
      className={`flex h-[52px] items-center gap-3 rounded-xl bg-white px-3.5 text-left text-[15px] font-semibold text-[#14213d] ${
        active ? "border-2 border-[#1f4fd8]" : "border border-[#c7d6f7]"
      }`}
    >
      <GazeRing progress={progress} fill="#1f4fd8" />
      {label}
    </button>
  );
}

export function PayNowPhone() {
  return (
    <div className="flex w-full max-w-[470px] shrink-0 items-center justify-center rounded-[32px] bg-[#e8eefb] px-4 py-[38px]">
      <div className="flex h-[844px] w-full max-w-[390px] flex-col overflow-hidden rounded-[48px] border-[10px] border-[#0b1b4a] bg-white">
        <div className="flex items-center justify-between border-b border-[#e3e7f0] px-5 pb-3.5 pt-[22px]">
          <span className="w-6" />
          <p className="text-base font-semibold text-[#14213d]">PayNow transfer</p>
          <button
            type="button"
            aria-label="Close"
            className="-my-2.5 -mr-2.5 flex h-11 w-11 items-center justify-center"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#14213d" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M3 3l12 12M15 3L3 15" />
            </svg>
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-[#e3e7f0] bg-[#f4f6fa] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-[#1f4fd8]" aria-hidden="true" />
            <span className="text-sm font-medium text-[#14213d]">Your account</span>
          </div>
          <span className="text-xs text-[#5b6478]">SGD</span>
        </div>

        <div className="flex items-center justify-between bg-[#f4f6fa] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#c9d3ec] text-[13px] font-semibold text-[#14213d]">
              RN
            </div>
            <div>
              <div className="text-sm font-medium text-[#14213d]">[Recipient name]</div>
              <div className="text-xs text-[#5b6478]">MOBILE, +65</div>
            </div>
          </div>
          <span className="rounded border border-[#6b3fa0] px-1.5 py-0.5 text-[11px] font-semibold text-[#6b3fa0]">
            PAYNOW
          </span>
        </div>

        <div className="flex flex-col gap-1 bg-[#14213d] px-5 py-4">
          <span className="text-xs text-[#b8c2db]">You send</span>
          <span className="text-[26px] font-bold text-white">S$[Amount]</span>
          <span className="mt-1.5 text-xs text-[#b8c2db]">Daily limit left S$[Limit]</span>
        </div>

        <div className="flex flex-col gap-2 px-5 pb-3 pt-4">
          <label htmlFor="mock-note" className="text-xs text-[#5b6478]">
            Add comments for recipient (optional)
          </label>
          <input
            id="mock-note"
            defaultValue="PayNow transfer"
            className="h-11 rounded-lg border border-[#c9d0e0] px-3 text-sm text-[#14213d]"
          />
        </div>

        <div className="mx-4 flex flex-col gap-2.5 rounded-2xl border border-[#c7d6f7] bg-[#eaf0fd] p-3.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold tracking-[0.04em] text-[#1f4fd8]">iCATCH</span>
            <span className="text-xs text-[#3d4a6b]">Look at a target to select</span>
          </div>
          <GazeOption label="Edit amount" progress={0.7} />
          <GazeOption label="Add comment" />
          <GazeOption label="Cancel" />
        </div>

        <div className="flex-1" />

        <div className="px-4 pb-5">
          <button
            type="button"
            className="flex h-16 w-full items-center justify-between rounded-2xl bg-navy px-5 text-[17px] font-bold text-white"
          >
            <span className="flex items-center gap-3.5">
              <GazeRing size={32} radius={12} strokeWidth={3.5} progress={0.6} track="#7e9bea" fill="#fff" />
              Hold to continue
            </span>
            <span className="text-sm font-semibold">2.2s</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Quick chips ---------- */
const chipBase = "flex min-h-16 items-center rounded-[18px] px-7 text-lg font-bold";

export function QuickChips() {
  return (
    <div className="flex flex-col gap-3.5 rounded-[32px] bg-mist px-6 py-12 sm:px-10">
      <div className="flex flex-wrap gap-3">
        <span className={`${chipBase} border-[1.5px] border-ring bg-white`}>Scan QR</span>
        <span className={`${chipBase} border-[1.5px] border-ring bg-white`}>Pay to mobile</span>
      </div>
      <div className="flex flex-wrap gap-3">
        <span className={`${chipBase} bg-brand text-white`}>Recent payees</span>
        <span className={`${chipBase} border-[1.5px] border-ring bg-white`}>Back</span>
      </div>
      <p className="mt-2 text-sm text-slate-600">
        Quick chips stay large and well spaced, so a small drift in gaze never picks the wrong one.
      </p>
    </div>
  );
}

/* ---------- Calibration grid ---------- */
export function CalibrationGrid() {
  return (
    <div id="calibrate" className="scroll-mt-24 rounded-[32px] bg-mist p-6 sm:p-10">
      <div className="grid h-[280px] grid-cols-3 rounded-[20px] border border-line bg-white" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="flex items-center justify-center">
            {i === 4 ? (
              <span className="h-[34px] w-[34px] rounded-full bg-brand shadow-[0_0_0_10px_#d6e2f8]" />
            ) : (
              <span className="h-[18px] w-[18px] rounded-full bg-dot" />
            )}
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-sm text-slate-600">
        Follow each dot with your eyes to calibrate.
      </p>
    </div>
  );
}

/* ---------- Forms phone ---------- */
const formButton =
  "min-h-11 rounded-xl border border-[#c9d6f2] bg-white px-4 text-sm font-bold text-slate-900";

export function FormPhone() {
  return (
    <div className="flex w-full justify-center rounded-[32px] bg-[#eaf0fb] px-6 py-12">
      <div className="flex w-[300px] flex-col gap-3 rounded-[36px] border-[6px] border-navy bg-white p-5">
        <div className="text-center text-[13px] text-slate-600">Update details</div>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-slate-600">Full name</span>
          <div className="rounded-xl border border-[#c9d6f2] p-3 text-sm font-bold">[Your name]</div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-slate-600">Address</span>
          <div className="flex items-center justify-between rounded-xl border-2 border-brand bg-[#f3f7ff] px-3 py-2.5 text-sm font-bold">
            <span>[Your address]</span>
            <GazeRing progress={0.58} track="#c9d6f2" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={formButton}>[Saved address 1]</button>
          <button type="button" className={formButton}>[Saved address 2]</button>
        </div>
        <div className="flex gap-2">
          <button type="button" className={`${formButton} min-h-12 px-5`}>Back</button>
          <button
            type="button"
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-navy text-sm font-bold text-white"
          >
            <GazeRing progress={0.29} track="rgba(255,255,255,.3)" fill="#fff" className="h-[22px] w-[22px]" />
            Hold to submit
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Social feed phone ---------- */
const feedActions = [
  { label: "Like", progress: 0.65, d: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" },
  { label: "Comment", progress: 0, d: "M4 5h16v11H9l-5 4z" },
  { label: "Share", progress: 0, d: "M12 3v12M7 8l5-5 5 5M5 14v6h14v-6" },
  { label: "Save", progress: 0, d: "M6 3h12v18l-6-4-6 4z" },
];

export function FeedPhone() {
  return (
    <div className="flex w-full justify-center rounded-[32px] bg-[#eaf0fb] px-6 py-12">
      <div className="flex w-[300px] flex-col gap-2 rounded-[36px] border-[6px] border-navy bg-white p-3">
        <div className="flex min-h-8 items-center justify-center rounded-xl border border-dashed border-[#c9d6f2] text-xs font-bold text-slate-600">
          Look here for the previous post
        </div>

        <div className="relative h-[400px] overflow-hidden rounded-[18px] bg-[#dbe6fa]">
          <div className="absolute left-2 top-2 flex items-center gap-2 rounded-full bg-white/90 py-1 pl-1 pr-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-[10px] font-bold text-white">
              [N]
            </div>
            <span className="text-xs font-bold">[Account name]</span>
          </div>
          <div className="absolute inset-x-0 top-[140px] text-center text-sm font-bold text-slate-600">
            [Video or photo]
          </div>
          <div className="absolute bottom-2.5 left-2 w-40 rounded-[14px] bg-white/90 px-2.5 py-2 text-xs leading-snug">
            <b>[Account name]</b>
            <br />
            <span className="text-slate-600">[Caption text goes here]</span>
          </div>

          <div className="absolute bottom-1.5 right-1.5 flex flex-col gap-1">
            {feedActions.map((a) => (
              <div key={a.label} className="flex flex-col items-center gap-0.5">
                <div className="relative flex h-14 w-14 items-center justify-center">
                  {a.progress > 0 && (
                    <GazeRing
                      size={56}
                      radius={26}
                      progress={a.progress}
                      track="#c9d6f2"
                      className="absolute inset-0"
                    />
                  )}
                  <button
                    type="button"
                    aria-label={a.label}
                    className={`flex h-[46px] w-[46px] items-center justify-center rounded-full bg-white ${
                      a.progress > 0 ? "border-2 border-brand" : "border border-[#c9d6f2]"
                    }`}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0b1f4d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={a.d} />
                    </svg>
                  </button>
                </div>
                <span className="rounded-lg bg-white/90 px-1.5 text-[11px] font-bold text-slate-900">
                  {a.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex min-h-11 items-center justify-center gap-2.5 rounded-xl border-2 border-brand bg-[#f3f7ff] text-[13px] font-bold text-navy">
          <GazeRing progress={0.58} track="#c9d6f2" className="h-6 w-6" />
          Look here for the next post
        </div>
      </div>
    </div>
  );
}

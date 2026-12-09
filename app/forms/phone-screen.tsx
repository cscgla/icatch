import Notch from "../emulator/notch";

/* The form demo's first screen: shown on /forms and as the preview on /demos. */

/* ------------------------------------------------------------------ */
/* Gaze ring (empty / filling / full)                                  */
/* ------------------------------------------------------------------ */

export function GazeRing({
  size = 24,
  progress = 0,
  color = "#1F4FD8",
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
/* Phone: the "Update details" form                                    */
/* ------------------------------------------------------------------ */

export function PhoneScreen() {
  return (
    <div className="flex h-full w-full flex-col bg-[#F4F7FF] text-[#0B1F4B]">
      <Notch />
      {/* Scrollable form */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        {/* Header card */}
        <div className="flex-none overflow-hidden rounded-2xl border border-[#C9D3EA] bg-white">
          <div className="h-1.5 bg-[#1F4FD8]" />
          <div className="px-3 py-2.5">
            <h1 className="text-xl font-bold">Update details</h1>
            <p className="mt-0.5 text-xs text-[#4B5563]">[Form description goes here]</p>
            <p className="mt-1 text-[11px] font-bold text-[#B42318]">* Required</p>
          </div>
        </div>

        {/* Active question: Full name */}
        <div className="flex-none rounded-2xl border-2 border-[#1F4FD8] bg-[#EAF0FF] p-3">
          <p className="text-[13px] font-bold">
            Full name <span className="text-[#B42318]">*</span>
          </p>
          <div className="mt-2 flex items-center justify-between gap-2 border-b-2 border-[#1F4FD8] pb-1.5 text-sm">
            <span className="text-[#4B5563]">[Your name]</span>
            <GazeRing size={22} progress={0} />
          </div>

          <div className="mt-3 flex flex-col gap-2">
            {/* Selected option */}
            <label className="flex min-h-11 items-center gap-3 rounded-xl border-2 border-[#1F4FD8] bg-white px-3 py-2 text-[13px] font-semibold">
              <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 border-[#1F4FD8]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1F4FD8]" />
              </span>
              [Saved name]
            </label>
            {/* Other option */}
            <label className="flex min-h-11 items-center gap-3 rounded-xl border border-[#C9D3EA] bg-white px-3 py-2 text-[13px] font-semibold">
              <span className="h-5 w-5 flex-none rounded-full border-2 border-[#4B5563]" />
              Type a different name
            </label>
          </div>
        </div>

        {/* Upcoming: Address */}
        <div className="flex-none rounded-2xl border border-[#C9D3EA] bg-white p-3">
          <p className="text-[13px] font-bold">
            Address <span className="text-[#B42318]">*</span>
          </p>
          <div className="mt-2 border-b-2 border-[#4B5563] pb-1.5 text-sm text-[#4B5563]">
            [Your address]
          </div>
        </div>

        {/* Upcoming: Mobile number */}
        <div className="flex-none rounded-2xl border border-[#C9D3EA] bg-white p-3">
          <p className="text-[13px] font-bold">
            Mobile number <span className="text-[#B42318]">*</span>
          </p>
          <div className="mt-2 border-b-2 border-[#4B5563] pb-1.5 text-sm text-[#4B5563]">
            [Your answer]
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="flex-none border-t border-[#C9D3EA] bg-[#F4F7FF] px-3 pb-3 pt-2.5">
        <div className="flex items-center gap-2.5 text-[11px] font-bold text-[#4B5563]">
          <span className="block h-1.5 flex-1 overflow-hidden rounded-full bg-[#C9D3EA]">
            <span className="block h-full w-1/3 bg-[#1F4FD8]" />
          </span>
          Question 1 of 3
        </div>
        <div className="mt-2.5 flex gap-2">
          <button className="h-12 w-20 flex-none rounded-xl border border-[#C9D3EA] bg-white text-sm font-bold hover:bg-[#EAF0FF]">
            Back
          </button>
          <button className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B1F4B] text-sm font-bold text-white">
            <GazeRing size={20} progress={0} color="#fff" />
            Hold to continue
          </button>
        </div>
      </div>
    </div>
  );
}

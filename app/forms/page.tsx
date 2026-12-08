import Link from "next/link";
import Notch from "../emulator/notch";

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

const steps = [
  { n: 1, title: "Full name", desc: "Pick a saved answer." },
  { n: 2, title: "Address", desc: "Choose from large saved options." },
  { n: 3, title: "Mobile number", desc: "Pick your saved number." },
  { n: 4, title: "Submit", desc: "Hold 2.2s to submit." },
];

/* ------------------------------------------------------------------ */
/* Gaze ring (empty / filling / full)                                  */
/* ------------------------------------------------------------------ */

function GazeRing({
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

function PhoneScreen() {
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

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function TryFormPage() {
  return (
    <div className="min-h-screen bg-[#eef2fb]">
      {/* Body */}
      <main className="mx-auto grid max-w-6xl items-start gap-8 px-6 py-8 lg:grid-cols-[1fr_auto_1fr]">
        {/* Left: breadcrumb + steps */}
        <section>
          <p className="text-sm text-slate-500">
            <Link href="/" className="hover:underline">Home</Link>{" "}
            / <span className="font-semibold text-[#0B1F4B]">Try a form</span>
          </p>
          <h1 className="mt-2 text-4xl font-extrabold leading-tight text-[#0B1F4B]">Try a form</h1>
          <p className="mt-3 max-w-[16rem] text-slate-500">
            Demo form only. Nothing is sent anywhere.
          </p>

          <ol className="mt-8 space-y-6">
            {steps.map((s) => (
              <li key={s.n} className="flex gap-4">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    s.n === 1 ? "bg-blue-600 text-white" : "border border-slate-300 text-slate-500"
                  }`}
                >
                  {s.n}
                </span>
                <span>
                  <span className="block font-bold text-[#0B1F4B]">{s.title}</span>
                  <span className="block text-sm text-slate-500">{s.desc}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Center: phone */}
        <section className="flex justify-center">
          <div className="h-[700px] w-[330px] overflow-hidden rounded-[2.75rem] border-[10px] border-[#0f1f3d] bg-white shadow-2xl">
            <div className="h-full overflow-y-auto">
              <PhoneScreen />
            </div>
          </div>
        </section>

        {/* Right: control panels */}
        <section className="space-y-6">
          {/* Controls */}
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-[#0B1F4B]">Controls</h2>
            <div className="mt-4 flex items-center gap-3">
              <span className="flex h-6 w-11 items-center rounded-full bg-blue-600 p-1">
                <span className="ml-auto h-4 w-4 rounded-full bg-white" />
              </span>
              <span className="font-semibold text-[#0B1F4B]">Gaze mode on</span>
            </div>
            <p className="mt-1 text-sm text-slate-500">Or use mouse and touch instead.</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Select dwell</dt>
                <dd className="font-bold text-[#0B1F4B]">1.5s</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Submit hold</dt>
                <dd className="font-bold text-[#0B1F4B]">2.2s</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Saved answers</dt>
                <dd className="font-bold text-[#0B1F4B]">3</dd>
              </div>
            </dl>
          </div>

          {/* How selecting works */}
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-[#0B1F4B]">How selecting works</h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex items-center gap-3">
                <GazeRing progress={0} /> Empty ring: waiting for your gaze
              </li>
              <li className="flex items-center gap-3">
                <GazeRing progress={0.6} /> Filling ring: keep looking to select
              </li>
              <li className="flex items-center gap-3">
                <GazeRing progress={1} /> Full ring: selected
              </li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
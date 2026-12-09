import Link from "next/link";
import EmulatorCta from "@/components/emulator-cta";
import Notch from "../emulator/notch";
import { GazeRing, PhoneScreen } from "./phone-screen";

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

const steps = [
  { n: 1, title: "Log in", desc: "Look at Log in until the ring fills." },
  { n: 2, title: "PayNow details", desc: "Check the recipient and amount." },
  { n: 3, title: "Edit amount", desc: "Pick digits with your eyes." },
  { n: 4, title: "Add comment", desc: "Choose a quick phrase." },
  { n: 5, title: "Send or cancel", desc: "Hold 2.2s to send, or cancel." },
];

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function PayNowPage() {
  return (
    <div className="min-h-screen bg-[#eef2fb]">
      {/* Body */}
      <main className="mx-auto grid max-w-6xl items-start gap-8 px-6 py-8 lg:grid-cols-[1fr_auto_1fr]">
        {/* Left: breadcrumb + steps */}
        <section>
          <p className="text-sm text-slate-500">
            <Link href="/" className="hover:underline">Home</Link> /{" "}
            <span className="text-slate-700">PayNow</span>
          </p>
          <h1 className="mt-2 text-4xl font-extrabold leading-tight text-slate-900">
            Try a PayNow transfer
          </h1>
          <p className="mt-3 max-w-[16rem] text-slate-500">
            Demo account only. No real money moves.
          </p>

          <ol className="mt-8 space-y-6">
            {steps.map((s) => (
              <li key={s.n} className="flex gap-4">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${s.n === 1 ? "bg-blue-600 text-white" : "border border-slate-300 text-slate-500"
                    }`}
                >
                  {s.n}
                </span>
                <span>
                  <span className="block font-bold text-slate-900">{s.title}</span>
                  <span className="block text-sm text-slate-500">{s.desc}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Center: phone */}
        <section className="flex justify-center">
          <div className="h-[680px] w-[340px] overflow-hidden rounded-[2.75rem] border-[6px] border-[#0f1f3d] bg-white shadow-2xl">
            <Notch />
            <div className="h-full overflow-y-auto">
              <PhoneScreen />
            </div>
          </div>
        </section>

        {/* Right: control panels */}
        <section className="space-y-6">
          {/* Controls */}
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Controls</h2>
            <div className="mt-4 flex items-center gap-3">
              <span className="flex h-6 w-11 items-center rounded-full bg-blue-600 p-1">
                <span className="ml-auto h-4 w-4 rounded-full bg-white" />
              </span>
              <span className="font-semibold text-slate-900">Gaze mode on</span>
            </div>
            <p className="mt-1 text-sm text-slate-500">Or use mouse and touch instead.</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Select dwell</dt>
                <dd className="font-bold text-slate-900">1.5s</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Send hold</dt>
                <dd className="font-bold text-slate-900">2.2s</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Calibration</dt>
                <dd className="font-bold text-slate-900">Done</dd>
              </div>
            </dl>
          </div>

          {/* How selecting works */}
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">How selecting works</h2>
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

          <EmulatorCta />
        </section>
      </main>
    </div>
  );
}
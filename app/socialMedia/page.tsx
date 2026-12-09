import Link from "next/link";
import EmulatorCta from "@/components/emulator-cta";
import { GazeRing, PhoneScreen } from "./phone-screen";

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

const steps = [
  { n: 1, title: "Browse", desc: "Look at the top or bottom edge." },
  { n: 2, title: "React", desc: "Like, comment, share or save." },
  { n: 3, title: "Comment", desc: "Choose a quick phrase." },
  { n: 4, title: "Send", desc: "Hold 2.2s to send." },
];

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function TrySocialMediaPage() {
  return (
    <div className="min-h-screen bg-[#eef2fb]">
      {/* Body */}
      <main className="mx-auto grid max-w-6xl items-start gap-8 px-6 py-8 lg:grid-cols-[1fr_auto_1fr]">
        {/* Left: breadcrumb + steps */}
        <section>
          <p className="text-sm text-slate-500">
            <Link href="/" className="hover:underline">
              Home
            </Link>{" "}
            / <span className="font-semibold text-[#0B1F4B]">Social Media</span>
          </p>
          <h1 className="mt-2 text-4xl font-extrabold leading-tight text-[#0B1F4B]">
            Try social media
          </h1>
          <p className="mt-3 max-w-[16rem] text-slate-500">
            Demo feed only. Nothing is posted.
          </p>

          <ol className="mt-8 space-y-6">
            {steps.map((s) => (
              <li key={s.n} className="flex gap-4">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    s.n === 1
                      ? "bg-blue-600 text-white"
                      : "border border-slate-300 text-slate-500"
                  }`}
                >
                  {s.n}
                </span>
                <span>
                  <span className="block font-bold text-[#0B1F4B]">
                    {s.title}
                  </span>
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
            <p className="mt-1 text-sm text-slate-500">
              Or use mouse and touch instead.
            </p>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Select dwell</dt>
                <dd className="font-bold text-[#0B1F4B]">1.5s</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Send hold</dt>
                <dd className="font-bold text-[#0B1F4B]">2.2s</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Edge scroll</dt>
                <dd className="font-bold text-[#0B1F4B]">On</dd>
              </div>
            </dl>
          </div>

          {/* How selecting works */}
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-[#0B1F4B]">
              How selecting works
            </h2>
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

import Link from "next/link";
import Image from "next/image";
import Notch from "../emulator/notch";

/* 👇 change this to your actual file in /public/images */
const POST_IMAGE = "/images/socialMedia.png";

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

/* ---- side-action icons ---- */
const HeartIcon = (
  <svg viewBox="-2 -2 28 28" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-7-4.3-9.3-8.3C1 9.5 2.5 6 6 6c2 0 3.2 1.2 4 2.3C10.8 7.2 12 6 14 6c3.5 0 5 3.5 3.3 6.7C19 16.7 12 21 12 21Z" />
  </svg>
);
const CommentIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 5h16v11H9l-5 4V5Z" />
  </svg>
);
const ShareIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L8 8m4-4 4 4M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
  </svg>
);
const SaveIcon = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 4h12v16l-6-4-6 4V4Z" />
  </svg>
);

function SideAction({
  label,
  icon,
  active = false,
}: {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-md">
        {active && (
          <span className="absolute inset-0 flex items-center justify-center">
            <GazeRing size={48} progress={0.7} color="#1F4FD8" />
          </span>
        )}
        <span className={active ? "text-[#1F4FD8]" : "text-[#0B1F4B]"}>{icon}</span>
      </span>
      <span className="rounded bg-white/90 px-1.5 text-xs font-semibold text-[#0B1F4B]">{label}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Phone: feed post                                                    */
/* ------------------------------------------------------------------ */

function PhoneScreen() {
  return (
    <div className="flex h-full w-full flex-col gap-3 bg-[#F4F7FF] text-[#0B1F4B]">
      <Notch />
      <div className="flex h-full flex-col gap-3 px-3 py-4">
        {/* Previous post nav */}
        <div className="flex-none rounded-2xl border border-[#C9D3EA] bg-white py-3 text-center text-sm font-bold">
          Look here for the previous post
        </div>

        {/* Post card */}
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-slate-200">
          <Image src={POST_IMAGE} alt="Post" fill className="object-cover" />

          {/* Account name (top-left) */}
          <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-white/95 py-1 pl-1 pr-3 shadow">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1F4B] text-[10px] font-bold text-white">
              NW
            </span>
            <span className="text-sm font-bold text-[#0B1F4B]">Nicholas Wong</span>
          </div>

          {/* Side actions */}
          <div className="absolute bottom-20 right-3 flex flex-col gap-4">
            <SideAction label="Like" icon={HeartIcon} active />
            <SideAction label="Comment" icon={CommentIcon} />
            <SideAction label="Share" icon={ShareIcon} />
            <SideAction label="Save" icon={SaveIcon} />
          </div>

          {/* Caption (bottom-left) */}
          <div className="absolute bottom-3 left-3 right-16 rounded-2xl bg-white/95 p-3 shadow">
            <p className="text-sm font-bold text-[#0B1F4B]">Ian</p>
            <p className="text-sm text-[#4B5563]">Nike</p>
          </div>
        </div>

        {/* Next post nav */}
        <div className="flex w-full flex-none items-center gap-2">
          <section
            aria-label="Back"
            className="relative flex h-12 w-12 flex-none items-center justify-center overflow-hidden rounded-2xl border border-[#C9D3EA] bg-white"
          >
            {/* left→right blue fill */}
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 bg-[#1F4FD8]"
            />
            <svg
              viewBox="0 0 24 24"
              className={`relative h-5 w-5 text-[#0B1F4B]`}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 6l-6 6 6 6" />
            </svg>
          </section>
          <div className="flex h-12 flex-1 items-center justify-center gap-3 rounded-2xl border border-[#1F4FD8] bg-white text-sm font-bold">
            <GazeRing size={22} progress={0.25} />
            Look here for the next post
          </div>
        </div>

      </div>
    </div>
  );
}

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
            <Link href="/" className="hover:underline">Home</Link>{" "}
            / <span className="font-semibold text-[#0B1F4B]">Try social media</span>
          </p>
          <h1 className="mt-2 text-4xl font-extrabold leading-tight text-[#0B1F4B]">Try social media</h1>
          <p className="mt-3 max-w-[16rem] text-slate-500">
            Demo feed only. Nothing is posted.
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

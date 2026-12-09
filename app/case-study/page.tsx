import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "iCATCH case study: Mdm Chen",
  description:
    "How a stroke survivor sends money to someone she loves, by looking and holding.",
};

// Data
const persona = [
  { title: "Independence", desc: "She waits for someone to be home, just to send her grandson a gift." },
  { title: "Privacy", desc: "Every payment she makes passes through her family’s hands." },
  { title: "Dignity", desc: "She is asked to trust others, when she should be the one choosing." },
];

const alternatives = [
  { option: "Stylus or precision pen", handsFree: false, gap: "Needs grip and hand control" },
  { option: "Larger buttons", handsFree: false, gap: "Still needs tapping" },
  { option: "Voice assistants", handsFree: true, gap: "May struggle with slurred speech; limited control inside apps" },
  { option: "iPhone Eye Tracking", handsFree: true, gap: "General-purpose dwell, not designed around payment safety" },
  { option: "iCATCH", handsFree: true, gap: "Built for payments: longer hold to send, large targets, saved answers", ours: true },
];

const pipeline = [
  { title: "1 · Capture", desc: "The phone’s webcam sees her face. Nothing is stored." },
  { title: "2 · Locate", desc: "Google MediaPipe finds the face and iris landmarks." },
  { title: "3 · Estimate", desc: "gazectl turns them into a gaze point, tuned to her eyes by a short calibration." },
  { title: "4 · Confirm", desc: "1.5s to select. A 2.2s hold to send. Cancel is always on screen." },
];

const voiceSteps = [
  { title: "Say who", desc: "Say the name, like “Pay Mum”." },
  { title: "Say how much", desc: "Say the amount. The PayNow details show on screen." },
  { title: "Say “Send”", desc: "Say “Cancel” to stop." },
];

const reasons = [
  { title: "No grip, no tapping", desc: "Your eyes choose and a hold confirms. The phone sits on a stand and your hands rest." },
  { title: "A hold you mean", desc: "Selecting takes 1.5 seconds. Sending takes a 2.2 second hold. Cancel stays on screen." },
  { title: "Honest about limits", desc: "If gaze is hard, speech-to-text takes over. Mouse and touch stay as a fallback." },
];

const settingsBar = [
  { label: "GAZE MODE", value: "On" },
  { label: "SELECT DWELL", value: "1.5s" },
  { label: "SEND HOLD", value: "2.2s" },
  { label: "CALIBRATION", value: "Done" },
];

const audiences = ["Stroke survivors", "Parkinson’s", "Arthritis", "Cerebral palsy", "Their caregivers"];

const results = [
  { value: "5", label: "testers so far" },
  { value: "5/5", label: "finished a PayNow transfer alone" },
  { value: "26s", label: "average time to send" },
  { value: "0", label: "accidental selections" },
];

const barriers = [
  {
    title: "They don’t know it exists",
    desc: "Recovery focuses on the body. Few survivors learn what tools are out there, or that their eyes could run a phone.",
  },
  { title: "It is not built for banking", desc: "General tools do not protect against an accidental payment." },
  { title: "Reliance on family", desc: "Many find it easier to ask someone else to do it than to try themselves." },
];

const risks = [
  { risk: "Gaze drifts", handling: "Recalibrate with a caregiver, larger targets, mouse and touch fallback" },
  { risk: "Glasses, lighting, head movement", handling: "Measured in the pilot" },
  { risk: "Visual field loss or neglect", handling: "Screened with the care team" },
];

const roadmap = [
  {
    title: "Pilot · one rehab centre",
    desc: "Aim: 20–30 stroke survivors with hand weakness. Measure completion, time, errors, fatigue and help needed.",
  },
  { title: "Integrate · one bank partner", desc: "Test the gaze kit in a sandbox, with security and accessibility review." },
  { title: "Expand · more people, more tasks", desc: "Parkinson’s, arthritis and cerebral palsy, then forms and other apps." },
];

// Shared building blocks
const sectionPad = "pt-12 md:pt-20 md:pb-6";
const lead = "text-base leading-relaxed text-slate-700 md:text-[19px]";
const tableWrap = "mt-6 overflow-hidden rounded-2xl border border-[#dce4f5] text-left md:mt-10 md:rounded-[20px]";

function Hl({ children }: { children: ReactNode }) {
  return <span className="text-brand">{children}</span>;
}

function H2({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2
      className={`mb-3 text-[28px] font-extrabold leading-[1.18] tracking-[-0.02em] md:mb-4 md:text-[40px] md:leading-[1.15] md:tracking-[-0.025em] ${className}`}
    >
      {children}
    </h2>
  );
}

/** Two copy-and-picture columns on wide screens; stacked on phones. */
function Row({ children, reverse = false }: { children: ReactNode; reverse?: boolean }) {
  return (
    <div
      className={`flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16 ${
        reverse ? "lg:[&>*:last-child]:-order-1" : ""
      }`}
    >
      {children}
    </div>
  );
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center justify-center rounded-3xl bg-[#eef3fe] p-5 md:rounded-[28px] md:p-8 ${className}`}>
      {children}
    </div>
  );
}

/** Ruled columns: a top rule over each item, one per row on phones. */
function Cols({
  items,
  className = "md:grid-cols-3",
  stacked = false,
}: {
  items: { title: string; desc: string; icon?: ReactNode }[];
  className?: string;
  /** One column at every width, set tighter (beside a picture). */
  stacked?: boolean;
}) {
  const spacing = stacked ? "mt-7 gap-5" : "mt-7 gap-5 md:mt-12 md:gap-10";
  return (
    <div className={`grid text-left ${spacing} ${stacked ? "" : className}`}>
      {items.map((it) => (
        <div key={it.title} className="border-t border-[#b8c7ee] pt-4 md:pt-5">
          {it.icon}
          <h3 className="mb-1.5 text-lg font-bold leading-snug md:mb-2 md:text-xl">{it.title}</h3>
          <p className="text-[15px] leading-relaxed text-slate-700 md:text-base">{it.desc}</p>
        </div>
      ))}
    </div>
  );
}

function Ring({ progress, label }: { progress: "empty" | "filling" | "full"; label: string }) {
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label={label} className="mb-2.5 h-11 w-11 md:mb-3 md:h-12 md:w-12">
      {progress === "full" ? (
        <>
          <circle cx="32" cy="32" r="29" fill="#1D4ED8" />
          <path d="M20 33l8 8 17-18" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="32" cy="32" r="26" fill="none" stroke="#C9D6F7" strokeWidth="7" />
          {progress === "filling" && (
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray="100 164"
              transform="rotate(-90 32 32)"
            />
          )}
        </>
      )}
    </svg>
  );
}

const lookHoldDone = [
  { title: "Look", desc: "Rest your eyes on the button you want.", icon: <Ring progress="empty" label="Empty ring" /> },
  { title: "Hold", desc: "The ring fills in 2.2 seconds.", icon: <Ring progress="filling" label="Filling ring" /> },
  {
    title: "Done",
    desc: "PayNow opens. No tapping. No swiping. Your hands stay resting.",
    icon: <Ring progress="full" label="Full ring" />,
  },
];

function VoiceCard() {
  return (
    <div className="w-full max-w-[280px] rounded-[22px] bg-white p-[22px] shadow-[0_8px_30px_rgba(11,31,75,0.12)] md:max-w-[320px] md:rounded-3xl md:p-7">
      <p className="text-xs font-bold text-slate-600 md:text-[13px]">HEARD</p>
      <p className="mt-1 text-[17px] font-bold md:text-lg">“Pay Mum fifty dollars”</p>
      <p className="mt-3.5 text-[13px] text-slate-600 md:mt-[18px] md:text-sm">To</p>
      <p className="text-lg font-bold md:text-xl">Mum</p>
      <p className="mt-2 text-[13px] text-slate-600 md:mt-2.5 md:text-sm">Amount</p>
      <p className="text-[32px] font-extrabold leading-tight md:text-4xl">$50</p>
      <div aria-hidden="true" className="mt-4 flex gap-2.5 md:mt-5">
        <span className="flex-1 rounded-[14px] border-2 border-brand p-3 text-center font-bold text-brand md:p-3.5">Cancel</span>
        <span className="flex-1 rounded-[14px] bg-brand p-3 text-center font-bold text-white md:p-3.5">Send</span>
      </div>
    </div>
  );
}

export default function CaseStudy() {
  return (
    <div className="min-h-screen bg-white text-navy">
      <main>
        <div className="mx-auto max-w-[1200px] px-5 sm:px-6">
          {/* Hero */}
          <section className="pt-7 md:pb-10 md:pt-14">
            <Row>
              <div>
                <h1 className="mb-3.5 text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] md:mb-5 md:text-[56px] md:leading-[1.08]">
                  What does sending money to <Hl>someone you love</Hl> look like?
                </h1>
                <p className={`${lead} max-w-[520px]`}>
                  It takes you ten seconds. For some people, it takes a family member.
                </p>
              </div>
              <Panel>
                <Image
                  src="/images/case-study-sent.webp"
                  alt="Mdm Chen smiling as her phone shows a $50 payment to Mum sent"
                  width={490}
                  height={330}
                  preload
                  sizes="(min-width: 1024px) 460px, 100vw"
                  className="w-full max-w-[460px] mix-blend-multiply"
                />
              </Panel>
            </Row>
          </section>

          {/* The problem */}
          <section className={`${sectionPad} text-center`}>
            <H2 className="mx-auto max-w-[720px]">
              29 strokes every day in Singapore. <Hl>It could be you.</Hl>
            </H2>
            <p className={`${lead} mx-auto max-w-[720px]`}>
              A stroke does not ask your age, your job or your plans. In one moment, the hand you
              text, sign and pay with can stop listening.
            </p>
            <p className="mx-auto mt-3.5 max-w-[720px] text-base font-bold leading-relaxed md:mt-4 md:text-[19px]">
              10,664 stroke episodes in 2023, up 59% in ten years.
            </p>
            <p className="mt-3.5 text-[13px] text-slate-600 md:mt-5 md:text-sm">
              Figures: Singapore Stroke Registry Annual Report 2023 (NRDO)
            </p>
          </section>

          {/* Persona */}
          <section className={sectionPad}>
            <Row reverse>
              <div>
                <H2>Meet Mdm Chen, grandmother and stroke survivor.</H2>
                <p className={lead}>
                  She knows exactly what she wants to do.{" "}
                  <span className="font-bold text-brand">Her hand will not do it.</span>
                </p>
              </div>
              <Panel className="p-4">
                <Image
                  src="/images/case-study-gift.webp"
                  alt="Mdm Chen holding a gift for her grandson"
                  width={240}
                  height={320}
                  sizes="300px"
                  className="w-full max-w-[220px] mix-blend-multiply md:max-w-[300px]"
                />
              </Panel>
            </Row>
            <Cols items={persona} />
          </section>

          {/* Alternatives */}
          <section className={`${sectionPad} text-center`}>
            <H2>
              <Hl>Why</Hl> not use what exists?
            </H2>
            <p className={`${lead} mx-auto max-w-[720px]`}>
              iPhone Eye Tracking is a strong tool. Our difference is the design of the task, not
              the eye tracking itself.
            </p>

            {/* Phones: a list */}
            <ul className={`${tableWrap} md:hidden`}>
              {alternatives.map((a) => (
                <li
                  key={a.option}
                  className={`border-t border-[#dce4f5] px-4 py-3.5 first:border-t-0 ${a.ours ? "bg-[#e3ebfd]" : ""}`}
                >
                  <div className="flex items-start justify-between gap-3 text-[15px] font-bold">
                    <span>{a.option}</span>
                    <span className="whitespace-nowrap rounded-full border border-[#c9d6f7] bg-[#eef3fe] px-2.5 py-0.5 text-xs font-bold">
                      Hands-free: {a.handsFree ? "Yes" : "No"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-normal text-slate-700">{a.gap}</p>
                </li>
              ))}
            </ul>

            {/* Wider screens: a table */}
            <div className={`${tableWrap} hidden md:block`}>
              <table className="w-full border-collapse text-base leading-normal">
                <thead>
                  <tr className="bg-[#eef3fe] text-sm tracking-[0.03em]">
                    <th className="px-5 py-4 text-left">OPTION</th>
                    <th className="px-5 py-4 text-left">HANDS-FREE?</th>
                    <th className="px-5 py-4 text-left">THE GAP</th>
                  </tr>
                </thead>
                <tbody>
                  {alternatives.map((a) => (
                    <tr
                      key={a.option}
                      className={`border-t border-[#dce4f5] align-top ${a.ours ? "bg-[#e3ebfd] font-semibold text-navy" : "text-slate-700"}`}
                    >
                      <td className="px-5 py-4 font-bold text-navy">{a.option}</td>
                      <td className="px-5 py-4">{a.handsFree ? "Yes" : "No"}</td>
                      <td className="px-5 py-4">{a.gap}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Look. Hold. Done. */}
          <section className={sectionPad}>
            <Row>
              <div>
                <H2>
                  Look. Hold. <Hl>Done.</Hl>
                </H2>
                <p className={lead}>
                  PayNow by eye, for stroke survivors with reduced hand control. The screen shows a
                  scam alert, “Look and hold to peek balance”, and large icons for Log In, Digital
                  Token, PayNow, Overseas Transfer, Scan &amp; Pay, and Apply &amp; More Services.
                </p>
              </div>
              <Panel>
                <Image
                  src="/images/case-study-stand.webp"
                  alt="Mdm Chen looking at a payment stand that shows a blue tick"
                  width={900}
                  height={777}
                  sizes="(min-width: 1024px) 440px, 100vw"
                  className="w-full max-w-[440px] mix-blend-multiply"
                />
              </Panel>
            </Row>
            <Cols items={lookHoldDone} />
          </section>

          {/* How it works */}
          <section className={`${sectionPad} text-center`}>
            <H2>
              The <Hl>AI</Hl> is the eyes.
            </H2>
            <p className={`${lead} mx-auto max-w-[720px]`}>
              A webcam reads where Mdm Chen is looking. Everything after that is built to keep her
              payment safe.
            </p>
            <Cols items={pipeline} className="md:grid-cols-2 lg:grid-cols-4" />
          </section>

          {/* Voice */}
          <section className={sectionPad}>
            <Row reverse>
              <div>
                <H2>
                  When gaze is hard, <Hl>pay by voice.</Hl>
                </H2>
                <p className={lead}>Your voice sends it, so no gaze is needed.</p>
                <div className="hidden lg:block">
                  <Cols items={voiceSteps} stacked />
                </div>
              </div>
              <Panel className="px-4 py-7 md:px-8 md:py-12">
                <VoiceCard />
              </Panel>
            </Row>
            <div className="lg:hidden">
              <Cols items={voiceSteps} />
            </div>
          </section>

          {/* Why it works */}
          <section className={sectionPad}>
            <Row>
              <div>
                <H2>
                  Why it works. <Hl>It asks nothing of the hand.</Hl>
                </H2>
                <Cols items={reasons} stacked />
              </div>
              <Panel className="p-4">
                <Image
                  src="/images/case-study-thumbs-up.webp"
                  alt="Mdm Chen giving a thumbs up"
                  width={800}
                  height={759}
                  sizes="300px"
                  className="w-full max-w-[200px] mix-blend-multiply md:max-w-[300px]"
                />
              </Panel>
            </Row>
            <dl className="mt-5 grid grid-cols-2 gap-4 rounded-[20px] bg-navy p-[22px] text-white md:mt-10 md:grid-cols-4 md:gap-5 md:p-7">
              {settingsBar.map((s) => (
                <div key={s.label}>
                  <dt className="text-xs font-bold text-[#d6e0f7] md:text-[13px]">{s.label}</dt>
                  <dd className="text-xl font-extrabold md:text-[22px]">{s.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Who it is for */}
          <section className={`${sectionPad} text-center`}>
            <H2>
              <Hl>Who</Hl> it is for.
            </H2>
            <p className={`${lead} mx-auto max-w-[720px]`}>
              Anyone whose hands can no longer do what their mind decides.
            </p>
            <ul className="mt-5 flex flex-wrap justify-center gap-x-1.5 gap-y-2 md:mt-7 md:gap-x-2">
              {audiences.map((a) => (
                <li
                  key={a}
                  className="rounded-full border border-[#c9d6f7] bg-[#eef3fe] px-3.5 py-2 text-sm font-bold md:px-[18px] md:py-2.5 md:text-[15px]"
                >
                  {a}
                </li>
              ))}
            </ul>
            <h3 className="mt-8 text-xl font-bold md:mt-12 md:text-[22px]">Early testing</h3>
            <dl className="mt-7 grid grid-cols-2 gap-4 text-left md:mt-6 md:gap-10 lg:grid-cols-4">
              {results.map((r) => (
                <div key={r.label} className="flex flex-col-reverse justify-end border-t border-[#b8c7ee] pt-4 md:pt-5">
                  <dt className="text-[15px] leading-relaxed text-slate-700 md:text-base">{r.label}</dt>
                  <dd className="mb-2 text-4xl font-extrabold leading-none tracking-[-0.02em] text-brand md:mb-2.5 md:text-5xl">
                    {r.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Barriers */}
          <section className={`${sectionPad} text-center`}>
            <H2>
              <Hl>Why</Hl> it hasn’t reached them yet.
            </H2>
            <Cols items={barriers} />
          </section>

          {/* Risks */}
          <section className={`${sectionPad} text-center`}>
            <H2>
              We know <Hl>where</Hl> it can fail.
            </H2>

            <ul className={`${tableWrap} md:hidden`}>
              {risks.map((r) => (
                <li key={r.risk} className="border-t border-[#dce4f5] px-4 py-3.5 first:border-t-0">
                  <p className="text-[15px] font-bold">{r.risk}</p>
                  <p className="mt-1 text-sm leading-normal text-slate-700">{r.handling}</p>
                </li>
              ))}
            </ul>

            <div className={`${tableWrap} hidden md:block`}>
              <table className="w-full border-collapse text-base leading-normal">
                <thead>
                  <tr className="bg-[#eef3fe] text-sm tracking-[0.03em]">
                    <th className="px-5 py-4 text-left">RISK</th>
                    <th className="px-5 py-4 text-left">HOW WE HANDLE IT</th>
                  </tr>
                </thead>
                <tbody>
                  {risks.map((r) => (
                    <tr key={r.risk} className="border-t border-[#dce4f5] align-top text-slate-700">
                      <td className="px-5 py-4 font-bold text-navy">{r.risk}</td>
                      <td className="px-5 py-4">{r.handling}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3.5 text-sm font-semibold md:mt-5">Privacy: no eye data is stored.</p>
          </section>

          {/* Roadmap */}
          <section className={`${sectionPad} text-center`}>
            <H2>
              Feasible today. <Hl>Bigger tomorrow.</Hl>
            </H2>
            <Cols items={roadmap} />
            <p className="mt-7 rounded-[20px] bg-navy p-[22px] text-left text-xl font-extrabold leading-[1.35] text-white md:mt-12 md:p-9 md:text-[26px] md:leading-[1.3]">
              <span className="block max-w-[800px]">
                Our ask: introduce us to a rehab centre and a bank, plus mentorship on partnerships.
              </span>
            </p>
          </section>
        </div>

        {/* Closing call to action */}
        <section className="mt-12 bg-[#eef3fe] px-5 py-12 text-center md:mt-[72px] md:py-[88px]">
          <h2 className="mx-auto mb-3 max-w-[760px] text-[32px] font-extrabold leading-[1.15] tracking-[-0.02em] md:mb-4 md:text-5xl md:tracking-[-0.025em]">
            She looks. She holds. <Hl>She pays.</Hl>
          </h2>
          <p className={`${lead} mb-6 md:mb-8`}>Mdm Chen’s hands rest. Someday we might need to.</p>
          <Link
            href="/emulator"
            className="inline-flex min-h-[48px] items-center rounded-full border-2 border-brand bg-brand px-6 text-base font-bold text-white transition-colors hover:border-navy hover:bg-navy"
          >
            Try the emulator
          </Link>
        </section>
      </main>
    </div>
  );
}

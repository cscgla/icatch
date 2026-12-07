import Link from "next/link";
import type { ReactNode } from "react";
import Nav from "@/components/nav";
import Footer from "@/components/footer";
import {
  CalibrationGrid,
  FeedPhone,
  FormPhone,
  HeroGazeCard,
  PayNowPhone,
  QuickChips,
  SafePayRing,
} from "@/components/home-mockups";

// Data
const stats = [
  { value: "10,664", title: "Strokes in 2023", desc: "Stroke episodes recorded in Singapore." },
  { value: "+59%", title: "In 10 years", desc: "More stroke episodes than in 2013." },
  { value: "29", title: "Every day", desc: "Average strokes per day in 2023." },
];

const chartBars = [
  { year: "2013", value: 6720 },
  { year: "2023", value: 10664 },
];
const chartMax = 10664;

const everydayTasks: { title: string; desc: string; icon: ReactNode }[] = [
  {
    title: "Pay with PayNow",
    desc: "Scan QR codes and send mobile transfers just by looking.",
    icon: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 14h3v3M21 14v.01M14 21h7v-4" />
      </>
    ),
  },
  {
    title: "Select with a steady gaze",
    desc: "A ring fills as you look, so you always know what is about to be chosen.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" stroke="#b7cbf0" />
        <path d="M12 3a9 9 0 0 1 8.5 12" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  },
  {
    title: "No swipe or pinch",
    desc: "Every action works without gripping, tapping or swiping the screen.",
    icon: (
      <>
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M4 4l16 16" stroke="#b7cbf0" />
      </>
    ),
  },
  {
    title: "Large targets, quick chips",
    desc: "Big buttons and shortcut chips cut fatigue during daily tasks.",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="7" rx="2" />
        <rect x="3" y="14" width="8" height="6" rx="2" />
        <rect x="13" y="14" width="8" height="6" rx="2" />
      </>
    ),
  },
];

// Shared building blocks
function SectionHeading({ title, desc, eyebrow }: { title: string; desc: string; eyebrow?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {eyebrow && (
        <p className="text-[13px] font-bold tracking-[0.08em] text-brand">{eyebrow}</p>
      )}
      <h2 className="text-[32px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[44px]">
        {title}
      </h2>
      <p className="max-w-[600px] text-lg text-slate-600">{desc}</p>
    </div>
  );
}

function FeatureCopy({
  title,
  desc,
  href,
  cta,
}: {
  title: string;
  desc: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 basis-[380px] flex-col gap-4">
      <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.025em] sm:text-[40px]">
        {title}
      </h2>
      <p className="text-lg leading-relaxed text-slate-600">{desc}</p>
      <Link href={href} className="text-xl font-bold text-brand hover:text-brand-dark">
        {cta} →
      </Link>
    </div>
  );
}

const primaryButton =
  "flex items-center rounded-[14px] bg-brand font-bold text-white transition-colors hover:bg-brand-dark";

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-ink">
      <Nav />
      <main>
        {/* Hero */}
        <section id="top" className="bg-mist">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-14 px-6 py-16 md:pb-[104px] md:pt-24">
            <div className="flex min-w-0 flex-1 basis-[560px] flex-col gap-7">
              <h1 className="text-[40px] font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-[64px]">
                Control your phone with your eyes for{" "}
                <span className="mt-2 inline-block rounded-2xl border-2 border-ring bg-white px-[22px] py-0.5 align-middle font-mono text-[30px] font-semibold tracking-normal text-brand sm:text-5xl">
                  Stroke Survivors
                </span>
              </h1>
              <p className="max-w-[560px] text-xl leading-relaxed text-slate-700">
                Look to select with clear feedback—built for independent PayNow
                payments and daily tasks.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/paynow" className={`${primaryButton} min-h-14 px-7 text-[17px]`}>
                  Get Started
                </Link>
                <Link
                  href="#how"
                  className="flex min-h-14 items-center rounded-[14px] border-[1.5px] border-slate-400 bg-white px-7 text-[17px] font-bold text-ink transition-colors hover:bg-haze"
                >
                  Read more
                </Link>
              </div>
            </div>
            <div className="flex flex-[0_1_380px] justify-center">
              <HeroGazeCard />
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="px-6 py-20 md:py-28">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-12">
            <div className="flex flex-col items-center gap-3 text-center">
              <h2 className="text-[32px] font-extrabold leading-tight sm:text-[40px]">
                More people are having strokes
              </h2>
              <p className="text-xl text-slate-600">
                A stroke can leave hands weak or unsteady, making banking apps hard to use.
              </p>
            </div>

            <dl className="grid border-y border-line sm:grid-cols-3">
              {stats.map((s, i) => (
                <div
                  key={s.value}
                  className={`flex flex-col items-center gap-2 px-8 py-10 text-center ${
                    i > 0 ? "border-t border-line sm:border-l sm:border-t-0" : ""
                  }`}
                >
                  <dd className="order-first text-[56px] font-extrabold leading-none text-brand">
                    {s.value}
                  </dd>
                  <dt className="text-xl font-bold">{s.title}</dt>
                  <dd className="text-[17px] text-slate-600">{s.desc}</dd>
                </div>
              ))}
            </dl>

            <figure className="flex flex-col items-center gap-4">
              <figcaption className="text-xl font-bold">Stroke episodes in Singapore</figcaption>
              <div
                role="img"
                aria-label="Bar chart: stroke episodes rose from 6,720 in 2013 to 10,664 in 2023"
                className="flex h-[254px] w-full max-w-[560px] items-end justify-center gap-16 border-b-2 border-slate-300"
              >
                {chartBars.map((b, i) => (
                  <div key={b.year} className="flex flex-col items-center gap-2">
                    <div className="text-2xl font-extrabold">{b.value.toLocaleString("en-SG")}</div>
                    <div
                      className={`w-[120px] rounded-t-lg ${i === chartBars.length - 1 ? "bg-brand" : "bg-[#93b4f5]"}`}
                      style={{ height: Math.round((b.value / chartMax) * 200) }}
                    />
                  </div>
                ))}
              </div>
              <div aria-hidden="true" className="flex justify-center gap-16 text-lg font-semibold text-slate-600">
                {chartBars.map((b) => (
                  <div key={b.year} className="w-[120px] text-center">
                    {b.year}
                  </div>
                ))}
              </div>
            </figure>
          </div>
        </section>

        {/* Safe Pay Hold */}
        <section id="safety" className="scroll-mt-24 px-6">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-10 rounded-[32px] bg-navy p-8 text-white sm:p-14">
            <div className="flex min-w-0 flex-1 basis-[520px] flex-col items-start gap-5">
              <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.025em] sm:text-[40px]">
                Pay with confidence using Safe Pay Hold
              </h2>
              <p className="max-w-[520px] text-lg leading-relaxed text-on-navy">
                The final payment step needs a longer gaze hold, so a passing
                glance never sends money by mistake.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/paynow"
                  className="flex min-h-[52px] items-center rounded-[14px] bg-sun px-6 text-base font-bold text-[#3b2a00] transition-colors hover:bg-[#fcd34d]"
                >
                  Try PayNow
                </Link>
                <Link
                  href="#how"
                  className="flex min-h-[52px] items-center rounded-[14px] border-[1.5px] border-[#6b83b8] px-6 text-base font-bold text-white transition-colors hover:bg-navy-line"
                >
                  See how it works
                </Link>
              </div>
            </div>
            <SafePayRing />
          </div>
        </section>

        {/* Everyday tasks */}
        <section id="how" className="scroll-mt-24 px-6 pt-20 md:pt-28">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-12">
            <SectionHeading
              title="Made for everyday tasks"
              desc="Everything works hands-free, at a pace that suits you."
            />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {everydayTasks.map((t) => (
                <div key={t.title} className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-7">
                  <div className="flex h-[140px] items-center justify-center rounded-2xl bg-mist">
                    <svg
                      width="56"
                      height="56"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#1d4ed8"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {t.icon}
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold">{t.title}</h3>
                  <p className="text-base text-slate-600">{t.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PayNow features */}
        <section id="paynow" className="scroll-mt-24 px-6 pt-20 md:pt-28">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-24">
            <div className="flex flex-wrap items-center gap-14">
              <FeatureCopy
                title="Pay safely with a longer hold"
                desc="Browsing uses a quick dwell. The final Pay button asks for a longer, steady look, and the ring shows exactly how close you are to sending."
                href="/paynow"
                cta="Try a PayNow transfer"
              />
              <PayNowPhone />
            </div>

            <div className="flex flex-wrap-reverse items-center gap-14">
              <div className="min-w-0 flex-1 basis-[440px]">
                <QuickChips />
              </div>
              <FeatureCopy
                title="Handle payments on your own"
                desc="Complete QR and mobile transfers without waiting for a caregiver to tap through each screen for you."
                href="/paynow"
                cta="Explore PayNow with iCatch"
              />
            </div>

            <div className="flex flex-wrap items-center gap-14">
              <FeatureCopy
                title="Steady control with low hand strength"
                desc="A short calibration tunes iCatch to your eyes, so you can rest your hands and arms while you use your phone."
                href="/settings"
                cta="Calibrate now"
              />
              <div className="min-w-0 flex-1 basis-[440px]">
                <CalibrationGrid />
              </div>
            </div>
          </div>
        </section>

        {/* More than payments */}
        <section className="px-6 py-20 md:py-24">
          <div className="mx-auto flex max-w-[1120px] flex-col gap-20">
            <SectionHeading
              eyebrow="DAILY TASKS"
              title="More than payments"
              desc="Fill in forms and keep up with family and friends, using the same steady gaze and the same large targets."
            />

            <div className="flex flex-wrap items-center gap-16">
              <div className="min-w-0 flex-1 basis-[440px]">
                <FormPhone />
              </div>
              <FeatureCopy
                title="Fill in forms without typing"
                desc="Look at a field to open it, then pick from large saved answers like your address or mobile number. Nothing is sent until you hold the final button."
                href="/forms"
                cta="Try a form"
              />
            </div>

            <div className="flex flex-wrap-reverse items-center gap-16">
              <FeatureCopy
                title="Swipe through posts with your eyes"
                desc="Look at the bottom edge for the next post and the top edge to go back, like a full-screen feed with no swiping. Like, comment and share with large buttons that fill as you look. Sending a comment still needs the longer hold."
                href="/socialMedia"
                cta="Try social media"
              />
              <div className="min-w-0 flex-1 basis-[440px]">
                <FeedPhone />
              </div>
            </div>
          </div>
        </section>

        {/* Get started + audiences */}
        <section className="px-6 pb-24">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-6">
            <div className="flex flex-wrap items-stretch overflow-hidden rounded-[32px] border border-line bg-haze">
              <div className="flex min-w-0 flex-1 basis-[460px] flex-col items-start justify-center gap-[18px] p-8 sm:p-14">
                <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.025em] sm:text-[40px]">
                  New to iCatch?
                </h2>
                <p className="max-w-[460px] text-lg leading-relaxed text-slate-600">
                  Calibrate your gaze in a few steps, then try your first PayNow transfer.
                </p>
                <Link href="#calibrate" className={`${primaryButton} min-h-[52px] px-6 text-base`}>
                  Get started
                </Link>
              </div>
              {/* TODO: replace with the onboarding photo from the design (<Image />) */}
              <div
                className="flex min-h-[300px] flex-1 basis-[400px] items-center justify-center bg-mist text-sm font-medium text-slate-500 md:max-w-[572px]"
                aria-hidden="true"
              >
                Onboarding photo
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div id="caregivers" className="flex scroll-mt-24 flex-col gap-3.5 rounded-[28px] border border-line bg-white p-8 sm:p-10">
                <h3 className="text-[26px] font-extrabold tracking-[-0.02em]">
                  Supporting a stroke survivor?
                </h3>
                <p className="text-[17px] text-slate-600">
                  Help them set up iCatch, then step back while they pay and message on their own.
                </p>
                <Link href="/settings" className="text-xl font-bold text-brand hover:text-brand-dark">
                  Set up iCatch for someone →
                </Link>
              </div>
              <div id="clinicians" className="flex scroll-mt-24 flex-col gap-3.5 rounded-[28px] border border-line bg-white p-8 sm:p-10">
                <h3 className="text-[26px] font-extrabold tracking-[-0.02em]">Working with patients?</h3>
                <p className="text-[17px] text-slate-600">
                  Recommend iCatch to people whose hand or arm strength makes touchscreens tiring.
                </p>
                <Link href="#help" className="text-xl font-bold text-brand hover:text-brand-dark">
                  Information for clinicians →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

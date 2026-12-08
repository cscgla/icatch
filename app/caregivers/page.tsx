import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import Nav from "@/components/nav";
import Footer from "@/components/footer";
import { SafePayRing } from "@/components/home-mockups";
import { HeroLead, HeroTitle, PhotoHero, heroButton } from "@/components/hero";
import SetupChecklistCard from "@/components/setup-checklist";

export const metadata: Metadata = {
  title: "iCatch for caregivers",
  description: "Set up iCatch for a stroke survivor in your care.",
};

// Data
const setupSteps = [
  {
    title: "Place the phone",
    desc: "Put the phone on a stand at eye level, about an arm's length away, so their head can stay relaxed.",
  },
  {
    title: "Calibrate together",
    desc: "Sit beside them while they follow each dot. Calibrate again if the lighting or their seat changes.",
  },
  {
    title: "Tune the settings",
    desc: "Slow the dwell or enlarge targets until every selection feels easy, not rushed.",
  },
  {
    title: "Try a first task",
    desc: "Start with a small PayNow transfer to someone they know. Then let them take the lead.",
  },
];

const settings: { title: string; desc: string; icon: ReactNode }[] = [
  {
    title: "Dwell time",
    desc: "Make the ring fill faster or slower to match their pace.",
    icon: (
      <>
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2.5M9 2h6" />
      </>
    ),
  },
  {
    title: "Target size",
    desc: "Enlarge buttons and chips so a small drift in gaze still lands.",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="7" rx="2" />
        <rect x="3" y="14" width="8" height="6" rx="2" />
        <rect x="13" y="14" width="8" height="6" rx="2" />
      </>
    ),
  },
  {
    title: "Saved answers",
    desc: "Add their address and mobile number so forms need no typing.",
    icon: (
      <>
        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
        <circle cx="12" cy="9.5" r="2.5" />
      </>
    ),
  },
  {
    title: "Saved payees",
    desc: "Add the people they pay often, so transfers start in one look.",
    icon: (
      <>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" />
        <circle cx="17.5" cy="9" r="2.5" />
        <path d="M17 13.5c2.4.2 4 1.8 4.5 4.5" />
      </>
    ),
  },
];

const signs = [
  "Small buttons are hard to tap",
  "Swiping or pinching tires their hand",
  "They ask you to make payments for them",
  "They can hold their gaze steady on a target",
];

const clinicianCards: { title: string; desc: string; link?: { label: string; href: string } }[] = [
  {
    title: "Who it may suit",
    desc: "Patients with upper-limb weakness, tremor or limited dexterity after a stroke, or from conditions such as arthritis.",
  },
  {
    title: "What patients need",
    desc: "A phone stand and a supported phone: [SUPPORTED DEVICES]. A short calibration is done at first use.",
  },
  {
    title: "Clinician guide",
    desc: "A one-page summary to share with patients and their families.",
    link: { label: "Download the guide", href: "#help" },
  },
];

// Shared building blocks
function SectionHeading({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center gap-2.5 text-center sm:gap-3">
      <h2 className="text-[30px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[44px] sm:tracking-[-0.03em]">
        {title}
      </h2>
      <p className="max-w-[620px] text-[17px] text-slate-600 sm:text-lg">{desc}</p>
    </div>
  );
}

const primaryButton =
  "flex min-h-[52px] items-center justify-center rounded-[14px] bg-brand px-6 text-base font-bold text-white transition-colors hover:bg-brand-dark";

export default function Caregivers() {
  return (
    <div className="min-h-screen bg-white text-ink">
      <Nav active="caregivers" />
      <main>
        <PhotoHero
          image="/images/hero-caregivers.jpg"
          alt="A carer leans in to talk with an older woman in a wheelchair while a man beside them looks on, at a table covered in colouring sheets"
          photoHeight="h-[300px]"
          card={<SetupChecklistCard />}
          copy={
            <>
              <p className="text-[15px] font-bold text-brand md:text-[17px] md:text-white">
                For caregivers and clinicians
              </p>
              <HeroTitle>Help them do more on their own</HeroTitle>
              <HeroLead>
                Set up iCATCH for a stroke survivor in your care, then step back
                while they pay, fill in forms and keep in touch by looking.
              </HeroLead>
              <Link href="#setup" className={`${heroButton} text-[17px] md:text-lg`}>
                Set up iCATCH for someone →
              </Link>
              <Link
                href="#clinicians"
                className="self-center p-3 text-base font-bold text-brand hover:text-brand-dark md:self-auto md:px-0 md:text-white md:underline md:hover:text-white"
              >
                Information for clinicians
              </Link>
            </>
          }
        />

        {/* Setup steps */}
        <section id="setup" className="scroll-mt-24 px-4 pt-16 sm:px-6 md:pt-28">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-8 sm:gap-12">
            <SectionHeading
              title="Set up iCatch for someone"
              desc="Do these four steps together the first time. After that, they can use iCatch on their own."
            />
            <ol className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
              {setupSteps.map((s, i) => (
                <li
                  key={s.title}
                  className="flex gap-4 rounded-[20px] border border-line bg-white p-5 sm:flex-col sm:rounded-3xl sm:p-7"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-mist font-mono text-xl font-semibold text-brand sm:h-[52px] sm:w-[52px] sm:rounded-2xl sm:text-[22px]"
                  >
                    {i + 1}
                  </span>
                  <div className="flex flex-col gap-1.5 sm:gap-4">
                    <h3 className="text-[19px] font-bold sm:text-xl">{s.title}</h3>
                    <p className="text-base text-slate-600">{s.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Safe Pay Hold */}
        <section id="safety" className="scroll-mt-24 px-4 pt-16 sm:px-6 md:pt-28">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-7 rounded-3xl bg-navy px-6 py-8 text-white sm:gap-10 sm:rounded-[32px] sm:p-14">
            <div className="flex min-w-0 flex-1 basis-[520px] flex-col items-start gap-4 sm:gap-5">
              <h2 className="text-[30px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[40px] sm:tracking-[-0.025em]">
                Safe Pay Hold protects their money
              </h2>
              <p className="max-w-[520px] text-[17px] leading-relaxed text-on-navy sm:text-lg">
                Every payment needs a longer gaze hold on the final step, so a
                passing glance can&apos;t send money by mistake—even when you&apos;re
                not in the room.
              </p>
              <div className="flex flex-col gap-2.5 self-stretch sm:flex-row sm:flex-wrap sm:gap-3 sm:self-auto">
                <Link
                  href="/#safety"
                  className="flex min-h-[52px] items-center justify-center rounded-[14px] bg-sun px-6 text-base font-bold text-[#3b2a00] transition-colors hover:bg-[#fcd34d]"
                >
                  See how it works
                </Link>
                <Link
                  href="#settings"
                  className="flex min-h-[52px] items-center justify-center rounded-[14px] border-[1.5px] border-[#6b83b8] px-6 text-base font-bold text-white transition-colors hover:bg-navy-line"
                >
                  Safety settings
                </Link>
              </div>
            </div>
            <div className="flex w-full justify-center sm:w-auto">
              <SafePayRing />
            </div>
          </div>
        </section>

        {/* What you can set up */}
        <section id="settings" className="scroll-mt-24 px-4 pt-16 sm:px-6 md:pt-28">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-8 sm:gap-12">
            <SectionHeading
              title="Set it up the way they need"
              desc="A few settings make the biggest difference to comfort and confidence."
            />
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
              {settings.map((s) => (
                <div key={s.title} className="flex flex-col gap-3 rounded-[20px] border border-line bg-white p-5 sm:gap-4 sm:rounded-3xl sm:p-7">
                  <div className="flex h-[120px] items-center justify-center rounded-[14px] bg-mist sm:h-[140px] sm:rounded-2xl">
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
                      {s.icon}
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold">{s.title}</h3>
                  <p className="text-base text-slate-600">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Is iCatch right for them? */}
        <section className="px-4 pt-16 sm:px-6 md:pt-28">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-6 sm:gap-14">
            <div className="flex min-w-0 flex-1 basis-[440px] flex-col gap-3 sm:gap-4">
              <h2 className="text-[30px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[40px] sm:tracking-[-0.025em]">
                Is iCatch right for them?
              </h2>
              <p className="text-[17px] leading-relaxed text-slate-600 sm:text-lg">
                iCatch may help if a stroke has left their hands weak or unsteady,
                and touchscreens have become tiring or frustrating.
              </p>
              <Link href="#clinicians" className="text-lg font-bold text-brand hover:text-brand-dark sm:text-xl">
                Ask their care team →
              </Link>
            </div>
            <ul className="flex min-w-0 flex-1 basis-[440px] flex-col gap-3 rounded-3xl bg-mist p-5 sm:rounded-[32px] sm:p-10">
              {signs.map((s) => (
                <li
                  key={s}
                  className="flex items-center gap-3.5 rounded-2xl border border-line bg-white px-[18px] py-4 text-base font-semibold sm:text-[17px]"
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#1d4ed8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0"
                    aria-hidden="true"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Clinicians */}
        <section id="clinicians" className="scroll-mt-24 px-4 pt-16 sm:px-6 md:pt-28">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-7 rounded-3xl border border-line bg-haze px-5 py-8 sm:gap-10 sm:rounded-[32px] sm:px-14 sm:py-16">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="flex min-w-0 flex-1 basis-[520px] flex-col gap-3">
                <p className="text-sm font-bold tracking-[0.08em] text-brand">FOR CLINICIANS</p>
                <h2 className="text-[30px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[40px] sm:tracking-[-0.025em]">
                  Information for clinicians
                </h2>
                <p className="max-w-[560px] text-[17px] leading-relaxed text-slate-600 sm:text-lg">
                  Recommend iCatch to people whose hand or arm strength makes touchscreens tiring.
                </p>
              </div>
              <Link href="#help" className={`${primaryButton} w-full sm:w-auto`}>
                Contact our team
              </Link>
            </div>
            <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
              {clinicianCards.map((c) => (
                <div key={c.title} className="flex flex-col gap-3 rounded-[20px] border border-line bg-white p-6 sm:rounded-3xl sm:p-8">
                  <h3 className="text-xl font-extrabold tracking-[-0.01em] sm:text-[22px]">{c.title}</h3>
                  <p className="text-base text-slate-600">{c.desc}</p>
                  {c.link && (
                    <Link href={c.link.href} className="text-lg font-bold text-brand hover:text-brand-dark">
                      {c.link.label} →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Get started */}
        <section className="px-4 py-16 sm:px-6 md:py-28">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-stretch overflow-hidden rounded-3xl border border-line bg-haze sm:rounded-[32px]">
            <div className="flex min-w-0 flex-1 basis-[460px] flex-col items-start justify-center gap-3.5 px-6 py-8 sm:gap-[18px] sm:p-14">
              <h2 className="text-[30px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[40px] sm:tracking-[-0.025em]">
                Ready to set it up?
              </h2>
              <p className="max-w-[460px] text-[17px] leading-relaxed text-slate-600 sm:text-lg">
                Calibrate together, try a first PayNow transfer, then let them take it from there.
              </p>
              <div className="flex flex-col gap-2.5 self-stretch sm:flex-row sm:flex-wrap sm:gap-3 sm:self-auto">
                <Link href="#setup" className={primaryButton}>
                  Set up iCatch for someone
                </Link>
                <Link
                  href="/"
                  className="flex min-h-[52px] items-center justify-center rounded-[14px] border-[1.5px] border-slate-400 bg-white px-6 text-base font-bold text-ink transition-colors hover:bg-haze"
                >
                  See what they can do
                </Link>
              </div>
            </div>
            <div className="relative h-60 w-full flex-1 basis-[420px] sm:h-auto sm:min-h-[399px]">
              <Image
                src="/images/onboarding.png"
                alt="Illustration of a man smiling at a phone propped on a stand on his table"
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

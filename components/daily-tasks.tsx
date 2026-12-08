"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FeedPhone, FormPhone } from "@/components/home-mockups";

type Slide = {
  eyebrow: string;
  title: string;
  desc: string;
  href: string;
  cta: string;
  visual: ReactNode;
};

const slides: Slide[] = [
  {
    eyebrow: "Forms",
    title: "Fill in forms without typing",
    desc: "Look at a field to open it, then pick from large saved answers like your address or mobile number. Nothing is sent until you hold the final button.",
    href: "/forms",
    cta: "Try a form",
    visual: <FormPhone />,
  },
  {
    eyebrow: "Social media",
    title: "Swipe through posts with your eyes",
    desc: "Look at the bottom edge for the next post and the top edge to go back, like a full-screen feed with no swiping. Like, comment and share with large buttons that fill as you look. Sending a comment still needs the longer hold.",
    href: "/socialMedia",
    cta: "Try social media",
    visual: <FeedPhone />,
  },
];

// Share of the pinned scroll used to step through slides; the rest is a
// short hold on the last slide before the section scrolls away.
const STEP_SHARE = 0.85;

const intro = {
  eyebrow: "DAILY TASKS",
  title: "More than payments",
  desc: "Fill in forms and keep up with family and friends, using the same steady gaze and the same large targets.",
};

function Cta({ href, cta }: { href: string; cta: string }) {
  return (
    <Link
      href={href}
      className="text-xl font-bold text-brand hover:text-brand-dark"
    >
      {cta} →
    </Link>
  );
}

export function DailyTasks() {
  const sectionRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [navH, setNavH] = useState(80);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const measureNav = () =>
      setNavH(document.querySelector("header")?.offsetHeight ?? 80);

    let frame = 0;
    const update = () => {
      frame = 0;
      const nav = document.querySelector("header")?.offsetHeight ?? 80;
      const rect = section.getBoundingClientRect();
      const travel = rect.height - (window.innerHeight - nav);
      if (travel <= 0) return;
      const progress = Math.min(Math.max((nav - rect.top) / travel, 0), 1);
      const p = Math.min(progress / STEP_SHARE, 0.999);
      setActive(Math.floor(p * slides.length));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      measureNav();
      onScroll();
    };

    measureNav();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Dots jump to the middle of a slide's share of the pinned scroll.
  const goTo = (idx: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY - navH;
    const travel = section.offsetHeight - (window.innerHeight - navH);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: top + travel * STEP_SHARE * ((idx + 0.5) / slides.length),
      behavior: reduce ? "auto" : "smooth",
    });
  };

  return (
    <>
      {/* Large screens: pinned frame that crossfades through the slides */}
      <section
        ref={sectionRef}
        aria-labelledby="daily-tasks-title"
        className="relative hidden lg:block"
        style={{ height: `calc(${100 + slides.length * 110}svh)` }}
      >
        <div
          className="sticky flex items-center overflow-hidden px-6"
          style={{ top: navH, height: `calc(100svh - ${navH}px)` }}
        >
          <div className="mx-auto grid w-full max-w-[1120px] grid-cols-12 items-center gap-6">
            {/* Copy */}
            <div className="col-span-5 flex flex-col gap-8">
              <div className="flex flex-col gap-3">
                <p className="text-[13px] font-bold tracking-[0.08em] text-brand">
                  {intro.eyebrow}
                </p>
                <h2
                  id="daily-tasks-title"
                  className="text-[44px] font-extrabold leading-tight tracking-[-0.03em]"
                >
                  {intro.title}
                </h2>
                <p className="text-lg text-slate-600">{intro.desc}</p>
              </div>

              <div className="grid border-t border-line pt-8">
                {slides.map((s, i) => {
                  const on = i === active;
                  return (
                    <div
                      key={s.title}
                      inert={!on}
                      aria-hidden={!on}
                      className={`col-start-1 row-start-1 flex flex-col gap-4 transition ease-out motion-reduce:translate-y-0 ${
                        on
                          ? "translate-y-0 opacity-100 duration-500 delay-200"
                          : "pointer-events-none translate-y-5 opacity-0 duration-150"
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-500">
                        {s.eyebrow}
                      </p>
                      <h3 className="text-[34px] font-extrabold leading-tight tracking-[-0.025em]">
                        {s.title}
                      </h3>
                      <p className="text-lg leading-relaxed text-slate-600">
                        {s.desc}
                      </p>
                      <Cta href={s.href} cta={s.cta} />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Visuals */}
            <div className="relative col-span-6 col-start-7 h-[calc(100svh-180px)] max-h-[680px] min-h-[460px]">
              {slides.map((s, i) => {
                const on = i === active;
                return (
                  <div
                    key={s.title}
                    aria-hidden="true"
                    inert
                    className={`absolute inset-0 flex items-center justify-center transition ease-out motion-reduce:translate-y-0 motion-reduce:scale-100 [@media(max-height:820px)]:scale-[0.85] [@media(max-height:700px)]:scale-[0.72] ${
                      on
                        ? "translate-y-0 opacity-100 duration-500 delay-200"
                        : "translate-y-5 opacity-0 duration-150"
                    }`}
                  >
                    {s.visual}
                  </div>
                );
              })}
            </div>

            {/* Dots */}
            <div className="col-span-1 col-start-12 flex flex-col items-end gap-3">
              {slides.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Show: ${s.title}`}
                  aria-current={i === active ? "true" : undefined}
                  className="flex h-8 w-8 items-center justify-center rounded-full"
                >
                  <span
                    className={`block w-2.5 rounded-full transition-all duration-300 ${
                      i === active ? "h-8 bg-brand" : "h-2.5 bg-[#c3cde0]"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Small screens: plain stacked layout */}
      <section className="px-6 py-20 md:py-24 lg:hidden">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-20">
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="text-[13px] font-bold tracking-[0.08em] text-brand">
              {intro.eyebrow}
            </p>
            <h2 className="text-[32px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[44px]">
              {intro.title}
            </h2>
            <p className="max-w-[600px] text-lg text-slate-600">{intro.desc}</p>
          </div>
          {slides.map((s) => (
            <div key={s.title} className="flex flex-col gap-10">
              <div className="flex flex-col gap-4">
                <h3 className="text-3xl font-extrabold leading-tight tracking-[-0.025em] sm:text-[40px]">
                  {s.title}
                </h3>
                <p className="text-lg leading-relaxed text-slate-600">
                  {s.desc}
                </p>
                <Cta href={s.href} cta={s.cta} />
              </div>
              {s.visual}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

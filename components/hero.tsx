// Full-bleed photo hero shared by the home and caregiver pages.
// Phones: the photo is a fixed-height band with the card centred on it and
// the copy below on white. md and up: the photo fills the whole hero behind
// the copy (left) and the card (right).

import Image from "next/image";
import type { ReactNode } from "react";
import GazeRing from "@/components/gaze-ring";

export function PhotoHero({
  image,
  alt,
  photoHeight,
  copy,
  card,
}: {
  image: string;
  alt: string;
  /** Height of the photo band on phones, as a literal Tailwind class. */
  photoHeight: string;
  copy: ReactNode;
  card: ReactNode;
}) {
  return (
    <section
      id="top"
      className="relative flex flex-col md:min-h-[738px] md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-10 md:pb-14 md:pl-[10%] md:pr-10 md:pt-10"
    >
      <div className={`relative ${photoHeight} md:absolute md:inset-0 md:h-auto`}>
        <Image src={image} alt={alt} fill preload sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 hidden bg-black/20 md:block" aria-hidden="true" />
      </div>

      <div className="relative flex flex-col items-start gap-[18px] px-5 py-7 md:max-w-[640px] md:gap-6 md:p-0 md:text-white">
        {copy}
      </div>

      <div
        className={`absolute inset-x-0 top-0 ${photoHeight} flex flex-col items-center justify-center gap-5 md:relative md:inset-auto md:h-auto md:gap-0`}
      >
        {card}
      </div>
    </section>
  );
}

/* Copy pieces with the hero's phone / desktop sizing built in */
export function HeroTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-[34px] font-extrabold leading-[1.12] tracking-[-0.02em] min-[380px]:text-4xl md:text-[68px] md:leading-[1.08]">
      {children}
    </h1>
  );
}

export function HeroLead({ children }: { children: ReactNode }) {
  return (
    <p className="max-w-[520px] text-[17px] leading-normal text-slate-700 md:text-xl md:leading-[1.55] md:text-white">
      {children}
    </p>
  );
}

export const heroButton =
  "flex min-h-[60px] items-center justify-center self-stretch rounded-full bg-brand px-9 text-lg font-bold text-white transition-colors hover:bg-brand-dark md:self-auto md:py-5";

/* ---------- Home: PayNow card with a gaze ring on Pay ---------- */
function LookingAtPay() {
  return (
    <div className="flex items-center gap-3 whitespace-nowrap rounded-full bg-white py-2.5 pl-2.5 pr-5 text-ink md:absolute md:bottom-[42px] md:-left-[33px] md:border md:border-[#c3cde0] md:pr-[22px] md:shadow-[0_12px_32px_rgba(10,18,38,0.3)]">
      <span className="relative flex h-11 w-11 items-center justify-center md:h-[52px] md:w-[52px]">
        <GazeRing
          size={56}
          radius={22}
          strokeWidth={6}
          progress={0.75}
          track="#d6e0f8"
          className="absolute inset-0 h-full w-full"
        />
        <span className="h-2 w-2 rounded-full bg-brand" />
      </span>
      <span className="text-base font-bold md:text-lg">Looking at Pay…</span>
    </div>
  );
}

export function HeroPayCard() {
  return (
    <div aria-hidden="true" className="relative flex flex-col items-center gap-5 md:mb-6 md:mr-[8%] md:gap-0">
      <div className="flex w-[260px] flex-col items-center gap-2 rounded-3xl bg-white p-5 text-center text-ink md:w-[300px] md:gap-4 md:rounded-[44px] md:border-[10px] md:border-[#0d1224] md:px-5 md:pb-[122px] md:pt-8">
        <p className="flex flex-col text-[15px] font-bold md:gap-4">
          <span className="md:text-brand">
            PayNow<span className="md:hidden"> to Kopi stall</span>
          </span>
          <span className="hidden text-lg font-semibold md:inline">Kopi stall</span>
        </p>
        <span className="text-[40px] font-extrabold leading-tight md:text-5xl">S$1.60</span>
        <span className="self-stretch rounded-2xl border-4 border-[#8fabf0] bg-brand p-3.5 text-xl font-extrabold text-white md:mt-[72px] md:rounded-[20px] md:p-5 md:text-[22px]">
          Pay
        </span>
      </div>
      <LookingAtPay />
    </div>
  );
}

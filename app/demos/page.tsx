import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import Notch from "../emulator/notch";
import { PhoneScreen as PayNowScreen } from "../paynow/phone-screen";
import { PhoneScreen as FormScreen } from "../forms/phone-screen";
import { PhoneScreen as SocialScreen } from "../socialMedia/phone-screen";
import SettingsPreview from "./settings-preview";

export const metadata: Metadata = {
  title: "Try a demo: iCatch",
  description:
    "Pick a task to try with your eyes: settings, PayNow, a form or social media.",
};

const demos: {
  title: string;
  badge: string;
  desc: string;
  href: string;
  screen: ReactNode;
}[] = [
  {
    title: "Settings",
    badge: "Live settings",
    desc: "Pause eye tracking, recalibrate, and pick hold time and button size.",
    href: "/settings",
    screen: <SettingsPreview />,
  },
  {
    title: "PayNow",
    badge: "5 steps",
    desc: "Log in, edit the amount and hold 2.2s to send a transfer.",
    href: "/paynow",
    screen: (
      <>
        <Notch />
        <PayNowScreen />
      </>
    ),
  },
  {
    title: "Form",
    badge: "4 steps",
    desc: "Fill in your name, address and number from saved answers.",
    href: "/forms",
    screen: <FormScreen />,
  },
  {
    title: "Social Media",
    badge: "4 steps",
    desc: "Browse a feed, react to posts and send a quick comment.",
    href: "/socialMedia",
    screen: <SocialScreen />,
  },
];

/** The demo's first screen, at half size in a phone frame. A picture only: the card's link is the way in. */
function PhonePreview({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      inert
      className="flex justify-center rounded-[14px] bg-[#F3F6FD] py-3.5"
    >
      <div className="pointer-events-none h-[434px] w-[207px] overflow-hidden rounded-[28px] border-[6px] border-[#0B1F4B] bg-white">
        <div className="flex h-[844px] w-[390px] origin-top-left scale-50 flex-col">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function DemosPage() {
  return (
    <main className="flex-1 bg-[#EAF0FF] text-[#0B1F4B]">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-7 px-5 py-8 sm:px-6 md:py-10">
        <div className="flex flex-col gap-3">
          <p className="text-sm text-[#4B5563]">
            <Link href="/" className="hover:underline">
              Home
            </Link>{" "}
            / <span className="font-bold text-[#0B1F4B]">Demo</span>
          </p>
          <h1 className="text-[34px] font-bold leading-[1.15]">Try a demo</h1>
          <p className="text-base leading-normal text-[#4B5563]">
            Pick a task to try with your eyes. Demo accounts only. Nothing real
            is sent, paid or posted.
          </p>
        </div>

        <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {demos.map((d) => (
            <li
              key={d.href}
              className="relative flex flex-col gap-3.5 rounded-[20px] border border-[#C9D3EA] bg-white p-[18px] transition-colors hover:border-[#1F4FD8]"
            >
              <PhonePreview>{d.screen}</PhonePreview>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold">{d.title}</h2>
                <span className="rounded-full bg-[#EAF0FF] px-2.5 py-1 text-xs font-bold text-[#1F4FD8]">
                  {d.badge}
                </span>
              </div>
              <p className="min-h-10 text-sm leading-[1.4] text-[#4B5563]">
                {d.desc}
              </p>
              {/* The link covers the whole card, so the card is one big target. */}
              <Link
                href={d.href}
                className="mt-auto flex h-12 items-center justify-center rounded-[14px] bg-[#1F4FD8] text-base font-bold text-white transition-colors after:absolute after:inset-0 after:rounded-[20px] hover:bg-[#0B1F4B] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-offset-2 focus-visible:after:outline-[#1F4FD8]"
              >
                Start demo<span className="sr-only">: {d.title}</span>
                <span aria-hidden="true">&nbsp;→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

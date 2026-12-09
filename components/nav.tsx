"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import HackathonNotice from "@/components/hackathon-notice";

const navLinks = [
  { label: "Demos", href: "/demos" },
  { label: "Case studies", href: "/case-study" },
];

const audiences = [
  { key: "you", label: "For you", href: "/" },
  { key: "caregivers", label: "For caregivers", href: "/caregivers" },
] as const;

export default function Nav() {
  // Rendered once by the root layout; the audience switch follows the URL.
  const pathname = usePathname();
  const active = pathname.startsWith("/caregivers") ? "caregivers" : "you";
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      {/* Utility bar */}
      <div className="border-b border-slate-200 bg-haze">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-4 py-1.5 sm:gap-3 sm:px-6 sm:py-2">
          <div className="flex gap-0.5 rounded-full border border-line bg-white p-[3px] sm:gap-1 sm:p-1">
            {audiences.map((a) => (
              <Link
                key={a.key}
                href={a.href}
                aria-current={active === a.key ? "page" : undefined}
                className={`rounded-full px-3 py-[5px] text-[13px] font-semibold sm:px-4 sm:py-1.5 sm:text-sm ${
                  active === a.key
                    ? "bg-ink text-white"
                    : "text-slate-700 hover:bg-haze"
                }`}
              >
                {a.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-3.5 sm:gap-6">
            <HackathonNotice
              topic="Accessibility"
              className="text-[13px] font-medium text-slate-700 hover:text-ink sm:text-sm"
            />
            <HackathonNotice
              topic="Help centre"
              className="text-[13px] font-medium text-slate-700 hover:text-ink sm:text-sm"
            >
              Help<span className="hidden sm:inline"> centre</span>
            </HackathonNotice>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 w-full bg-white">
        <nav
          aria-label="Main"
          className="flex items-center justify-between gap-4 px-5 py-3 md:px-10 md:py-4"
        >
          <Link
            href="/"
            aria-label="iCatch home"
            className="flex items-center"
            onClick={close}
          >
            <Image src="/iCatch.png" alt="iCatch" width={120} height={40} />
          </Link>

          <ul className="hidden items-center gap-3 md:flex">
            {navLinks.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className="block px-4 py-3.5 text-base font-bold text-[#0d1224] transition-colors hover:text-brand"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/emulator"
                className="block rounded-full bg-navy px-6 py-[13px] text-base font-bold text-white transition-colors hover:bg-brand-dark"
              >
                Emulator
              </Link>
            </li>
          </ul>

          {/* Menu button (phones only) */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="inline-flex h-14 w-14 items-center justify-center rounded-2xl text-navy transition-colors hover:bg-haze md:hidden"
          >
            <svg
              fill="none"
              viewBox="0 0 28 28"
              strokeWidth={3}
              stroke="currentColor"
              className="h-10 w-10"
              aria-hidden="true"
            >
              {open ? (
                <path strokeLinecap="round" d="M7 7l14 14M21 7L7 21" />
              ) : (
                <path strokeLinecap="round" d="M5 8h18M5 14h18M5 20h18" />
              )}
            </svg>
          </button>
        </nav>

        {/* Mobile menu panel */}
        {open && (
          <div
            id="mobile-menu"
            className="border-t border-slate-200 bg-white md:hidden"
          >
            <ul className="space-y-1 px-5 py-4">
              {navLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={pathname === item.href ? "page" : undefined}
                    onClick={close}
                    className="flex min-h-12 items-center rounded-xl px-3 text-lg font-bold text-ink transition-colors hover:bg-haze"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="border-t border-slate-200 px-5 py-4">
              <Link
                href="/emulator"
                onClick={close}
                className="flex min-h-14 items-center justify-center rounded-full bg-navy text-base font-bold text-white"
              >
                Emulator
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";

const navLinks = [
  { label: "How it works", href: "#how" },
  { label: "PayNow", href: "#paynow" },
  { label: "Safety", href: "#safety" },
  { label: "Help centre", href: "#help" },
  { label: "Emulator", href: "/emulator" },
];

function SettingsIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      {/* Utility bar */}
      <div className="border-b border-slate-200 bg-haze">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-6 py-2">
          <div className="flex gap-1 rounded-full border border-line bg-white p-1">
            <Link
              href="#top"
              className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white"
            >
              For you
            </Link>
            <Link
              href="#caregivers"
              className="rounded-full px-4 py-1.5 text-sm font-semibold text-slate-700 hover:bg-haze"
            >
              For caregivers
            </Link>
          </div>
          <div className="flex items-center gap-6">
            <Link
              href="#accessibility"
              className="text-sm font-medium text-slate-700 hover:text-ink"
            >
              Accessibility
            </Link>
            <Link
              href="#help"
              className="text-sm font-medium text-slate-700 hover:text-ink"
            >
              Help centre
            </Link>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-6 py-4"
        >
          <Link
            href="/"
            aria-label="iCatch home"
            className="flex items-center"
            onClick={close}
          >
            <Image
              src="/iCatch.png"
              alt="iCatch"
              width={140}
              height={40}
              className="h-10 w-auto"
              priority
            />
          </Link>

          <ul className="hidden items-center gap-7 lg:flex">
            {navLinks.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-lg font-semibold text-ink transition-colors hover:text-brand"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-3 lg:flex">
            <Link
              href="/settings"
              className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-[18px] text-[15px] font-semibold text-ink transition-colors hover:bg-haze"
            >
              <SettingsIcon />
              Settings
            </Link>
            <Link
              href="#calibrate"
              className="flex min-h-11 items-center rounded-xl bg-brand px-5 text-[15px] font-bold text-white transition-colors hover:bg-brand-dark"
            >
              Try Me
            </Link>
          </div>

          {/* Menu button (mobile only) */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 text-ink transition-colors hover:bg-haze lg:hidden"
          >
            <svg
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="h-6 w-6"
              aria-hidden="true"
            >
              {open ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18 18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5"
                />
              )}
            </svg>
          </button>
        </nav>

        {/* Mobile menu panel */}
        {open && (
          <div
            id="mobile-menu"
            className="border-t border-slate-200 bg-white lg:hidden"
          >
            <ul className="space-y-1 px-6 py-4">
              {navLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className="flex min-h-12 items-center rounded-xl px-3 text-lg font-semibold text-ink transition-colors hover:bg-haze"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-3 border-t border-slate-200 px-6 py-4">
              <Link
                href="/settings"
                onClick={close}
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 text-base font-semibold text-ink"
              >
                <SettingsIcon />
                Settings
              </Link>
              <Link
                href="#calibrate"
                onClick={close}
                className="flex min-h-12 items-center justify-center rounded-xl bg-brand text-base font-bold text-white"
              >
                Try Me
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import FormApp from "@/components/form-app";

type AppId = "forms";

type App = {
  name: string;
  href: string;
  /** Opens inside the phone instead of navigating away. */
  inPhone?: AppId;
  icon: React.ReactNode;
};

const apps: App[] = [
  {
    name: "Form App",
    href: "/forms",
    inPhone: "forms",
    icon: (
      <div className="flex h-full w-full items-center justify-center bg-amber-500 text-2xl">
        📋
      </div>
    ),
  },
  {
    name: "DBS PayNow",
    href: "/paynow",
    icon: (
      <div className="flex h-full w-full items-center justify-center bg-neutral-800 text-2xl text-orange-400">
        ₿
      </div>
    ),
  },
  {
    name: "Social Media",
    href: "/socialMedia",
    icon: (
      <div className="flex h-full w-full items-center justify-center bg-slate-400 text-2xl">
        👤
      </div>
    ),
  },
];

function AppIcon({ app, onOpen }: { app: App; onOpen: (id: AppId) => void }) {
  const inner = (
    <>
      <div className="h-14 w-14 overflow-hidden rounded-2xl shadow-md transition-transform group-hover:scale-105 group-active:scale-95">
        {app.icon}
      </div>
      <span className="max-w-[4.5rem] truncate text-[10px] text-white/80">
        {app.name}
      </span>
    </>
  );

  if (app.inPhone) {
    const id = app.inPhone;
    return (
      <button onClick={() => onOpen(id)} className="flex flex-col items-center gap-1 group">
        {inner}
      </button>
    );
  }

  return (
    <Link href={app.href} className="flex flex-col items-center gap-1 group">
      {inner}
    </Link>
  );
}

export default function EmulatorPage() {
  const [openApp, setOpenApp] = useState<AppId | null>(null);
  const goHome = () => setOpenApp(null);

  return (
    <div className="flex min-h-screen items-center justify-center bg-black p-4">
      {/* Phone frame */}
      <div
        className={`relative flex h-[640px] w-[320px] flex-col rounded-[2.5rem] border-2 border-neutral-700 bg-black shadow-2xl ${
          openApp ? "p-2" : "p-4"
        }`}
      >
        {openApp ? (
          /* Running app */
          <div className="min-h-0 flex-1 overflow-hidden rounded-[2rem] bg-white">
            {openApp === "forms" && <FormApp key="forms" onExit={goHome} />}
          </div>
        ) : (
          /* App grid */
          <div className="grid grid-cols-4 gap-x-3 gap-y-5 pt-6">
            {apps.map((app) => (
              <AppIcon key={app.name} app={app} onOpen={setOpenApp} />
            ))}
          </div>
        )}

        {/* Bottom nav bar */}
        <div className={openApp ? "mt-1" : "mt-auto"}>
          {/* Home indicator */}
          <div className={`mx-auto h-1 w-24 rounded-full bg-white/60 ${openApp ? "mb-1" : "mb-4"}`} />

          <div className="flex items-center justify-around text-white/70">
            {/* Home */}
            <button aria-label="Home" onClick={goHome} className="p-2 hover:text-white">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75"
                />
              </svg>
            </button>

            {/* Recents / grid */}
            <button aria-label="Recent apps" className="p-2 hover:text-white">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5"
              >
                <rect x="4" y="4" width="7" height="7" rx="1.5" />
                <rect x="13" y="4" width="7" height="7" rx="1.5" />
                <rect x="4" y="13" width="7" height="7" rx="1.5" />
                <rect x="13" y="13" width="7" height="7" rx="1.5" />
              </svg>
            </button>

            {/* Settings / tune */}
            <button aria-label="Settings" className="p-2 hover:text-white">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 6h12M6 6a2 2 0 1 0 0-.001M6 6v12M18 18H6m12 0a2 2 0 1 0 0 .001M18 18V6m0 12a2 2 0 1 0 0-.001"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
"use client";

/**
 * A button that opens a short notice in place of pages we haven't written yet
 * (Safety, Help centre, Terms of use, Privacy statement, Accessibility…): iCatch is a
 * Hackrift 2026 hackathon project. Uses the native <dialog>, so focus stays inside it,
 * Escape closes it and the page behind can't be reached while it is open.
 */

import { useId, useRef, type ReactNode } from "react";
import Link from "next/link";

export default function HackathonNotice({
  topic,
  className,
  children,
}: {
  /** The page that was asked for, shown above the heading. */
  topic: string;
  className?: string;
  /** Button content; defaults to the topic. */
  children?: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className={`cursor-pointer text-left ${className ?? ""}`}
      >
        {children ?? topic}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descId}
        // A click on the backdrop lands on the <dialog> itself, not on its content.
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
      >
        <div className="p-6 sm:p-8">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-mist text-brand">
            {/* a trophy: the hackathon */}
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
              <path d="M8 6H5a2 2 0 0 0 2 4h1M16 6h3a2 2 0 0 1-2 4h-1M12 13v4M8 20h8M10 17h4" />
            </svg>
          </div>

          <p className="text-sm font-semibold text-brand">{topic}</p>
          <h2 id={titleId} className="mt-1 text-xl font-bold">
            iCatch is a Hackrift 2026 project
          </h2>
          <p id={descId} className="mt-2 text-sm leading-relaxed text-slate-600">
            We built iCatch for the Hackrift 2026 hackathon. It&rsquo;s a working prototype, not a
            released product, so this page hasn&rsquo;t been written yet.
          </p>

          <ul className="mt-5 space-y-3 text-sm leading-snug">
            <Point title="Everything is pretend.">
              Accounts, payments and posts are demos. No money moves and nothing is sent.
            </Point>
            <Point title="Your camera stays private.">
              Eye tracking runs in your browser. Camera images and where you look are never saved
              or sent anywhere.
            </Point>
          </ul>

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={close}
              className="cursor-pointer rounded-full border border-line px-6 py-2.5 text-sm font-semibold text-ink hover:bg-haze"
            >
              Close
            </button>
            <Link
              href="/demos"
              onClick={close}
              className="rounded-full bg-brand px-6 py-2.5 text-center text-sm font-semibold text-white shadow hover:bg-brand-dark"
            >
              Try a demo
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}

function Point({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
      <span>
        <strong>{title}</strong> {children}
      </span>
    </li>
  );
}

"use client";

/**
 * PayNowFlow — the UoG Bank PayNow transfer flow (5 wireframes), rendered
 * inside the emulator phone the same way FormApp / BankingHome are:
 *   - fills its parent (h-full)
 *   - manages every step internally with state (no page navigation)
 *   - reports "leave the app" via onExit()
 *
 * Screens:
 *   home     -> banking home (wireframe 5); PayNow tile starts the transfer
 *   transfer -> PayNow transfer; targets open amount / comment / cancel
 *   amount   -> keypad (hold 1.5s to confirm)
 *   comment  -> phrase picker (hold 1.5s to save)
 *   cancel   -> keep / cancel the transfer
 *   done     -> success, back to home
 */

import { useCallback, useEffect, useRef, useState } from "react";
import GazeRing from "./gaze-ring";
import Notch from "@/app/emulator/notch";

type Screen =
  | "home"
  | "transfer"
  | "amount"
  | "comment"
  | "cancel"
  | "done"
  | "scan";

const PHRASES = ["Thank you", "Lunch", "Rent", "Family", "Clear comment"];

/* ------------------------------------------------------------------ */
/* Hold-to-continue timer (same pattern as the form's useHold)         */
/* ------------------------------------------------------------------ */

function useHold(onComplete: () => void, enabled: boolean, holdMs: number) {
  const [progress, setProgress] = useState(0);
  const raf = useRef<number | null>(null);

  const cancel = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    setProgress(0);
  }, []);

  const begin = useCallback(() => {
    if (!enabled || raf.current !== null) return;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / holdMs);
      if (p >= 1) {
        raf.current = null;
        setProgress(0);
        onComplete();
        return;
      }
      setProgress(p);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [enabled, holdMs, onComplete]);

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    },
    [],
  );

  return { progress, begin, cancel };
}

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

function StepHeader({ title }: { title: string }) {
  return (
    <div className="flex items-baseline gap-3 border-b border-slate-100 px-4 py-3">
      <h1 className="text-base font-bold text-slate-900">{title}</h1>
    </div>
  );
}

function AccountRow() {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
      <span className="h-7 w-7 shrink-0 rounded-full bg-blue-600" />
      <span className="flex-1 text-sm font-bold text-slate-900">
        UOG Everyday Savings
      </span>
      <span className="text-xs text-slate-400">SGD</span>
    </div>
  );
}

function RecipientRow() {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600">
        RN
      </span>
      <span className="flex-1">
        <span className="block text-sm font-bold text-slate-900">Abhishek</span>
        <span className="block text-xs text-slate-500">
          MOBILE, +65 XXXX1234
        </span>
      </span>
      <span className="rounded-md border border-purple-400 px-2 py-0.5 text-[10px] font-semibold text-purple-600">
        PAYNOW
      </span>
    </div>
  );
}

function AmountSummary({
  amount,
  limit = "1000",
}: {
  amount: string;
  limit?: string;
}) {
  return (
    <div className="bg-[#0f1f3d] px-4 py-5 text-white">
      <p className="text-xs text-slate-300">You send</p>
      <p className="text-4xl font-extrabold tracking-tight">S${amount}</p>
      <p className="mt-1 text-xs text-slate-300">Daily limit left S${limit}</p>
    </div>
  );
}

function IcatchPanel({
  hint,
  children,
}: {
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-blue-50 p-3">
      <p className="mb-2 text-xs">
        <span className="font-bold text-blue-600">iCATCH</span>{" "}
        <span className="text-slate-500">{hint}</span>
      </p>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}

/** A target that fills its ring on hover/focus (gaze-dwell) then selects. */
function GazeTarget({
  label,
  onSelect,
  dwellMs = 1500,
  tone = "default",
}: {
  label: string;
  onSelect: () => void;
  dwellMs?: number;
  tone?: "default" | "danger";
}) {
  const { progress, begin, cancel } = useHold(onSelect, true, dwellMs);
  const danger = tone === "danger";
  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onSelect();
      }}
      className={`flex w-full items-center gap-3 rounded-2xl border bg-white px-3 py-3 text-left border-slate-200 ${
        danger
          ? "hover:border-red-600 hover:ring-1 hover:ring-red-600"
          : "hover:border-blue-600 hover:ring-1 hover:ring-blue-600"
      }`}
    >
      <GazeRing
        size={22}
        progress={progress}
        color={danger ? "#dc2626" : "#1F4FD8"}
        track="#C9D3EA"
        strokeWidth={2.5}
      />
      <span
        className={`text-base font-bold ${danger ? "text-red-600" : "text-slate-900"}`}
      >
        {label}
      </span>
    </button>
  );
}

/** Centered gaze-dwell back button. */
function GazeBack({ onSelect }: { onSelect: () => void }) {
  const { progress, begin, cancel } = useHold(onSelect, true, 1500);
  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onSelect();
      }}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-base font-bold text-slate-900 hover:border-blue-600 hover:ring-1 hover:ring-blue-600"
    >
      <GazeRing
        size={22}
        progress={progress}
        color="#1F4FD8"
        track="#C9D3EA"
        strokeWidth={2.5}
      />
      Back
    </button>
  );
}

/** The success-screen "Done" button: fills on hover, then fires when full. */
function DoneButton({
  onDone,
  dwellMs = 1500,
}: {
  onDone: () => void;
  dwellMs?: number;
}) {
  const { progress, begin, cancel } = useHold(onDone, true, dwellMs);
  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onDone();
      }}
      className="flex h-12 w-full touch-none select-none items-center justify-center gap-3 rounded-xl bg-[#0f1f3d] text-sm font-bold text-white transition-transform duration-150 hover:scale-105"
    >
      <GazeRing
        size={22}
        progress={progress}
        color="#fff"
        track="rgba(255,255,255,0.35)"
        strokeWidth={2.5}
      />
      Done
    </button>
  );
}

/** The dark bottom bar: hold to complete. */
function HoldBar({
  label,
  seconds,
  onComplete,
}: {
  label: string;
  seconds: number;
  onComplete: () => void;
}) {
  const { progress, begin, cancel } = useHold(onComplete, true, seconds * 1000);
  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onComplete();
      }}
      onContextMenu={(e) => e.preventDefault()}
      className="flex w-full touch-none select-none items-center justify-between rounded-2xl bg-[#0f1f3d] px-4 py-3.5 text-white transition-transform duration-150 hover:scale-105"
    >
      <span className="flex items-center gap-3">
        <GazeRing
          size={26}
          progress={progress}
          color="#fff"
          track="rgba(255,255,255,0.35)"
          strokeWidth={2.5}
        />
        <span className="text-base font-bold">{label}</span>
      </span>
      <span className="text-sm font-semibold text-slate-200">
        {seconds.toFixed(1)}s
      </span>
    </button>
  );
}

/** A keypad key that fills left→right on hover, then "presses" when full. */
function KeypadKey({
  label,
  onPress,
  dwellMs = 1000,
}: {
  label: string;
  onPress: () => void;
  dwellMs?: number;
}) {
  const { progress, begin, cancel } = useHold(onPress, true, dwellMs);
  return (
    <button
      type="button"
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        cancel();
        onPress();
      }}
      className="relative flex h-16 touch-none select-none items-center justify-center overflow-hidden rounded-2xl bg-white text-xl font-bold text-slate-900 shadow-sm ring-1 ring-slate-100 hover:ring-blue-300"
    >
      {/* left→right fill */}
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 bg-blue-600"
        style={{ width: `${progress * 100}%` }}
      />
      <span className="relative">{label}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Banking home (wireframe 5)                                          */
/* ------------------------------------------------------------------ */

type BankTile = {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  progress?: number;
  action?: "paynow" | "scan";
};

const bankTiles: BankTile[] = [
  {
    label: "Log In",
    active: true,
    progress: 0,
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <circle cx="8" cy="8" r="4" />
        <path strokeLinecap="round" d="m11 11 7 7M15 15l2-2M18 18l2-2" />
      </svg>
    ),
  },
  {
    label: "Digital Token",
    progress: 0,
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <rect x="6" y="3" width="12" height="18" rx="2" />
        <path strokeLinecap="round" d="M9 7h6M9 11h6M9 15h3" />
      </svg>
    ),
  },
  {
    label: "PayNow",
    progress: 0,
    action: "paynow",
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 9h12l-3-3M20 15H8l3 3"
        />
      </svg>
    ),
  },
  {
    label: "Overseas Transfer",
    progress: 0,
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18" />
      </svg>
    ),
  },
  {
    label: "Scan & Pay",
    progress: 0,
    action: "scan",
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3"
        />
        <rect x="9" y="9" width="6" height="6" rx="1" />
      </svg>
    ),
  },
  {
    label: "Apply & More Services",
    progress: 0,
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M5 4h9l4 4v12H5z"
        />
        <path strokeLinecap="round" d="m15 12 3-3M8 14h5M8 17h4" />
      </svg>
    ),
  },
];

function BankTileButton({
  tile,
  onActivate,
}: {
  tile: BankTile;
  onActivate: (action: "paynow" | "scan") => void;
}) {
  const interactive = !!tile.action;
  const { progress, begin, cancel } = useHold(
    () => tile.action && onActivate(tile.action),
    interactive,
    1500,
  );

  const ringProgress = interactive ? progress : (tile.progress ?? 0);

  return (
    <button
      type="button"
      disabled={!interactive}
      onPointerEnter={begin}
      onPointerLeave={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => {
        if (!interactive) return;
        cancel();
        if (tile.action) onActivate(tile.action);
      }}
      className={`relative flex h-24 flex-col items-center justify-center gap-2 rounded-2xl border px-2 text-center border-slate-200
        ${interactive ? "cursor-pointer hover:border-blue-400 hover:ring-1 hover:ring-blue-400" : "cursor-default"}`}
    >
      <span className="absolute right-2 top-2">
        <GazeRing size={18} progress={ringProgress} />
      </span>
      <span>{tile.icon}</span>
      <span className="text-xs font-semibold leading-tight">{tile.label}</span>
    </button>
  );
}

function BankingHome({
  onAction,
  onExit,
}: {
  onAction: (action: "paynow" | "scan") => void;
  onExit: () => void;
}) {
  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-white text-slate-900">
      <Notch />
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={onExit}
          aria-label="Back to home screen"
          className="relative rounded-full p-1 hover:bg-slate-100"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6 text-slate-800"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9"
            />
          </svg>
          <span className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
            76
          </span>
        </button>
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6 text-slate-800"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 5h16v11H8l-4 4V5Z"
          />
        </svg>
      </div>

      {/* Scam alert */}
      <div className="mx-4 rounded-xl border border-slate-200 p-3 text-xs leading-relaxed text-slate-700">
        <span className="font-bold">[Scam Alert] Online Shopping Scams:</span>{" "}
        Scam deals often look too good to be true. Never pay if a seller asks
        you to move the transaction outside the shopping platform. Verify the
        seller and stay on the platform.
      </div>

      {/* Balance banner */}
      <div className="relative mt-3 flex h-28 items-center justify-between overflow-hidden bg-blue-50 px-3">
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6 text-slate-400"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m9 6 6 6-6 6" />
        </svg>
        <div className="flex h-full items-end gap-1 py-4" aria-hidden>
          {[45, 60, 95, 95, 45, 70, 55, 80].map((h, i) => (
            <span
              key={i}
              className="w-3 rounded-t bg-blue-200"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-sm text-slate-500">Look and hold to</span>
          <span className="text-lg font-extrabold text-slate-700">
            PEEK BALANCE
          </span>
        </div>
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6 text-slate-400"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m15 6-6 6 6 6"
          />
        </svg>
      </div>

      {/* iCATCH tiles */}
      <div className="px-4 py-3">
        <p className="mb-3 text-sm">
          <span className="font-bold text-blue-600">iCATCH</span>{" "}
          <span className="text-slate-500">Look at a target to select</span>
        </p>
        <div className="grid grid-cols-3 gap-3">
          {bankTiles.map((t) => (
            <BankTileButton key={t.label} tile={t} onActivate={onAction} />
          ))}
        </div>
      </div>

      {/* Back button */}
      <div className=" mt-auto border-t border-slate-100 px-4 py-3">
        <GazeBack onSelect={onExit} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scan & Pay (camera)                                                 */
/* ------------------------------------------------------------------ */

function ScanScreen({ onBack }: { onBack: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => setError(true));

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="relative flex h-full w-full flex-col bg-black text-white">
      <Notch />

      {/* Camera feed (or fallback) */}
      <div className="relative flex-1 overflow-hidden">
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-slate-400">
            <svg
              viewBox="0 0 24 24"
              className="h-10 w-10"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 7h3l2-2h6l2 2h3v12H4V7Z"
              />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            <p className="text-sm">Camera unavailable</p>
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover"
          />
        )}

        {/* Scan frame overlay */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4">
          <div className="relative h-56 w-56 rounded-3xl">
            <span className="absolute left-0 top-0 h-10 w-10 rounded-tl-3xl border-l-4 border-t-4 border-white" />
            <span className="absolute right-0 top-0 h-10 w-10 rounded-tr-3xl border-r-4 border-t-4 border-white" />
            <span className="absolute bottom-0 left-0 h-10 w-10 rounded-bl-3xl border-b-4 border-l-4 border-white" />
            <span className="absolute bottom-0 right-0 h-10 w-10 rounded-br-3xl border-b-4 border-r-4 border-white" />
          </div>
          <p className="rounded-full bg-black/50 px-4 py-1.5 text-sm font-semibold">
            Point at a PayNow QR code
          </p>
        </div>
      </div>

      {/* Back button */}
      <div className="flex-none bg-black p-4">
        <GazeBack onSelect={onBack} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main flow                                                           */
/* ------------------------------------------------------------------ */

export default function PayNowFlow({ onExit }: { onExit: () => void }) {
  const [screen, setScreen] = useState<Screen>("home");
  const [amount, setAmount] = useState("");
  const [comment, setComment] = useState("PayNow transfer");

  const amountDisplay = amount === "" ? "0.00" : amount;

  const reset = () => {
    setScreen("home");
    setAmount("");
    setComment("PayNow transfer");
  };

  /* --- Wireframe 5: banking home --- */
  if (screen === "home") {
    return (
      <BankingHome
        onAction={(action) =>
          setScreen(action === "scan" ? "scan" : "transfer")
        }
        onExit={onExit}
      />
    );
  }

  /* --- Scan & Pay (camera) --- */
  if (screen === "scan") {
    return <ScanScreen onBack={() => setScreen("home")} />;
  }

  /* --- Wireframe 1 (Step 2): PayNow transfer --- */
  if (screen === "transfer") {
    return (
      <Shell>
        <Notch />
        <StepHeader title="PayNow transfer" />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <AccountRow />
          <RecipientRow />
          <AmountSummary amount={amountDisplay} limit="1000" />
          <div className="px-4 py-4">
            <p className="mb-2 text-xs text-slate-500">
              Add comments for recipient (optional)
            </p>
            <div className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700">
              {comment || "PayNow transfer"}
            </div>
          </div>
          <div className="px-4 pb-4">
            <IcatchPanel hint="Look at a target to select">
              <GazeTarget
                label="Edit amount"
                onSelect={() => setScreen("amount")}
              />
              <GazeTarget
                label="Add comment"
                onSelect={() => setScreen("comment")}
              />
              <GazeTarget
                label="Cancel"
                tone="danger"
                onSelect={() => setScreen("cancel")}
              />
            </IcatchPanel>
          </div>
        </div>
        <BottomBar>
          <HoldBar
            label="Look to continue"
            seconds={2.2}
            onComplete={() => setScreen("done")}
          />
        </BottomBar>
      </Shell>
    );
  }

  /* --- Wireframe 2 (Step 3): Edit amount keypad --- */
  if (screen === "amount") {
    const press = (key: string) => {
      if (key === "Delete") setAmount((a) => a.slice(0, -1));
      else if (key === ".")
        setAmount((a) => (a.includes(".") ? a : a === "" ? "0." : a + "."));
      else setAmount((a) => a + key);
    };
    const keys = [
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      ".",
      "0",
      "Delete",
    ];
    return (
      <Shell>
        <Notch />
        <StepHeader title="Edit amount" />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <AmountSummary amount={amountDisplay} limit="1000" />
          <div className="px-4 py-4">
            <IcatchPanel hint="Look at a key to enter it">
              <div className="grid grid-cols-3 gap-2.5">
                {keys.map((k) => (
                  <KeypadKey key={k} label={k} onPress={() => press(k)} />
                ))}
              </div>
            </IcatchPanel>
          </div>
        </div>
        <BottomBar>
          <HoldBar
            label="Look to confirm amount"
            seconds={1.5}
            onComplete={() => setScreen("transfer")}
          />
        </BottomBar>
      </Shell>
    );
  }

  /* --- Wireframe 3 (Step 4): Add comment --- */
  if (screen === "comment") {
    return (
      <Shell>
        <Notch />
        <StepHeader title="Add comment" />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <AccountRow />
          <RecipientRow />
          <div className="px-4 py-4">
            <p className="mb-2 text-xs text-slate-500">
              Add comments for recipient (optional)
            </p>
            <div className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700">
              {comment || "\u00a0"}
            </div>
          </div>
          <div className="px-4 pb-4">
            <IcatchPanel hint="Look at a phrase to add it">
              {PHRASES.map((phrase) => (
                <GazeTarget
                  key={phrase}
                  label={phrase}
                  onSelect={() =>
                    setComment(phrase === "Clear comment" ? "" : phrase)
                  }
                />
              ))}
            </IcatchPanel>
          </div>
        </div>
        <BottomBar>
          <HoldBar
            label="Look to save comment"
            seconds={1.5}
            onComplete={() => setScreen("transfer")}
          />
        </BottomBar>
      </Shell>
    );
  }

  /* --- Wireframe 4 (Step 5): Cancel transfer? --- */
  if (screen === "cancel") {
    return (
      <Shell>
        <Notch />
        <StepHeader title="Cancel transfer?" />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="px-4 py-5">
            <h2 className="text-2xl font-extrabold text-slate-900">
              Cancel this transfer?
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              No money has been sent. You can start again at any time.
            </p>
          </div>
          <AmountSummary amount={amountDisplay} limit="1000" />
          <div className="px-4 py-4">
            <IcatchPanel hint="Look at a target to select">
              <GazeTarget
                label="Keep transfer"
                onSelect={() => setScreen("transfer")}
              />
              <GazeTarget
                label="Cancel transfer"
                tone="danger"
                onSelect={reset}
              />
            </IcatchPanel>
            <p className="mt-3 text-xs text-slate-500">
              Keep transfer is the default so a stray glance never cancels.
            </p>
          </div>
        </div>
      </Shell>
    );
  }

  /* --- Done --- */
  return (
    <Shell>
      <Notch />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-green-600">
          <svg
            viewBox="0 0 24 24"
            className="h-7 w-7 text-green-600"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m5 13 4 4L19 7"
            />
          </svg>
        </span>
        <h2 className="text-xl font-bold text-slate-900">Transfer sent</h2>
        <p className="text-sm text-slate-500">
          Demo only — no real money moved.
        </p>
      </div>
      <BottomBar>
        <DoneButton onDone={reset} />
      </BottomBar>
    </Shell>
  );
}

/* ---- layout helpers ---- */
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full w-full flex-col bg-white text-slate-900">
      {children}
    </div>
  );
}
function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-none border-t border-slate-100 px-4 pb-4 pt-3">
      {children}
    </div>
  );
}

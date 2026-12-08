"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import GazeRing from "./gaze-ring";

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

type QuestionKey = "name" | "address" | "mobile";

type Question = {
  key: QuestionKey;
  label: string;
  saved: string[];
  customLabel: string;
  inputPlaceholder: string;
  inputMode?: "text" | "tel";
};

const questions: Question[] = [
  {
    key: "name",
    label: "Full name",
    saved: ["Tan Ah Kow"],
    customLabel: "Type a different name",
    inputPlaceholder: "Type your name",
  },
  {
    key: "address",
    label: "Address",
    saved: ["Blk 123 Ang Mo Kio Ave 3, #05-67", "10 Tampines Central 1, #12-01"],
    customLabel: "Type a different address",
    inputPlaceholder: "Type your address",
  },
  {
    key: "mobile",
    label: "Mobile number",
    saved: ["9123 4567"],
    customLabel: "Type a different number",
    inputPlaceholder: "Type your number",
    inputMode: "tel",
  },
];

/** choice: index into `saved`, or -1 for "type a different ..." */
type Answer = { choice: number; custom: string };

const HOLD_MS = 1500;

/* ------------------------------------------------------------------ */
/* Hold-to-continue timer                                              */
/* ------------------------------------------------------------------ */

function useHold(onComplete: () => void, enabled: boolean) {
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
      const p = Math.min(1, (now - start) / HOLD_MS);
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
  }, [enabled, onComplete]);

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    },
    [],
  );

  return { progress, begin, cancel };
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function RadioOption({
  name,
  label,
  checked,
  onSelect,
}: {
  name: string;
  label: string;
  checked: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-white px-3 py-2 text-[13px] font-semibold leading-snug text-[#0B1F4B] ${
        checked ? "border-2 border-[#1F4FD8]" : "border border-[#C9D3EA] hover:border-[#1F4FD8]/60"
      }`}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="sr-only" />
      <span
        aria-hidden
        className={`flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 ${
          checked ? "border-[#1F4FD8]" : "border-[#4B5563]"
        }`}
      >
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-[#1F4FD8]" />}
      </span>
      {label}
    </label>
  );
}

function QuestionCard({
  q,
  answer,
  state,
  ringProgress,
  onChange,
  cardRef,
}: {
  q: Question;
  answer: Answer;
  state: "active" | "done" | "upcoming";
  ringProgress: number;
  onChange: (a: Answer) => void;
  cardRef?: React.Ref<HTMLDivElement>;
}) {
  const active = state === "active";
  const isCustom = answer.choice === -1;
  const value = isCustom ? answer.custom.trim() : q.saved[answer.choice];
  const inputId = `form-app-${q.key}`;

  return (
    <div
      ref={cardRef}
      className={`rounded-2xl p-3 ${
        active ? "border-2 border-[#1F4FD8] bg-[#EAF0FF]" : "border border-[#C9D3EA] bg-white"
      }`}
    >
      <label htmlFor={active && isCustom ? inputId : undefined} className="block text-[13px] font-bold text-[#0B1F4B]">
        {q.label} <span className="text-[#B42318]">*</span>
      </label>

      {/* Answer line */}
      <div
        className={`mt-2 flex items-center justify-between gap-2 border-b-2 pb-1.5 text-sm ${
          active ? "border-[#1F4FD8]" : "border-[#4B5563]"
        }`}
      >
        {active && isCustom ? (
          <input
            id={inputId}
            autoFocus
            type={q.inputMode === "tel" ? "tel" : "text"}
            inputMode={q.inputMode}
            value={answer.custom}
            placeholder={q.inputPlaceholder}
            onChange={(e) => onChange({ ...answer, custom: e.target.value })}
            className="min-w-0 flex-1 bg-transparent text-[#0B1F4B] outline-none placeholder:text-[#4B5563]"
          />
        ) : (
          <span className={`truncate ${state === "upcoming" || !value ? "text-[#4B5563]" : "text-[#0B1F4B]"}`}>
            {state === "upcoming" || !value ? "Your answer" : value}
          </span>
        )}
        {active && (
          <GazeRing size={22} progress={ringProgress} color="#1F4FD8" track="#C9D3EA" strokeWidth={2.5} className="flex-none" />
        )}
      </div>

      {/* Options */}
      {active && (
        <div className="mt-3 flex flex-col gap-2" role="radiogroup" aria-label={q.label}>
          {q.saved.map((s, i) => (
            <RadioOption
              key={s}
              name={q.key}
              label={s}
              checked={answer.choice === i}
              onSelect={() => onChange({ ...answer, choice: i })}
            />
          ))}
          <RadioOption
            name={q.key}
            label={q.customLabel}
            checked={isCustom}
            onSelect={() => onChange({ ...answer, choice: -1 })}
          />
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */

const initialAnswers: Record<QuestionKey, Answer> = {
  name: { choice: 0, custom: "" },
  address: { choice: 0, custom: "" },
  mobile: { choice: 0, custom: "" },
};

export default function FormApp({ onExit }: { onExit: () => void }) {
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [answers, setAnswers] = useState(initialAnswers);
  const activeRef = useRef<HTMLDivElement>(null);

  const q = questions[step];
  const a = answers[q.key];
  const valid = a.choice >= 0 || a.custom.trim().length > 0;
  const last = step === questions.length - 1;

  const advance = useCallback(() => {
    if (last) setSubmitted(true);
    else setStep((s) => s + 1);
  }, [last]);

  const { progress, begin, cancel } = useHold(advance, valid);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [step]);

  const back = () => {
    cancel();
    if (step === 0) onExit();
    else setStep(step - 1);
  };

  const valueOf = (question: Question) => {
    const ans = answers[question.key];
    return ans.choice >= 0 ? question.saved[ans.choice] : ans.custom.trim();
  };

  if (submitted) {
    return (
      <div className="flex h-full flex-col bg-[#F4F7FF] p-3 text-[#0B1F4B]">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <GazeRing size={56} progress={1} color="#1F4FD8" track="#C9D3EA" strokeWidth={4} />
          <h2 className="mt-4 text-xl font-bold">Details updated</h2>
          <p className="mt-1 text-sm text-[#4B5563]">Your form has been submitted.</p>
          <dl className="mt-5 w-full space-y-2 rounded-2xl border border-[#C9D3EA] bg-white p-3 text-left text-sm">
            {questions.map((question) => (
              <div key={question.key}>
                <dt className="text-xs font-bold text-[#4B5563]">{question.label}</dt>
                <dd className="font-semibold">{valueOf(question)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <button
          onClick={onExit}
          className="h-12 rounded-xl bg-[#0B1F4B] text-sm font-bold text-white hover:bg-[#0B1F4B]/90"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-[#F4F7FF] text-[#0B1F4B]">
      {/* Scrollable form */}
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3">
        {/* Header card */}
        <div className="flex-none overflow-hidden rounded-2xl border border-[#C9D3EA] bg-white">
          <div className="h-1.5 bg-[#1F4FD8]" />
          <div className="px-3 py-2.5">
            <h1 className="text-xl font-bold">Update details</h1>
            <p className="mt-0.5 text-xs text-[#4B5563]">Check your saved details before you submit.</p>
            <p className="mt-1 text-[11px] font-bold text-[#B42318]">* Required</p>
          </div>
        </div>

        {questions.map((question, i) => (
          <div key={question.key} className="flex-none">
            <QuestionCard
              q={question}
              answer={answers[question.key]}
              state={i === step ? "active" : i < step ? "done" : "upcoming"}
              ringProgress={progress}
              onChange={(next) => setAnswers((prev) => ({ ...prev, [question.key]: next }))}
              cardRef={i === step ? activeRef : undefined}
            />
          </div>
        ))}
      </div>

      {/* Bottom bar */}
      <div className="flex-none border-t border-[#C9D3EA] bg-[#F4F7FF] px-3 pb-3 pt-2.5">
        <div className="flex items-center gap-2.5 text-[11px] font-bold text-[#4B5563]">
          <span className="block h-1.5 flex-1 overflow-hidden rounded-full bg-[#C9D3EA]">
            <span
              className="block h-full bg-[#1F4FD8] transition-[width] duration-300"
              style={{ width: `${((step + 1) / questions.length) * 100}%` }}
            />
          </span>
          Question {step + 1} of {questions.length}
        </div>
        <div className="mt-2.5 flex gap-2">
          <button
            onClick={back}
            className="h-12 w-20 flex-none rounded-xl border border-[#C9D3EA] bg-white text-sm font-bold hover:bg-[#EAF0FF]"
          >
            Back
          </button>
          <button
            disabled={!valid}
            onPointerDown={begin}
            onPointerUp={cancel}
            onPointerLeave={cancel}
            onPointerCancel={cancel}
            onKeyDown={(e) => {
              if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                e.preventDefault();
                begin();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === " " || e.key === "Enter") cancel();
            }}
            onBlur={cancel}
            onContextMenu={(e) => e.preventDefault()}
            className="flex h-12 flex-1 touch-none select-none items-center justify-center gap-2 rounded-xl bg-[#0B1F4B] text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <GazeRing size={20} progress={progress} color="#fff" track="rgba(255,255,255,0.35)" strokeWidth={2.5} />
            {last ? "Hold to submit" : "Hold to continue"}
          </button>
        </div>
      </div>
    </div>
  );
}

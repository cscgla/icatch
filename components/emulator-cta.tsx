import Link from "next/link";

/** Under each demo's side panels: the same task, on the full emulator phone. */
export default function EmulatorCta() {
  return (
    <Link
      href="/emulator"
      className="flex min-h-14 items-center justify-center rounded-2xl bg-[#0B1F4B] px-5 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#1F4FD8]"
    >
      Try it in the emulator<span aria-hidden="true">&nbsp;→</span>
    </Link>
  );
}

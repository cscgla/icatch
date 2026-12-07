import Link from "next/link";
import Nav from "@/components/nav";
import Footer from "@/components/footer";

// Data
const stats = [
  { value: "10,664", label: "Strokes happen every day worldwide" },
  { value: "+59%", label: "Increase in strokes among younger adults" },
  { value: "29", label: "Minutes — how fast treatment matters" },
];

const everydayTasks = [
  { title: "Pay with your eyes", desc: "Confirm a payment just by looking." },
  { title: "Send messages", desc: "Dictate and send without typing." },
  { title: "Browse hands-free", desc: "Scroll and tap using eye gestures." },
  { title: "Open any app", desc: "Launch what you need with a glance." },
];

const morePayments = [
  {
    tag: "Forms",
    title: "Fill in forms without typing",
    desc: "Complete checkout and sign-up forms using only your eyes, no keyboard required.",
  },
  {
    tag: "Control",
    title: "Stay in touch on your own",
    desc: "Call, text, and reply to loved ones independently, at your own pace.",
  },
];

function ImagePlaceholder({
  className = "",
  label = "Image",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={`flex items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-100 text-xs font-medium text-slate-400 ${className}`}
    >
      {/* TODO: replace with <Image /> */}
      {label}
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Nav />
      <main>
        {/* Hero */}
        <section className="bg-slate-50">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
            <div>
              <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Control your phone
                <br />
                with your eyes for{" "}
                <span className="text-blue-600">Stroke Survivors</span>
              </h1>
              <p className="mt-5 max-w-md text-base text-slate-600">
                iCatch lets people with limited hand movement use their phone,
                send messages, and pay — all through eye tracking.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/signup"
                  className="rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  Get started
                </Link>
                <Link
                  href="#how-it-works"
                  className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-white"
                >
                  Watch demo
                </Link>
              </div>
            </div>
            <ImagePlaceholder className="aspect-[4/3] w-full" label="Hero visual" />
          </div>
        </section>

        {/* Stats */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-center text-2xl font-bold">
            More people are having strokes
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500">
            The numbers show why accessible technology matters more than ever.
          </p>

          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.value} className="text-center">
                <p className="text-4xl font-bold text-blue-600">{s.value}</p>
                <p className="mt-2 text-sm text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Chart placeholder */}
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-6">
              <p className="text-sm font-semibold text-slate-700">
                Strokes over 5 years
              </p>
              <div className="mt-6 flex items-end gap-4" aria-hidden>
                <div className="flex-1 rounded-t-lg bg-blue-200" style={{ height: 80 }} />
                <div className="flex-1 rounded-t-lg bg-blue-600" style={{ height: 140 }} />
              </div>
            </div>

            {/* Safe Pay Hold banner */}
            <div className="flex flex-col justify-center gap-4 rounded-2xl bg-slate-900 p-6 text-white md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-lg font-bold">
                  Pay with confidence using Safe Pay Hold
                </h3>
                <p className="mt-1 text-sm text-slate-300">
                  Hold your gaze to confirm — no accidental payments.
                </p>
                <Link
                  href="#payments"
                  className="mt-4 inline-block rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-900"
                >
                  Learn more
                </Link>
              </div>
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-blue-500 text-sm font-bold"
                aria-hidden
              >
                2.2s
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="bg-slate-50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="text-center text-2xl font-bold">
              Made for everyday tasks
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500">
              Everything you do on your phone, now possible with your eyes.
            </p>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {everydayTasks.map((t) => (
                <div
                  key={t.title}
                  className="rounded-2xl border border-slate-100 bg-white p-6"
                >
                  <div className="mb-4 h-10 w-10 rounded-lg bg-blue-100" aria-hidden />
                  <h3 className="text-sm font-semibold">{t.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">{t.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Payments */}
        <section id="payments" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid items-center gap-10 md:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                Payments
              </p>
              <h2 className="mt-2 text-2xl font-bold">
                Pay safely with a longer hold
              </h2>
              <p className="mt-3 max-w-md text-sm text-slate-600">
                Safe Pay Hold requires a steady gaze to confirm a purchase, so
                payments only happen when you mean them to.
              </p>
              <Link
                href="#"
                className="mt-4 inline-block text-sm font-semibold text-blue-600 hover:underline"
              >
                See how it works →
              </Link>
            </div>
            <ImagePlaceholder
              className="mx-auto aspect-[9/16] w-full max-w-[260px]"
              label="Phone mockup"
            />
          </div>

          {/* Two sub-features */}
          <div className="mt-16 grid items-center gap-10 md:grid-cols-2">
            <ImagePlaceholder
              className="order-2 aspect-video w-full md:order-1"
              label="Payment card"
            />
            <div className="order-1 md:order-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                Independence
              </p>
              <h2 className="mt-2 text-2xl font-bold">
                Handle payments on your own
              </h2>
              <p className="mt-3 max-w-md text-sm text-slate-600">
                Manage bills and purchases independently with gaze-based
                confirmation built for low hand strength.
              </p>
            </div>
          </div>

          <div className="mt-16 grid items-center gap-10 md:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                Accessibility
              </p>
              <h2 className="mt-2 text-2xl font-bold">
                Steady control with low hand strength
              </h2>
              <p className="mt-3 max-w-md text-sm text-slate-600">
                Calibration adapts to you, so the interface stays reliable even
                with tremors or limited movement.
              </p>
              <Link
                href="#"
                className="mt-4 inline-block text-sm font-semibold text-blue-600 hover:underline"
              >
                Learn more →
              </Link>
            </div>
            <ImagePlaceholder className="aspect-video w-full" label="Calibration grid" />
          </div>
        </section>

        {/* More than payments */}
        <section id="how-it-works" className="bg-slate-50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="text-center text-2xl font-bold">
              More than payments
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-500">
              iCatch helps with the full range of daily phone tasks.
            </p>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {morePayments.map((f) => (
                <div
                  key={f.title}
                  className="grid items-center gap-6 rounded-2xl border border-slate-100 bg-white p-6 sm:grid-cols-2"
                >
                  <ImagePlaceholder className="aspect-square w-full" label={f.tag} />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                      {f.tag}
                    </p>
                    <h3 className="mt-2 text-lg font-bold">{f.title}</h3>
                    <p className="mt-2 text-sm text-slate-500">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="support" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid items-center gap-8 rounded-3xl bg-slate-900 p-8 text-white md:grid-cols-2 md:p-12">
            <div>
              <h2 className="text-2xl font-bold">New to iCatch?</h2>
              <p className="mt-3 max-w-md text-sm text-slate-300">
                Get set up in minutes with a guided walkthrough designed for
                stroke survivors and their carers.
              </p>
              <Link
                href="/signup"
                className="mt-6 inline-block rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                Get started
              </Link>
            </div>
            <ImagePlaceholder
              className="aspect-video w-full border-slate-700 bg-slate-800 text-slate-500"
              label="Walkthrough illustration"
            />
          </div>

          {/* Two info cards */}
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 p-6">
              <h3 className="text-sm font-semibold">
                Supporting someone with iCatch?
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Find resources for carers and family members.
              </p>
              <Link
                href="#"
                className="mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline"
              >
                Carer guide →
              </Link>
            </div>
            <div className="rounded-2xl border border-slate-100 p-6">
              <h3 className="text-sm font-semibold">Working with a clinic?</h3>
              <p className="mt-2 text-sm text-slate-500">
                Learn how to bring iCatch to your patients.
              </p>
              <Link
                href="#"
                className="mt-3 inline-block text-sm font-semibold text-blue-600 hover:underline"
              >
                Contact us →
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
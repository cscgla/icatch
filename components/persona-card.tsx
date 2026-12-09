// Auntie Chen, the persona behind iCatch: shared by the home and caregiver
// pages, linking to the full case study. Phones and tablets get a stacked
// layout with longer insights; large screens get one wide card.

import Image from "next/image";
import Link from "next/link";

const insights = [
  {
    title: "Independence",
    short: "No waiting for someone to be home.",
    long: "She waits for someone to be home, just to send her grandson a gift.",
  },
  {
    title: "Privacy",
    short: "Payments no longer pass through family hands.",
    long: "Every payment she makes passes through her family's hands.",
  },
  {
    title: "Dignity",
    short: "Her choices stay hers to make.",
    long: "She has to rely on others for choices that are hers to make.",
  },
];

const portrait = {
  src: "/images/auntie-chen.png",
  alt: "Illustration of Auntie Chen, an older woman with grey hair and glasses, smiling and giving a thumbs up",
  width: 1287,
  height: 1222,
};

export default function PersonaCard({ className = "" }: { className?: string }) {
  return (
    <section aria-labelledby="persona-title" className={className}>
      {/* Phones and tablets */}
      <div className="mx-auto flex max-w-[640px] flex-col items-start gap-4 px-6 py-8 lg:hidden">
        <p className="text-[15px] font-bold text-brand">Case study · Persona</p>
        <h2 id="persona-title" className="text-[28px] font-extrabold leading-tight tracking-[-0.02em]">
          Auntie Chen knows what she wants to do.
        </h2>
        <p className="text-xl font-extrabold leading-tight tracking-[-0.02em] text-brand">
          Her hand is too weak to do it.
        </p>
        <Image
          src={portrait.src}
          alt={portrait.alt}
          width={portrait.width}
          height={portrait.height}
          sizes="310px"
          className="h-[291px] w-[310px] max-w-full object-cover object-right"
        />
        <p className="text-[17px] leading-relaxed">
          A grandmother and stroke survivor, she finds gripping a phone and tapping small buttons hard
          and tiring. With iCATCH, she can use PayNow by looking.
        </p>
        <Link
          href="/case-study"
          className="flex min-h-[52px] items-center justify-center self-stretch rounded-[14px] bg-brand px-6 font-bold text-white transition-colors hover:bg-brand-dark"
        >
          Read more →
        </Link>

        <div className="flex flex-col gap-3 self-stretch">
          <h3 className="pb-6 pt-1 text-center text-base font-semibold text-slate-600">Core Insights</h3>
          {insights.map((i) => (
            <div key={i.title} className="px-6 pb-5 text-navy">
              <h4 className="mb-1.5 text-xl font-extrabold">{i.title}</h4>
              <p className="text-base leading-normal">{i.long}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Large screens */}
      <div className="mx-auto hidden max-w-[1200px] px-6 lg:block">
        <div className="flex flex-col gap-10 rounded-[32px] border border-[#d6dff5] bg-white px-12 py-10 shadow-[0_12px_32px_rgba(15,27,61,0.08)]">
          <div className="flex items-center gap-14">
            <div className="flex h-80 w-80 shrink-0 items-end justify-center overflow-hidden rounded-3xl">
              <Image
                src={portrait.src}
                alt={portrait.alt}
                width={portrait.width}
                height={portrait.height}
                sizes="320px"
                className="h-80 w-80 object-contain"
              />
            </div>
            <div className="flex flex-col items-start gap-[18px]">
              <p className="text-sm font-bold uppercase tracking-[0.08em] text-brand">
                Persona · Auntie Chen
              </p>
              <h2 className="text-[40px] font-extrabold leading-[1.12] tracking-[-0.02em]">
                Auntie Chen knows what she wants to do.{" "}
                <span className="text-brand">Her hand is too weak to do it.</span>
              </h2>
              <p className="max-w-[560px] text-lg leading-normal text-slate-600">
                A stroke survivor who finds tapping small buttons tiring. With iCATCH, she pays with
                PayNow by looking.
              </p>
              <Link
                href="/case-study"
                className="mt-1.5 flex h-12 items-center rounded-3xl bg-brand px-[26px] font-bold text-white transition-colors hover:bg-brand-dark"
              >
                Read the case study
              </Link>
            </div>
          </div>
          <dl className="flex gap-10">
            {insights.map((i) => (
              <div key={i.title} className="flex-1 border-t-2 border-[#d6dff5] pt-3.5">
                <dt className="mb-1 text-lg font-extrabold">{i.title}</dt>
                <dd className="text-[15px] leading-normal text-slate-600">{i.short}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

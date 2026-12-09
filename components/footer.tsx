import { cacheLife } from 'next/cache';
import Link from "next/link";
import Image from "next/image";
import HackathonNotice from "@/components/hackathon-notice";

const footerLinkClass =
  "text-[17px] font-semibold text-ink transition-colors hover:text-brand sm:text-lg";

// Listed column by column: three columns of two on wider screens,
// a two-column grid on phones. An entry without an href opens the hackathon notice
// (the page isn't written yet).
const footerLinks: { label: string; href?: string }[] = [
  { label: "Safety" },
  { label: "Help centre" },
  { label: "For caregivers", href: "/caregivers" },
  { label: "For clinicians", href: "/caregivers#clinicians" },
  { label: "Accessibility" },
  { label: "Contact us", href: "#help" },
];

const legalLinks = ["Terms of use", "Privacy statement", "Accessibility statement"];

async function getCurrentYear() {
  'use cache';
  cacheLife('days'); // Optional: revalidates daily so it updates on New Year's
  return new Date().getFullYear();
}

export default async function Footer() {
  const currentYear = await getCurrentYear();

  return (
    <footer id="help" className="border-t border-slate-200 bg-haze">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 pb-8 pt-10 sm:gap-12 sm:px-6 sm:pb-10 sm:pt-16">
        <div className="flex flex-col gap-8 sm:flex-row sm:flex-wrap sm:justify-between sm:gap-10">
          <Link href="/" aria-label="iCatch home" className="self-start">
            <Image src="/iCatch.png" alt="iCatch" width={140} height={40} />
          </Link>

          <ul className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-flow-col sm:grid-cols-none sm:grid-rows-2 sm:gap-x-16 sm:gap-y-3">
            {footerLinks.map((link) => (
              <li key={link.label}>
                {link.href ? (
                  <Link href={link.href} className={footerLinkClass}>
                    {link.label}
                  </Link>
                ) : (
                  <HackathonNotice topic={link.label} className={footerLinkClass} />
                )}
              </li>
            ))}
          </ul>
        </div>

        <div id="accessibility" className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:flex-wrap sm:justify-between sm:gap-4 sm:pt-6">
          <div className="flex flex-wrap gap-x-5 gap-y-2 sm:gap-6">
            {legalLinks.map((label) => (
              <HackathonNotice key={label} topic={label} className="text-sm text-slate-600 hover:text-ink" />
            ))}
          </div>
          <span className="text-sm text-slate-600">© {currentYear} iCatch</span>
        </div>
      </div>
    </footer>
  );
}

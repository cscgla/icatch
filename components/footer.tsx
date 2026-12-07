import { cacheLife } from 'next/cache';
import Link from "next/link";
import Image from "next/image";

const footerCols = [
  [
    { label: "Safety", href: "#safety" },
    { label: "Help centre", href: "#help" },
  ],
  [
    { label: "For caregivers", href: "#caregivers" },
    { label: "For clinicians", href: "#clinicians" },
  ],
  [
    { label: "Accessibility", href: "#accessibility" },
    { label: "Contact us", href: "#help" },
  ],
];

const legalLinks = [
  { label: "Terms of use", href: "#help" },
  { label: "Privacy statement", href: "#help" },
  { label: "Accessibility statement", href: "#accessibility" },
];

async function getCurrentYear() {
  'use cache';
  cacheLife('days'); // Optional: revalidates daily so it updates on New Year's
  return new Date().getFullYear();
}

export default async function Footer() {
  const currentYear = await getCurrentYear();

  return (
    <footer id="help" className="border-t border-slate-200 bg-haze">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-12 px-6 pb-10 pt-16">
        <div className="flex flex-wrap justify-between gap-10">
          <Link href="/" aria-label="iCatch home" className="self-start">
            <Image src="/iCatch.png" alt="iCatch" width={140} height={40} className="h-10 w-auto" />
          </Link>

          <div className="flex flex-wrap gap-16">
            {footerCols.map((col, i) => (
              <ul key={i} className="flex flex-col gap-3">
                {col.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-lg font-semibold text-ink transition-colors hover:text-brand"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>

        <div id="accessibility" className="flex flex-wrap justify-between gap-4 border-t border-line pt-6">
          <div className="flex flex-wrap gap-6">
            {legalLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-sm text-slate-600 hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <span className="text-sm text-slate-600">© {currentYear} iCatch</span>
        </div>
      </div>
    </footer>
  );
}

import { cacheLife } from 'next/cache';
import Link from "next/link";
import Image from "next/image";

const footerCols = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Payments", href: "#payments" },
      { label: "How it works", href: "#how-it-works" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "#" },
      { label: "Careers", href: "#" },
      { label: "Contact", href: "#" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help center", href: "#" },
      { label: "Accessibility", href: "#" },
      { label: "Privacy", href: "#" },
    ],
  },
];

async function getCurrentYear() {
  'use cache';
  cacheLife('days'); // Optional: revalidates daily so it updates on New Year's
  return new Date().getFullYear();
}

export default async function Footer() {
  const currentYear = await getCurrentYear();

  return (
    <footer className="border-t border-slate-100 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2">
              <Image
                src="/iCatch.png"
                alt="iCatch logo"
                width={120}
                height={32}
                className=""
              />
            </Link>
            <p className="mt-3 max-w-xs text-sm text-slate-500">
              Control your phone with your eyes. Made for everyone.
            </p>
          </div>

          {footerCols.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-slate-900">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-slate-500 transition-colors hover:text-slate-900"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row">
          <p className="text-xs text-slate-400">
            © {currentYear} iCatch. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            {/* TODO: social icons */}
            <Link href="#" className="text-xs text-slate-400 hover:text-slate-600">
              Privacy
            </Link>
            <Link href="#" className="text-xs text-slate-400 hover:text-slate-600">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
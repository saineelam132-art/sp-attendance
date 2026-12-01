import Link from "next/link";
import { SITE } from "@/lib/site";
import { NAV_LINKS } from "./nav-links";

/** Footer shown at the bottom of every page. */
export function SiteFooter() {
  return (
    <footer className="mt-16 bg-navy-950 text-navy-100">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-bold text-white">{SITE.chapterName}</p>
          <p className="mt-1 text-sm">{SITE.collegeName}</p>
          <p className="text-sm">{SITE.city}</p>
        </div>
        <nav aria-label="Footer">
          <p className="text-sm font-semibold uppercase tracking-wide text-ice-200">Links</p>
          <ul className="mt-2 space-y-1 text-sm">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="hover:text-white hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/login" className="hover:text-white hover:underline">
                Staff login
              </Link>
            </li>
          </ul>
        </nav>
        <div className="text-sm">
          <p className="font-semibold uppercase tracking-wide text-ice-200">Privacy</p>
          <p className="mt-2">
            We never show roll numbers, phone numbers or email addresses publicly. Volunteer
            details are only visible to the chapter&apos;s coordinators and faculty.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-navy-100/80">
        © {new Date().getFullYear()} {SITE.chapterName}, GVPCE
      </div>
    </footer>
  );
}

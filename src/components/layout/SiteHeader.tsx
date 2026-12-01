"use client";

/**
 * SITE HEADER — logo, chapter name and menu.
 *
 * "use client" means this component runs in the browser, because it has a
 * menu button that opens and closes (it needs to remember "open or closed").
 */
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SITE } from "@/lib/site";
import { CloseIcon, MenuIcon } from "@/components/icons";
import { NAV_LINKS, isActive } from "./nav-links";

export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const staffLink = signedIn ? { href: "/admin", label: "Staff dashboard" } : { href: "/login", label: "Staff login" };
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-navy-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Logo + name (links to Home) */}
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <Image
            src={SITE.logoPath}
            alt="Gayatri Vidya Parishad College of Engineering logo"
            width={44}
            height={44}
            className="size-11 shrink-0 rounded-full"
            priority
          />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-bold text-navy-900 sm:text-base">
              {SITE.chapterName}
            </span>
            <span className="block truncate text-xs text-navy-700">
              {SITE.collegeShort}, {SITE.city}
            </span>
          </span>
        </Link>

        {/* Desktop menu */}
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
              className={`rounded-full px-3 py-2 text-sm font-medium transition-colors ${
                isActive(pathname, link.href)
                  ? "bg-ice-100 text-navy-900"
                  : "text-navy-800 hover:bg-navy-50"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href={staffLink.href}
            className="ml-2 rounded-full border-2 border-navy-900 px-4 py-1.5 text-sm font-semibold text-navy-900 hover:bg-navy-50"
          >
            {staffLink.label}
          </Link>
        </nav>

        {/* Phone menu button */}
        <button
          type="button"
          className="inline-flex size-11 items-center justify-center rounded-full text-navy-900 hover:bg-navy-50 md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <CloseIcon className="size-6" /> : <MenuIcon className="size-6" />}
          <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
        </button>
      </div>

      {/* Phone menu (slides down) */}
      {menuOpen && (
        <nav id="mobile-menu" aria-label="Main" className="border-t border-navy-100 bg-white md:hidden">
          <ul className="mx-auto flex max-w-6xl flex-col px-4 py-2">
            {[...NAV_LINKS, staffLink].map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActive(pathname, link.href) ? "page" : undefined}
                  onClick={() => setMenuOpen(false)} // close the menu after choosing a page
                  className={`flex min-h-12 items-center rounded-lg px-3 text-base font-medium ${
                    isActive(pathname, link.href) ? "bg-ice-100 text-navy-900" : "text-navy-800"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

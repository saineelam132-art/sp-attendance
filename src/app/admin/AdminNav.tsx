"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { StaffRole } from "@/lib/types";

/** Tabs across the top of the staff area. Admin-only tabs are hidden from others. */
const LINKS: { href: string; label: string; adminOnly?: boolean }[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/events", label: "Events", adminOnly: true },
  { href: "/admin/letters", label: "Letter templates", adminOnly: true },
  { href: "/admin/branches", label: "Branches & advisors", adminOnly: true },
  { href: "/admin/staff", label: "Staff", adminOnly: true },
  { href: "/admin/settings", label: "Settings", adminOnly: true },
  { href: "/admin/activity", label: "Activity log", adminOnly: true },
  { href: "/admin/account", label: "My account" },
];

export function AdminNav({ role }: { role: StaffRole }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : href === "/admin/letters" ? pathname === href : pathname.startsWith(href);

  return (
    <nav aria-label="Staff" className="-mx-4 overflow-x-auto px-4">
      <ul className="flex gap-1 whitespace-nowrap">
        {LINKS.filter((l) => !l.adminOnly || role === "admin").map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${
                isActive(l.href) ? "bg-white text-navy-900" : "text-navy-100 hover:bg-white/10"
              }`}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

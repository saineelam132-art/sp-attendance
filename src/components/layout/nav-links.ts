/** The menu links shown in the header (desktop) and the slide-down menu (phone). */
export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/check-status", label: "Check status" },
  { href: "/verify", label: "Verify letter" },
];

/** True if the link should be highlighted for the current page. */
export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

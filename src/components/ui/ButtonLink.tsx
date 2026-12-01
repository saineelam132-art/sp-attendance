import Link from "next/link";

/**
 * A link that looks like a button.
 *
 * variant:
 *   "primary"   → light orange (main action, e.g. "Submit attendance")
 *   "secondary" → navy outline
 *   "onDark"    → white outline, for use on the navy hero
 *
 * All buttons are at least 44px tall so they are easy to tap on a phone.
 */
const VARIANTS = {
  primary: "bg-flame-400 text-navy-950 hover:bg-flame-300 shadow-sm",
  secondary: "border-2 border-navy-900 text-navy-900 hover:bg-navy-50",
  onDark: "border-2 border-white/70 text-white hover:bg-white/10",
} as const;

export function ButtonLink({
  href,
  variant = "primary",
  className = "",
  children,
}: {
  href: string;
  variant?: keyof typeof VARIANTS;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-base font-semibold transition-colors ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}

"use client";

/**
 * Shown if something goes wrong while loading a page (e.g. the database
 * is unreachable). Gives a friendly message and a "Try again" button
 * instead of a blank screen.
 */
import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error); // shows up in the Vercel logs
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-sm font-semibold text-flame-700 uppercase">Something went wrong</p>
      <h1 className="mt-2 text-3xl font-bold text-navy-900">Sorry — this page couldn&apos;t load</h1>
      <p className="mt-3 text-slate-600">Please try again in a moment. If it keeps happening, tell the ISHRAE chapter team.</p>
      {error.digest && <p className="mt-2 text-xs text-slate-400">Error code: {error.digest}</p>}
      <div className="mt-6 flex justify-center gap-3">
        <button onClick={reset} className="min-h-11 rounded-full bg-flame-400 px-5 font-semibold text-navy-950 hover:bg-flame-300">
          Try again
        </button>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-full border-2 border-navy-900 px-5 font-semibold text-navy-900 hover:bg-navy-50">
          Home
        </Link>
      </div>
    </div>
  );
}

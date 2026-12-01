import { Container } from "./Container";
import { ButtonLink } from "./ui/ButtonLink";

/**
 * A friendly placeholder for pages that will be built in a later phase.
 * It keeps every menu link working while we build step by step.
 */
export function ComingSoon({
  title,
  description,
  phase,
}: {
  title: string;
  description: string;
  phase: number;
}) {
  return (
    <Container className="py-16">
      <div className="mx-auto max-w-xl rounded-2xl border border-navy-100 bg-ice-50 p-8 text-center">
        <p className="text-sm font-semibold text-ice-600 uppercase">Coming in Phase {phase}</p>
        <h1 className="mt-2 text-2xl font-bold text-navy-900">{title}</h1>
        <p className="mt-3 text-slate-700">{description}</p>
        <ButtonLink href="/events" className="mt-6">
          Browse events
        </ButtonLink>
      </div>
    </Container>
  );
}

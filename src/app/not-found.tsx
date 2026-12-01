import { Container } from "@/components/Container";
import { ButtonLink } from "@/components/ui/ButtonLink";

/** Shown when a page or event doesn't exist (404). */
export default function NotFound() {
  return (
    <Container className="py-20 text-center">
      <p className="text-sm font-semibold text-ice-600 uppercase">404</p>
      <h1 className="mt-2 text-3xl font-bold text-navy-900">Page not found</h1>
      <p className="mt-3 text-slate-600">The page or event you are looking for doesn&apos;t exist or has moved.</p>
      <ButtonLink href="/events" className="mt-6">
        See all events
      </ButtonLink>
    </Container>
  );
}

import { LinkButton } from "@/components/link-button";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pt-16 pb-16 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight">This page does not exist</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          The address may be wrong, or the page has moved.
        </p>
        <LinkButton href="/" size="lg" className="mt-8 h-11 px-5 text-base">
          Go to your courses
        </LinkButton>
      </main>
    </>
  );
}

import { cn } from "cn";

const SHELL = `
  M17 41.7C19.5 45.9 23.7 49.1 28.6 50.6C33.6 52 39.2 51.5 44 49.1
  C48.8 46.7 52.8 42.4 54.8 37C56.9 31.7 56.8 25.5 54.6 19.9
  C52.3 14.4 47.9 9.6 42.1 6.9C36.4 4.2 29.5 3.6 23.1 5.7C16.8 7.7 11.1 12.2 7.6 18.3
  C4.1 24.4 2.9 32.1 4.6 39.3C6.3 46.5 10.8 53.3 17.3 57.7A3.8 3.8 0 0 0 21.1 51.1
  C16.1 47.9 12.5 42.8 11.1 37.3C9.7 31.8 10.5 25.8 13.1 21
  C15.8 16.2 20.2 12.5 25.2 10.8C30.2 9.2 35.7 9.5 40.3 11.6
  C44.9 13.6 48.6 17.4 50.5 21.9C52.4 26.4 52.5 31.5 50.9 35.9
  C49.3 40.3 46.1 43.9 42.1 46C38.1 48 33.5 48.5 29.4 47.3C25.2 46.2 21.6 43.5 19.5 40
  A1.5 1.5 0 0 0 17 41.7Z`;

/** A shell with a prompt inside. `src/app/icon.svg` is the bolder version for browser tabs. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("size-6 shrink-0", className)}
    >
      <path d={SHELL} className="fill-current" />
      <path d="m25.5 23.5 7 7-7 7" className="stroke-current" />
      <path d="M35 37.5h6.5" className="stroke-success" />
    </svg>
  );
}

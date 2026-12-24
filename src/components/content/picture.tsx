"use client";

import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useImage } from "@/storage/assets";
import { useCourse } from "./course-context";

/** A course image that opens full size when pressed, or a plain one. */
export function Picture({
  src,
  alt = "",
  isPlain,
}: {
  src?: string;
  alt?: string;
  isPlain?: boolean;
}) {
  const image = useImage(useCourse(), src);
  if (image.status === "loading") {
    return <span className="my-6 block h-48 animate-pulse rounded-lg bg-card" />;
  }
  if (image.status === "missing") {
    return <span className="my-6 block text-muted-foreground">Missing image: {alt || src}</span>;
  }
  if (isPlain) {
    return (
      <img
        src={image.value}
        alt={alt}
        draggable={false}
        className="my-1 block h-auto max-w-full rounded-md"
      />
    );
  }
  return (
    <Dialog>
      <DialogTrigger
        className="my-6 block w-fit max-w-full cursor-zoom-in overflow-hidden rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label={alt ? `Enlarge image: ${alt}` : "Enlarge image"}
      >
        <img src={image.value} alt={alt} className="block h-auto max-w-full" />
      </DialogTrigger>
      <DialogContent className="grid h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none place-items-center-safe overflow-auto overscroll-contain p-2 sm:max-w-none">
        <DialogTitle className="sr-only">{alt || "Image"}</DialogTitle>
        <img
          src={image.value}
          alt={alt}
          // A screen fits it whole. On a phone it grows past the edges and scrolls.
          className="max-w-[64rem] object-contain lg:max-h-full lg:max-w-full"
        />
      </DialogContent>
    </Dialog>
  );
}

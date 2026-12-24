"use client";

import { Accessibility, PointerSensor, type DragDropManagerInput } from "@dnd-kit/dom";
import { DragDropProvider } from "@dnd-kit/react";
import { cn } from "cn";
import { Check, X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

/** Whether a checked part is right, as an icon with a name, so color is never the only signal. */
export function Mark({ correct, className }: { correct: boolean; className?: string }) {
  const Icon = correct ? Check : X;
  return (
    <Icon
      role="img"
      aria-label={correct ? "Right" : "Wrong"}
      strokeWidth={2.75}
      className={cn("size-5 shrink-0", correct ? "text-success" : "text-destructive", className)}
    />
  );
}

/** Border and background of a checked part. */
export const markedBox = (correct: boolean) =>
  correct ? "border-success/60 bg-success/10" : "border-destructive/60 bg-destructive/10";

/** One line of the right answer. When the learner had it wrong, the note says what they did. */
export function CheckedRow({
  correct,
  note,
  children,
}: {
  correct: boolean;
  note: ReactNode;
  children: ReactNode;
}) {
  return (
    <li
      className={cn(
        "flex min-h-13 items-center gap-3 rounded-lg border px-4 py-2.5",
        markedBox(correct),
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex gap-3">{children}</div>
        {!correct && <div className="mt-1 text-[0.9375rem] text-muted-foreground">{note}</div>}
      </div>
      <Mark correct={correct} />
    </li>
  );
}

/** The look of anything a learner can pick up, press or place. */
export const pieceClasses =
  "rounded-lg border border-input bg-card text-base outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 enabled:hover:border-foreground/40 enabled:hover:bg-muted enabled:active:bg-muted";

const withoutAnnouncements: DragDropManagerInput["plugins"] = (defaults) =>
  defaults.filter((plugin) => plugin !== Accessibility);

/**
 * Dragging with a pointer. Every question also works by pressing its pieces, which is how the
 * keyboard and screen readers use them, so the library's own keyboard mode stays off.
 */
export function DragArea(
  props: Omit<ComponentProps<typeof DragDropProvider>, "sensors" | "plugins">,
) {
  return <DragDropProvider sensors={[PointerSensor]} plugins={withoutAnnouncements} {...props} />;
}

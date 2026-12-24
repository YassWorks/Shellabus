"use client";

import { CircleHelp } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { isTyping } from "./shortcuts";

const SHORTCUTS = [
  [["Enter"], "Check the answer, then continue"],
  [["1", "9"], "Pick an option"],
  [["Tab"], "Move between the parts of a question"],
  [["Space"], "Press the focused part"],
  [["?"], "Open this window"],
] as const;

/** Shortcuts and where data lives. Opens with the button or with `?`. */
export function HelpDialog({ className }: { className?: string }) {
  const [isOpen, setOpen] = useState(false);
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "?" && !isTyping(event)) setOpen(true);
  });
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  return (
    <>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Help"
        className={className}
        onClick={() => setOpen(true)}
      >
        <CircleHelp />
      </Button>
      <Dialog open={isOpen} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl">Help</DialogTitle>
            <DialogDescription className="text-base">
              Everything works with the mouse, by touch and with the keyboard alone.
            </DialogDescription>
          </DialogHeader>
          <section>
            <h3 className="mb-2 text-base font-semibold">Keyboard shortcuts</h3>
            <dl className="divide-y text-base">
              {SHORTCUTS.map(([keys, action]) => (
                <div key={action} className="flex items-center justify-between gap-4 py-2">
                  <dt>{action}</dt>
                  <dd className="flex shrink-0 items-center gap-1 text-muted-foreground">
                    <Kbd>{keys[0]}</Kbd>
                    {keys[1] && (
                      <>
                        to <Kbd>{keys[1]}</Kbd>
                      </>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h3 className="mb-2 text-base font-semibold">Where your courses live</h3>
            <p className="text-base leading-relaxed text-muted-foreground">
              Courses and progress stay in this browser and are never uploaded. Safari can clear
              them when you have not visited for a while, and private windows forget everything when
              they close. To be safe, keep the zip and export your progress from the course page.
            </p>
          </section>
        </DialogContent>
      </Dialog>
    </>
  );
}

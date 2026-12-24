"use client";

import { Check, Copy, OctagonX, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { count } from "@/core/count";
import { groupByFile, hasErrors, problemsAsText, type Problem } from "@/core/problem";

/** Everything wrong with a course, grouped by file. */
export function ProblemDialog({ problems, onClose }: { problems: Problem[]; onClose(): void }) {
  const failed = hasErrors(problems);
  const errors = problems.filter(({ severity }) => severity === "error").length;
  const warnings = problems.length - errors;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[min(44rem,calc(100dvh-2rem))] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b p-5 pe-12">
          <DialogTitle className="text-lg">
            {failed ? "This course has problems" : "Suggestions for this course"}
          </DialogTitle>
          <DialogDescription className="text-base">
            {failed
              ? `Nothing was added or changed. Fix ${count(errors, "error")}${warnings ? ` (and look at ${count(warnings, "warning")})` : ""}, then try again.`
              : `The course works. ${count(warnings, "warning")} could make it better.`}
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto overscroll-contain p-5" tabIndex={0}>
          {groupByFile(problems).map(([file, group]) => (
            <section key={file} className="mb-6 last:mb-0">
              <h3 className="mb-2 font-mono text-sm break-all">{file || "The whole course"}</h3>
              <ul className="flex flex-col gap-3">
                {group.map((problem, i) => (
                  <ProblemItem key={i} {...problem} />
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t p-4">
          <CopyButton text={problemsAsText(problems)} />
          <Button size="lg" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ProblemItem({ severity, line, message, fix }: Problem) {
  const Icon = severity === "error" ? OctagonX : TriangleAlert;
  return (
    <li className="flex gap-3 text-base leading-snug">
      <Icon
        aria-label={severity === "error" ? "Error" : "Warning"}
        className={`mt-0.5 size-4 shrink-0 ${severity === "error" ? "text-destructive" : "text-warning"}`}
      />
      <div className="min-w-0 break-words">
        {line !== undefined && <span className="text-muted-foreground">Line {line}: </span>}
        <CodeText text={message} /> <CodeText text={fix} className="text-muted-foreground" />
      </div>
    </li>
  );
}

/** Text in which `backticks` mark code. */
function CodeText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={className}>
      {text.split(/`([^`]+)`/).map((part, i) =>
        i % 2 === 1 ? (
          <code key={i} className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em]">
            {part}
          </code>
        ) : (
          part
        ),
      )}
    </span>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size="lg"
      variant="outline"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }}
    >
      {copied ? <Check /> : <Copy />}
      <span aria-live="polite">{copied ? "Copied" : "Copy errors for your AI agent"}</span>
    </Button>
  );
}

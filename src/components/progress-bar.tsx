import { cn } from "cn";
import { Progress } from "@/components/ui/progress";
import type { Completion } from "@/core/course";

/** A bar with the lesson count as its accessible name. */
export function ProgressBar({
  completion: { done, total, percent },
  className,
}: {
  completion: Completion;
  className?: string;
}) {
  return (
    <Progress
      value={percent}
      aria-label={`${done} of ${total} lessons complete`}
      className={cn("w-full", className)}
    />
  );
}

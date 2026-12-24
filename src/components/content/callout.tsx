import { ChevronRight, FlaskConical, Lightbulb, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import type { CalloutKind } from "@/core/markdown/remark";

const STYLES = {
  tip: {
    icon: Lightbulb,
    label: "Tip",
    box: "border-success/30 bg-success/8",
    tone: "text-success",
  },
  warning: {
    icon: TriangleAlert,
    label: "Warning",
    box: "border-warning/30 bg-warning/8",
    tone: "text-warning",
  },
  example: { icon: FlaskConical, label: "Example", box: "bg-card", tone: "text-muted-foreground" },
};

export function Callout({
  kind,
  title,
  children,
}: {
  kind: CalloutKind;
  title?: string;
  children?: ReactNode;
}) {
  if (kind === "details") {
    return (
      <details className="callout group rounded-lg border">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-lg px-4 py-2 font-medium outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90 rtl:rotate-180 rtl:group-open:rotate-90" />
          {title ?? "More detail"}
        </summary>
        <div className="flow px-4 pb-4 sm:ps-10">{children}</div>
      </details>
    );
  }
  const { icon: Icon, label, box, tone } = STYLES[kind];
  return (
    <aside
      className={`callout grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 rounded-lg border p-4 ${box}`}
      aria-label={title ?? label}
    >
      <Icon className={`mt-1 size-5 ${tone}`} aria-hidden />
      {title && <p className="my-0! font-semibold">{title}</p>}
      {/* Under a title, the text takes the full width on phones. */}
      <div className={title ? "flow col-span-2 mt-1.5 sm:col-span-1 sm:col-start-2" : "flow"}>
        {children}
      </div>
    </aside>
  );
}

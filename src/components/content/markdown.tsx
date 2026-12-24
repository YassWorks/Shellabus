"use client";

import { cn } from "cn";
import type { Element } from "hast";
import { toString } from "mdast-util-to-string";
import { use, useEffect, useState, type ComponentProps, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import type { PluggableList } from "unified";
import { ErrorBoundary } from "@/components/error-boundary";
import { LINK_PROTOCOL, remarkPlugins, type CalloutKind } from "@/core/markdown/remark";
import { BlankSlotsContext, rehypeBlanks, TextWithBlanks } from "./blanks";
import { Callout } from "./callout";
import { CodeBlock } from "./code-block";
import { useCourse } from "./course-context";
import { Diagram } from "./diagram";
import { Embed } from "./embed";
import { Picture } from "./picture";

/** Course markdown: lessons, prompts, options, hints and explanations all go through here. */
export function Markdown({
  source,
  className,
  isPiece,
}: {
  source: string;
  className?: string;
  /** Text on something the learner presses or drags, where a picture cannot be a button too. */
  isPiece?: boolean;
}) {
  const { language, direction } = useCourse();
  const slots = use(BlankSlotsContext);
  const katex = useKatex(source);
  const rehypePlugins: PluggableList = [
    ...(katex ? [[katex, { trust: false, strict: "ignore" }] as [typeof katex, object]] : []),
    ...(slots ? [[rehypeBlanks, slots] as [typeof rehypeBlanks, typeof slots]] : []),
  ];
  return (
    <div className={cn("content", className)} lang={language} dir={direction}>
      <ReactMarkdown
        skipHtml
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        urlTransform={(url, key) => (key === "src" || LINK_PROTOCOL.test(url) ? url : "")}
        components={isPiece ? pieceComponents : components}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}

type Katex = (typeof import("./katex"))["default"];

function useKatex(source: string): Katex | undefined {
  const [katex, setKatex] = useState<Katex>();
  const isNeeded = source.includes("$$");
  useEffect(() => {
    if (isNeeded) void import("./katex").then((module) => setKatex(() => module.default));
  }, [isNeeded]);
  return isNeeded ? katex : undefined;
}

const Broken = ({ what }: { what: string }) => (
  <p className="my-6 text-muted-foreground">This {what} could not be shown.</p>
);

const components: Components & Record<string, (props: never) => ReactNode> = {
  a: ({ href, children }) =>
    href ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  img: ({ src, alt }) => <Picture src={typeof src === "string" ? src : undefined} alt={alt} />,
  // The only inputs in markdown are the boxes of task lists.
  input: ({ checked }) => (
    <input type="checkbox" disabled checked={checked} aria-label={checked ? "Done" : "Not done"} />
  ),
  pre: ({ node, children }) => <Preformatted node={node}>{children}</Preformatted>,
  table: ({ children }) => (
    <div className="table-scroll" tabIndex={0} role="group" aria-label="Table">
      <table>{children}</table>
    </div>
  ),
  callout: ({
    kind,
    title,
    children,
  }: {
    kind: CalloutKind;
    title?: string;
    children?: ReactNode;
  }) => (
    <Callout kind={kind} title={title}>
      {children}
    </Callout>
  ),
  "html-embed": (props: ComponentProps<typeof Embed>) => (
    <ErrorBoundary fallback={<Broken what="interactive part" />}>
      <Embed src={props.src} height={props.height} title={props.title} />
    </ErrorBoundary>
  ),
  "blank-text": ({ children }: { children?: ReactNode }) =>
    typeof children === "string" ? <TextWithBlanks text={children} /> : children,
};

const pieceComponents: Components = {
  ...components,
  img: ({ src, alt }) => (
    <Picture src={typeof src === "string" ? src : undefined} alt={alt} isPlain />
  ),
};

/** A fenced block: a diagram, or highlighted code. */
function Preformatted({ node, children }: { node?: Element; children?: ReactNode }) {
  const code = node?.children.find((child) => child.type === "element" && child.tagName === "code");
  if (code?.type !== "element") return <pre>{children}</pre>;
  const classes = code.properties.className;
  const language = (Array.isArray(classes) ? classes : [])
    .map(String)
    .find((name) => name.startsWith("language-"))
    ?.slice("language-".length);
  const source = toString(code).replace(/\n$/, "");
  if (language === "mermaid") {
    return (
      <ErrorBoundary fallback={<CodeBlock code={source} />}>
        <Diagram source={source} />
      </ErrorBoundary>
    );
  }
  return <CodeBlock code={source} language={language === "math" ? "latex" : language} />;
}

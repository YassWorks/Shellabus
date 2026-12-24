import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ChevronDown } from "lucide-react";
import { toString } from "mdast-util-to-string";
import type { Metadata } from "next";
import { Markdown } from "@/components/content/markdown";
import { SiteHeader } from "@/components/site-header";
import { parseMarkdown } from "@/core/markdown/remark";

export const metadata: Metadata = {
  title: "Course format",
  description: "How to write a course: files, lessons and all seven question types.",
};

interface Section {
  id: string;
  title: string;
  source: string;
}

/** Splits the document at its second-level headings. */
function readSections(source: string): { title: string; intro: string; sections: Section[] } {
  const headings = parseMarkdown(source).children.filter((node) => node.type === "heading");
  const [first, ...rest] = headings.filter(({ depth }) => depth <= 2);
  const starts = rest.map(({ position }) => position!.start.offset!);
  return {
    title: toString(first),
    intro: source.slice(first!.position!.end.offset, starts[0]),
    sections: rest.map((heading, i) => {
      const title = toString(heading);
      return {
        id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        title,
        source: source.slice(starts[i], starts[i + 1]),
      };
    }),
  };
}

export default async function FormatPage() {
  const source = await readFile(join(process.cwd(), "docs/FORMAT.md"), "utf8");
  const { title, intro, sections } = readSections(source);
  const links = (
    <ul className="flex flex-col">
      {sections.map((section) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className="flex min-h-9 items-center rounded-md text-base text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:min-h-11"
          >
            {section.title}
          </a>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <SiteHeader />
      <div className="mx-auto grid max-w-6xl gap-x-14 px-4 pt-6 pb-20 sm:px-6 sm:pt-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className="max-lg:hidden">
          <div className="sticky top-10">{links}</div>
        </nav>
        <main className="max-w-[46rem] min-w-0 text-[1.0625rem]">
          <h1 className="text-4xl leading-tight font-semibold tracking-tight">{title}</h1>
          <Markdown source={intro} className="mt-4 text-lg" />
          <details className="group mt-6 rounded-lg border px-4 lg:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">
              On this page
              <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <nav aria-label="On this page" className="pb-3">
              {links}
            </nav>
          </details>
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-6 pt-12">
              <Markdown source={section.source} />
            </section>
          ))}
        </main>
      </div>
    </>
  );
}

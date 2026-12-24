# Decisions

One line for each choice the project had to make. Newest at the bottom of each list.

## Format and validation

- Question schemas, graders and printed forms live in `src/questions/<type>/definition.ts`, next to the component. `src/core/grade` holds what they share: text comparison and shuffling. Adding a type is one folder and two registry lines.
- Inline directives are switched off in the markdown parser, so `localhost:port` is never parsed as one. Unknown block directives are turned back into their source text and reported.
- Folder names after the number follow the same rule as course IDs: lowercase letters, digits and hyphens. They end up in URLs and in saved progress.
- mermaid 13 parses diagrams without a browser, so `validate` checks every diagram in full and reports the broken line. Formulas are checked with KaTeX in the same way.
- The parsers for diagrams and formulas load only when a course uses them.
- A missing asset, a broken diagram and a broken formula are errors, because the learner would see a hole. Style problems are warnings.
- Two whole numbers are compared exactly. Every other pair of numbers gets a margin of one part in ten billion.
- `mod` returns a result with the sign of the divisor, as in mathematics: `-1 mod 5` is 4.
- A constant or a closing bracket followed by a digit, such as `(2)3`, is an error and not a multiplication, because it is nearly always a typo.

## The course tool

- The bundle uses the browser builds of its libraries, so it runs the same code as the app.
- `reader`, `answers` and `pack` write next to the course folder. `--out` changes that.
- `audit` looks for core concepts that were cut in `report.md`, a draft of the final report in the working folder.
- `audit` also fails when a question tests a concept before the lesson that teaches it, and when a concept has no source or an added basic has no reason.
- The same course always packs into the same bytes.

## The app

- The app is dark only. There is no theme switch, no light theme and no system mode.
- The top bar of a lesson holds a dot for each lesson of the chapter, a chapter picker, a lesson picker and an arrow to the next lesson. There is no sidebar. On a phone, one button opens the outline as a sheet, and tabs switch between the lesson and its questions.
- A checked answer is shown in place: the same options, items and lines, marked right or wrong, with the correct position or partner next to each mistake.
- An HTML file from a course gets the colors and fonts of the app only if it uses at least one of their variables. A file that uses none is shown unchanged on a white page.
- Match, order and categorize work by dragging, by selecting one thing and then another, and with the keyboard. All three ways lead to the same actions.
- The library stays in sync between tabs, not only the progress.
- The celebration of a chapter leads to the next open lesson, and the one of the course back to the course page.
- Help and shortcuts are one dialog, open to every page and not only to lessons.
- The course format has its own page in the app, made from `docs/FORMAT.md`.

## Security

- The content security policy allows inline scripts and styles. A frame made with `srcdoc` inherits the policy of the page, so without this no interactive file could run. Next.js also writes inline scripts into every static page, and a static site cannot hand out nonces.
- `default-src 'none'` in that same policy keeps a frame from loading another address, which the policy inside the frame cannot prevent alone.
- An SVG becomes a `data:` URL and other images become object URLs. An object URL belongs to the site, so a script in an SVG opened in its own tab could read every course.
- A cover is drawn once before its course is saved. A tiny SVG can freeze a page, and a saved one would do that on the home page, where no button is left to delete it.
- The policy does not cover video call connections, so the frame of an interactive file removes them. A file can still get them back through a frame of its own, which is why the README asks for trust.
- `pnpm start` serves the built site with the headers from `vercel.json`, and the browser tests run against it. A header that breaks an interactive file breaks a test.

## Packages

- `@dnd-kit/react` and `@dnd-kit/dom` for dragging with mouse and touch, `react-resizable-panels` for the divider between lesson and questions, `sonner` for messages, and `canvas-confetti`. Each replaces code that is hard to get right on every device.
- `unified`, `remark-parse`, `unist-util-visit` and `mdast-util-to-string` are what `react-markdown` is made of. They are listed because validation uses them directly.
- `katex` stays on 0.16, the version `rehype-katex` renders with. Two versions side by side produce markup and styles that do not fit each other.
- `decode-named-character-reference` is listed so that `next.config.ts` can point to its plain build. The browser build needs a document, and courses are parsed in a worker.
- TypeScript stays on 5.9. The lint rules of Next.js do not support version 7 yet.
- `@axe-core/playwright` runs the accessibility checks.

## The skill

- The skill lives in `.claude/skills/course-author`, so an agent working in this repo finds it without any setup.
- `references/format.md`, the schemas, the example chapter and the example of an interactive file are copies made by `pnpm generate`. Everything else in the skill is written by hand.
- The questions in its guides are checked by the unit tests, so the advice and the validator cannot drift apart.
- The sample course teaches two commands, `nslookup` and `curl`. A learner who cannot run a check has only learned words.

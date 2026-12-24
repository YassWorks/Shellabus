<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.png">
    <img src="docs/images/logo-light.png" alt="Shellabus" height="56">
  </picture>
</h1>

<p align="center">
  <a href="https://shellabus.vercel.app"><img src="https://img.shields.io/badge/app-live-1a9c68?labelColor=2a2a2a" alt="Open the live app"></a>
  <a href="https://github.com/YassWorks/Shellabus/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/YassWorks/Shellabus/ci.yml?branch=main&label=CI&labelColor=2a2a2a" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1a9c68?labelColor=2a2a2a" alt="MIT license"></a>
  <a href=".claude/skills/course-author/SKILL.md"><img src="https://img.shields.io/badge/agent%20skill-included-1a9c68?labelColor=2a2a2a" alt="Agent skill included"></a>
  <img src="https://img.shields.io/badge/Next.js-2a2a2a?logo=nextdotjs&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/React-2a2a2a?logo=react" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-2a2a2a?logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind%20CSS-2a2a2a?logo=tailwindcss" alt="Tailwind CSS">
</p>

An empty learning platform. Drop in a course and learn.

A course is one zip file with lessons, diagrams and questions. The app opens it in your browser, shows one lesson at a time, checks your answers and remembers where you stopped. There is no account and no server, and nothing you load ever leaves your computer.

Courses come from an AI agent. Give it a PDF, a folder or just a topic, together with the skill in this repo, and it writes a complete course for you.

![A lesson on the left, and a question about it on the right](docs/images/lesson.png)

## Use it

1. Open [shellabus.vercel.app](https://shellabus.vercel.app) and choose "Try the sample course", or drop a course zip anywhere on the page.
2. Read the lesson, then answer its questions. Each question gets one try, and then you see the correct answer and why it is correct.
3. Come back whenever you like. Courses and progress stay in this browser. The menu on the page of a course can export your progress to a file.

Press `?` in a lesson to see the keyboard shortcuts.

## Make a course with an agent

The skill `course-author` teaches an agent to read everything you give it, plan a curriculum, write the lessons and questions, have them tested by a fresh reader, and pack the zip. It follows the Agent Skills format and needs Node 20 or newer.

1. Copy the folder `.claude/skills/course-author` from this repo to the place where your agent looks for skills. For Claude Code that is `~/.claude/skills/`. The app also offers the skill as a download.
2. Ask for a course in your own words: "Turn this PDF into a course", or "Teach me what is in this folder".
3. Answer the few questions it asks, and drop the finished zip into the app.

Reading and checking everything takes an agent a while. A long book can take hours.

To write a course by hand, read [docs/FORMAT.md](docs/FORMAT.md). The tool in the skill helps with that too:

```sh
node .claude/skills/course-author/scripts/course.mjs new my-course
node .claude/skills/course-author/scripts/course.mjs pack my-course
```

## Run it

You need Node 22.18 or newer and pnpm.

```sh
pnpm install
pnpm dev
```

`pnpm build` writes a static site to `out/`, and `pnpm start` serves it at http://localhost:3000 with the same security headers as in production.

| Command | What it does |
| --- | --- |
| `pnpm test` | Unit tests |
| `pnpm test:e2e` | Browser tests against the built site. Run `pnpm build` first, and `pnpm exec playwright install chromium` once. |
| `pnpm lint`, `pnpm typecheck` | Code style and types |
| `pnpm generate` | Rebuilds the course tool, the schemas and the copies inside the skill. Commit the result. |

## Deploy it

On Vercel, import the repo and keep the default settings. `vercel.json` holds the security headers.

Any other static host works too. Upload `out/`, and send the headers from `vercel.json`. The app runs without them, but they are the second lock on the door for courses written by strangers.

## Change the look

- Colors and corners: paste the `.dark` block of any shadcn theme over the first group in `src/app/theme.css`. Buttons, code, diagrams and interactive files in courses follow.
- Fonts: change the two fonts in `src/app/fonts.ts`.

The app is always dark. No other file holds a color or a font, and a test keeps it that way.

## Add a question type

1. Create `src/questions/<type>/definition.ts` with the schema, the grading and the printed form. `src/questions/text` is the smallest example.
2. Create `component.tsx` next to it. It receives the question and the current answer, and shows the result once `grade` is set.
3. Add the type to `src/questions/registry.ts` and to `src/questions/components.ts`. TypeScript tells you if one is missing.
4. Describe it in `docs/FORMAT.md` with an example, add tests, and run `pnpm generate`. The course tool and the skill now know it too.

## Good to know

- Interactive files in a course run in a locked frame, without web requests, storage or access to the page. Browsers leave small gaps in such a frame, so a hostile file could still send out what you type into it. Load courses only from people you trust.
- Browsers may delete stored data when the disk is full. Save your progress to a file if it matters to you.
- [docs/DECISIONS.md](docs/DECISIONS.md) explains the choices behind the code, and [docs/SKILL-EVAL.md](docs/SKILL-EVAL.md) how the skill was tested.

## License

MIT

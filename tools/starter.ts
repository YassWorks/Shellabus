/** The files of a small course that passes `validate --strict`. */
export function starterCourse(id: string): Record<string, string> {
  return {
    "course.yaml": `format: 1
id: ${id}
title: My course
description: One sentence about what the learner will be able to do.
version: 1.0.0
language: en
`,
    "chapters/01-basics/chapter.yaml": `title: The basics
description: What this chapter makes possible.
`,
    "chapters/01-basics/01-first-lesson/lesson.md": `---
title: Your first lesson
minutes: 5
---

Open with a concrete problem the learner cares about.

Then explain one idea in plain words, and show it with real values.

:::tip[The one thing to remember]
Say it in a single sentence.
:::
`,
    "chapters/01-basics/01-first-lesson/questions.yaml": `- type: choice
  prompt: How many main ideas should one lesson teach?
  options:
    - text: One
      correct: true
    - text: As many as fit
      why: The learner then remembers none of them well.
  explanation: One idea per lesson leaves room to explain it, show it and practise it.

- type: blanks
  text: |
    Folders are sorted by the {{number}} at the start of their name.
  explanation: The text after the number becomes the ID, so reordering never loses progress.
`,
  };
}

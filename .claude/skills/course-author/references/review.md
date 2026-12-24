# Review

Two passes with two different questions. The cold read asks whether somebody can learn from this. The fact check asks whether it is true. Do them separately, because nobody can do both at the same time.

## The cold read

The reader is somebody who has seen neither the sources, nor the notes, nor the answers. Give them `reader.md` and the instructions below. Do not explain the course, do not mention what you are unsure about, and do not tell them that you wrote it. Fill in the first line from `brief.md`.

```
You are this learner: <who they are, what they already know, what they want to be able to do>.

Read the course in <path to reader.md> from the top, lesson by lesson, in order. It is all you have.
Do not look at any other file, and do not use what you know about the subject from elsewhere. If you
can only answer something because you knew it before, say so.

For every question, write down your answer before you go on. Append it to <path to a new file> as one
line with the ID from the heading: `basics/ports#2 | B | sure`, or `guess` when you are not sure.

After each lesson, append to <path to another new file>:
- anything you had to read twice, with the sentence
- any word that was used before it was explained
- any question the lesson did not prepare you for, or that can be understood in two ways, or where
  more than one answer could be defended
- any question you could answer without understanding anything: by searching for a sentence, by the
  length or the tone of an option, by elimination
- anything that contradicts an earlier lesson, or a story that does not add up
- advice you would not know how to follow: which button, which command, how to tell that it worked
- where you got bored or started to skim
- in one sentence, what you can do now that you could not do before

At the end, name the three changes that would help most. Be strict and specific, and do not be
polite. Say "nothing to report" when that is the truth.
```

Both files stay in the working folder. They are the raw result, and a session that ends early would take it along otherwise.

### What to do with the result

Compare the answers with `answers.md` by ID, one by one. In a long course, let a few lines of script do it, because eyes skip. For every difference, find out which of these it is:

| Cause | Repair |
| --- | --- |
| The lesson never said it, or said it in passing | Teach it in the main text |
| The prompt can be read in two ways | Rewrite the prompt |
| Another answer is defensible | Change the option, or accept both |
| The key is wrong | Correct it, and check the lesson that led to it |
| The reader was careless | Rare. Be suspicious when this is your explanation twice. |

A correct answer marked "guess" counts as half a problem. Look at why it was a guess.

Then go through the comments. They are the main result: a careful reader gets nearly every answer right even when a lesson is unclear, so a perfect score proves little. A reader is nearly always right about where something is wrong, and often wrong about how to fix it. If the same complaint comes up in three lessons, repair the habit and look for it in all the others.

If a fix changed more than a few sentences, that lesson needs another reader who has not seen it. `reader course --only basics/ports,basics/names --out reader-2.md` prints just those lessons. Tell that reader what the lessons before them taught. After three rounds, stop and put what is left into `report.md`.

Write into `review.md`: the round, the number of wrong answers and guesses, every finding with what you did about it, and what you decided not to change, with the reason.

## The fact check

The checker gets the sources, the course and `answers.md`. Go through the course line by line and write down every problem with its place, in a file in the working folder.

1. Claims. Is each statement in the material, or marked as `origin: basics` and verified? Is anything simplified so far that acting on it would cause harm?
2. Numbers, names, dates, commands and formulas. Compare them with the source, character by character.
3. Code and procedures. Run every command and every piece of code that the course prints, and work through every procedure by hand. Try what goes wrong too: a missing field, an error as the reply, an empty list. If it needs a service you do not have, build a small stand-in and say so in `report.md`.
4. `number` questions. Solve each one again from the prompt alone, then compare. Does the tolerance accept the rounding the prompt asks for, and nothing that is really wrong?
5. `order` questions. Can two neighbors be swapped, or happen at the same time?
6. `choice` questions. Is every wrong option really wrong, in every case the prompt allows? Is the correct one always correct?
7. `match` and `categorize`. Could any item sit somewhere else?
8. `text` and `blanks`. What else could somebody type and be right? Would two blanks still be right if their answers changed places?
9. Explanations, `why` texts and hints. They are claims too, and nobody checks them.
10. The story. Do names, times, amounts and addresses agree with `style.md` and with each other?
11. Diagrams, tables, images and embeds. Do they say the same as the text? Try the embed with the values from the lesson.
12. Notes that never arrived. Go through the notes once more: is there a warning, a limit or an exception that the learner needs and that is not in the course or in `report.md`?

When the course and the source disagree, find out who is right before you change anything. If it is the source, teach what is true and add it to `report.md`.

The fixes of this pass are new text that nobody has read. Print the lessons that changed with `--only`, and give them to one more reader.

## Doing it alone

Without a second agent or a new session, separate the passes as far as you can. Do something else in between. Work only from `reader.md`, answer in writing, and compare at the end. Read the lessons in reverse order, because then you cannot lean on what came before. Say in `report.md` that nobody independent has checked the course.

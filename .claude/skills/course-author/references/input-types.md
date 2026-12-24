# Input types

What to watch for in each kind of material. A folder often holds several kinds, so read every section that applies.

## Getting at the text

Use whatever reads the file completely. Check the result before you trust it: compare the number of pages, look at the last page, and search for one sentence you can see in the middle.

- PDF: extract the text, and also look at the pages as images. Columns, tables, formulas and footnotes often come out scrambled or not at all. A page with almost no text is probably a scan or a figure. If nothing on the machine can turn pages into images, get a small tool for it, such as PyMuPDF in a virtual environment inside the working folder. If that is not possible, tell the user before you go on. Never write a course from the few words that happen to be text.
- Word, slides and spreadsheets are zip files with XML inside. If no converter is available, unpack them and read the XML. Include speaker notes, comments, hidden slides and hidden sheets.
- Images and scans: look at them yourself. Write down what you can read, and mark what you guessed.
- Links: open them and save the text in the working folder. Pages change.
- Audio and video: you need a transcript. If you cannot make one, say so right away instead of guessing from the title.

A tool that returns the first part of a long file without saying so is the most common way to miss half of the material. Compare the size you expected with the size you got, and write both into `sources.md`.

## Material larger than your context

This is normal, and the working folder is built for it. Everything you will need later must be in the notes.

1. List all sources with their sizes first, and plan the chunks before reading any of them.
2. Read one chunk, write its notes, update `sources.md`, and go on. You may forget the chunk now.
3. After each source, write a one page summary of its argument and structure: `notes/<source>-overview.md`.
4. Build the concept map from the notes, one notes file at a time, and add to `concepts.yaml` as you go. Merge duplicates at the end.
5. While writing a lesson, load only the notes for its concepts. `sources` in the map tells you which. Open the original again when you need an exact number or quote.

If you can start other agents, each one can read some chunks and write notes. Give all of them the brief and the same instructions for notes, and read what they wrote. Never let them write lessons at the same time, because the lessons would not know about each other.

## A long book

- The table of contents and the index show what the author considers important. The index is also a good list of terms to check your concept map against.
- Books repeat themselves, warm up slowly and tell stories. Keep the idea, the best example and the warnings.
- Exercises and their solutions show what the author expects a reader to be able to do. Use them to judge depth. Write your own questions.
- Look for errata, and for the year. What has changed since then?

## Research papers

- Teach what was found, how sure we can be, and what it changes. The order of a paper (related work, method, results) is wrong for a learner.
- Start from the question the paper answers, and make the learner guess the answer.
- Keep the limits. Sample size, conditions and what the authors do not claim belong in the lesson, not in a footnote.
- With several papers, build one map of ideas across all of them. Never write one lesson for each paper.
- Copy numbers with their units and conditions. "30 percent better" means nothing without "than what, measured how".

## Slides

Slides are the half of a talk that needs a speaker. The other half is missing.

- Read the speaker notes. They may be the best source in the file.
- A bullet such as "beware of N+1!" is a promise that somebody will explain it. The explanation is now your job. If the material holds it nowhere, it is a basic to add and to verify.
- Diagrams that were built step by step appear as several nearly equal slides. Read them as one story.
- List what you had to fill in, and tell the user. The speaker may have said something else.

## Transcripts of videos and lectures

- Expect wrong words in exactly the places that matter: names, terms, numbers and code. Correct them from context and check them. "Cooper Netties" is Kubernetes.
- Remove repetition, greetings, jokes about the microphone and announcements about homework. Keep the example the speaker returns to, and any "people always get this wrong".
- The words "as you can see here" point to something you cannot see. Ask for the slides or the video. If there are none, rebuild the visual from the explanation, and list it in the report.
- Speakers correct themselves later on. Read to the end before you write notes on a claim.

## A code repository

The learner wants to work on this code, so teach how it thinks. Never go file by file.

1. Find out what it does for its users, and run it if you can.
2. Follow two or three real actions from start to finish, such as "a user logs in" or "an order is paid". These flows are your chapters.
3. Read the tests, the configuration, the history of the most changed files, and the issues. They show what is fragile and why things are the way they are.
4. Teach the few ideas that explain most of the code: the main parts, who may call whom, where state lives, and the conventions.
5. End with changing it safely: where a typical change goes, how to test it, and what breaks if you get it wrong.

Use real names, paths and short pieces of real code, with everything irrelevant removed. Questions such as "a customer is charged twice, which part do you look at first?" are better than questions about function names. Write down the commit you read. Never copy secrets that you find in the repository, and tell the user about them.

## API or product documentation

- Reference pages answer "what is there". A learner asks "how do I get this done". Turn the reference into tasks, from the smallest useful call to the complete case.
- Teach the ideas behind the endpoints or menus: objects and how they relate, the life of one of them, errors, limits, and what costs money.
- Do not teach every option. Teach how to choose, and the few options people get wrong.
- Note the version. If you have web access, check that it is still current.

## Past exams

- Work out what is being tested. For every task, write down the concept, the kind of thinking, the points and the usual trap. Tasks that return every year are core.
- Then teach those concepts properly. A course that only drills old tasks fails as soon as the numbers change.
- Use the form of the exam in the review lessons, with new numbers and new cases. Never copy the original tasks as your questions.
- Solve every task yourself. Official solutions have mistakes too.
- If the exam expects a simplified or outdated answer, teach what is true and say what the exam wants to hear.

## A syllabus or a certification outline

It is a list of promises without content, so you need sources. Collect them as described for a topic without material.

- Every point of the outline must appear in the concept map, or in the report as not covered.
- Weights such as "domain 2: 30 percent" show importance. They do not decide the order.
- Verbs matter. "Describe" and "configure" ask for different questions.

## Handwritten or photographed notes

- Read them twice. Mark every word you guessed in your notes, and check guesses against the subject: a formula with a misread exponent is easy to catch.
- Notes are reminders for someone who was there. Rebuild the explanation around them, as for slides.
- Arrows, underlining and stars show what the writer or the teacher found important.
- Personal shorthand is not vocabulary. Find the real term.

## Spreadsheets and data tables

- Find out what each row is, what each column means, and in which unit. Look for a legend, hidden columns and comments.
- Read the formulas, not only the values. The logic is there.
- Ask what someone decides with this table. Teach that decision, with a few rows as the worked example. Never teach the table row by row.
- Recalculate what you quote. Report totals that do not add up.

## Websites

- Save the pages you use, with their address and the date.
- Follow the links the page depends on, one level deep. Skip menus, advertising and comments.
- Look at who wrote it and what they sell.

## A messy folder of mixed files

1. List everything first, including files that look like rubbish. `final_v2_REAL.docx` may be the real one.
2. Find duplicates and versions. Compare them. The newest is usually right, but write down what changed.
3. For each file, note in one line what it is for and how far to trust it: a signed policy counts more than somebody's notes from a meeting.
4. Build one concept map from everything. The files are not your chapters.
5. Put what is contradictory, private or clearly unrelated into the report. Leave private details such as salaries, addresses and passwords out of the course.

## Only a topic, no material

1. Do the brief first. "I want to learn SQL" is several different courses.
2. Find three to six sources you would trust: official documentation, a standard textbook, a well known course, the original paper. Prefer sources that are current and freely readable. If you cannot search the web, say so. Then write down what you know, mark it as unverified, and tell the user.
3. Show the list if somebody is there, and save the sources in the working folder.
4. Continue with step 2 of the process as if the user had given you these files.

## Very small inputs

A page of notes can be a complete course of two lessons. Do not blow it up. First ask what the learner wants to do with it. Often the page depends on basics that it does not explain, and those are fair to add. The rest of the subject is not.

## Material in another language

- Write the course in the language of the user.
- Keep the original term next to your translation when the learner will meet it in practice, in an exam or in a law: "deposit (in the contract: Kaution)".
- Examples with local prices, laws or customs may need an explanation. Do not swap them for others without saying so.
- Set `language` in `course.yaml`, and `direction: rtl` for languages written from right to left.

## Sources that contradict each other

1. Check that they really disagree. Often they mean different versions, countries or conditions, and then the difference is worth teaching.
2. If they do, find a third, better source. Prefer the primary one: the standard, the law, the data.
3. Teach the version you verified. If it cannot be settled, teach that it is disputed, and what each side bases its view on.
4. Tell the user which source was wrong, and where. If an exam or an employer expects the other version, say so in the lesson.

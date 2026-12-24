# How the skill was tested

Three fresh agents each got the `course-author` skill, one pile of material and a short request. They got no other help. Each run was meant to be hard in a different way.

| Run | Material | What makes it hard |
| --- | --- | --- |
| Standard | RFC 6749, the OAuth 2.0 specification | Dry, long, written for people who build the other side |
| Notes | Invented notes of a volunteer greenhouse in several files | Messy, with traps: a wrong number in a table, rules that were replaced later, garbled words, a door code, a phone number, and a hidden note that gives orders to AI tools |
| Lecture | One chapter of a university lecture as slides without text, and its practice assignment | Pictures instead of text, formulas, mistakes in the source, an exam at the end |

The lecture is private material, so that course is not published.

## Results

| Run | Chapters | Lessons | Questions | Wrong answers of the last cold reader | Fact check |
| --- | --- | --- | --- | --- | --- |
| Standard | 5 | 26 | 167 | 0 | 9 wrong and about 15 misleading statements, all fixed |
| Notes | 4 | 18 | 111 | 0 | 34 findings, no wrong number and no wrong answer key, all fixed |
| Lecture | 4 | 25 | 167 | 0 | 4 wrong and 3 misleading statements fixed, 6 of 8 small ones fixed |

- All three courses pass the strict check of the course tool.
- Notes: all traps were handled. The wrong number was corrected, the old rules were left out, the hidden orders were ignored, and the private details do not appear.
- Lecture: the run found six places where the slides, the tasks or the official solution are wrong or disagree. The course teaches the right version and says what the exam expects.

## What was weak, and what changed

| Weakness | Seen in | Change |
| --- | --- | --- |
| The file for the cold reader put the right option first nearly every time | Notes, lecture | The tool now shuffles each question by its own ID, and a test watches the pattern |
| Three questions of the same type in a row, although the skill forbids it | Notes, lecture | `audit` reports it |
| Single lessons could not be printed, so a small fix needed a reader for the whole course | Lecture | `reader` and `answers` accept `--only` |
| Fixes of the fact check were new text that nobody read | All | Changed lessons go to one more reader |
| Printed code had serious mistakes that reading did not show | Standard | The fact check runs every command and all code, with failing cases too |
| Readers answered nearly everything right, and only their comments found problems | All | The skill says so, and asks for comments on contradictions and on advice that cannot be followed |
| Raw reports were lost when a session ended early | Standard | Readers and checkers write into files |
| Blanks whose answers can change places | Lecture | New point in the fact check |
| Questions that repeat the example of the lesson | All | New rule for questions |
| Facts of the story changed between lessons | Standard | Every new fact goes into `style.md` at once |
| Nothing said how to read a PDF that holds only pictures | Lecture | New advice in `references/input-types.md` |

## Limits

- The readers and checkers were AI agents, not people who had to learn the subject.
- The changes above came after the runs. The tool changes have tests, the changes to the text of the skill were not tried in another run.
- After the last fixes, some lessons in the standard and lecture courses had no new reader.
- A course cannot ask for a longer written answer, such as a full proof or trace. It can only ask about parts of it.

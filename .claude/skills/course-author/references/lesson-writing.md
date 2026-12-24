# Lesson writing

A lesson is a short conversation with one person who is smart, busy, and new to this. It is not an article about the topic.

## The rhythm

1. Open with a concrete problem or question worth caring about.
2. Explain the idea in plain words.
3. Work through an example with real values.
4. Show it, if a picture carries meaning. See `visuals.md`.
5. Show how it goes wrong.
6. Close with the one thing to remember.

This is a rhythm, not a list of headings. If every lesson has the sections "The problem", "The idea", "Example" and "Common mistakes", the learner stops reading them. Move things around. Begin with the failure sometimes. Let an example do the explaining. Headings say something, such as "Why you never type one", and do not label a slot, such as "Explanation".

Aim for 400 to 900 words of main text. Above 1,200 the tool warns you, and the reason is nearly always two ideas in one lesson.

## Open with a reason to care

Weak:

> In this lesson, we will learn about database indexes. An index is a data structure that improves the speed of data retrieval operations on a table.

Better:

> The search box in Priya's shop takes nine seconds. The table holds ten million orders, and she is looking for one. The database is not slow, and the disk is fine. It does exactly what it was asked to do: read all ten million rows, from the first to the last, to find the one she wants.
>
> How does a phone book manage it in ten seconds, on paper?

The second one has a person, a cost and a question. The definition comes later, when there is a hole it can fill.

Good openings: a puzzle, a mistake that cost something, a prediction ("which of these two is cheaper?"), a surprising fact that is true, a problem the last lesson left open. Openings to avoid: definitions, history, "in this lesson we will", "welcome back", "imagine a world where".

Do not open every lesson in the same way. Keep a list in `style.md`.

## Explain one thing at a time

- Concrete before abstract. First the case, then the rule it shows.
- One new term at a time, explained in the sentence where it first appears. Then use that word, and only that word. If you write "resolver" in one place and "lookup server" in another, the learner looks for the difference.
- Short sentences and common words. If a sentence has two commas, it is probably two sentences.
- Say what to do, not only what is true.

Weak, because it introduces four words at once:

> The resolver performs a recursive query against the authoritative name server and caches the resource record according to its TTL.

Better:

> A resolver looks up names on behalf of others. It asks the machine that holds the official answer, passes the answer on, and keeps a copy for a while, in case somebody asks again.

If the learner will meet the official word in practice, give it to them after the idea is clear: "This is called caching."

### Every term, checked

Read the finished lesson and stop at each noun a newcomer might not know. It was explained earlier in this lesson, or in an earlier lesson, or it needs a few words now. Explained in a `:::details` block does not count, because most people skip those.

## Stand alone

The learner has none of the material. Never write

- "the document says", "according to chapter 3", "see figure 2", "as the speaker explained"
- "the full list is in the manual"
- "as we saw", when they saw it eleven lessons ago. Say again what they need: "Remember the 60 second limit from the timeout lesson?"

## Simple is not shallow

A shallow lesson says what something is and stops. For every core concept, the learner should finish able to answer five questions:

| Question | For a database index |
| --- | --- |
| What is it? | A sorted copy of one column, with pointers to the full rows. |
| Why does it exist? | Without it, the database reads every row to find one. |
| How does it work? | It is sorted, so the database can jump to the right place, as in a phone book. |
| When should I not use it? | On small tables, and on tables that are written all the time and rarely searched. Every write has to update every index. |
| What does it look like when it breaks? | The query filters on `lower(email)`, the index holds `email`, and the search is slow again without any error. |

The answers do not need headings, and they may be spread over two lessons. But if you cannot find all five, the lesson is not finished. The last two are the ones that go missing, and they are what the learner needs most when they are alone with the problem.

### Tell them how to do it

If the lesson says "check whether the server answers", a beginner asks: how? Give the command, the button, the formula or the sentence to say, and what they will see when it works and when it does not. Advice that nobody can follow is decoration.

### Tell them where it stops

Every rule in a beginner's course is a simplification. That is fine, as long as nobody gets hurt by it. If the exception is common, or if following the rule there would cost something, it belongs in the main text. If it is rare and harmless, it may go into `:::details`. Ask yourself: if the learner does exactly what I wrote, in their own situation tomorrow, does it work?

Weak:

> To find out whether DNS is the problem, open the site by its number. If that fails too, DNS is fine.

For most websites this test fails even when everything works, because many sites share one address. The learner would draw the wrong conclusion with full confidence.

### Keep the detail for those who want it

`:::details` holds what a curious reader wants and others can skip: the reason behind a rule, a second method, the official wording. Nothing that a question needs may be in there.

## Worked examples

- Use real values, and show every step. "Multiply the rate by the balance" is a rule. "1,200 at 18 percent a year is 216 a year, or 18 a month" is an example.
- Say why each step happens, not only what it is.
- Use the numbers of the running scenario, so that nobody has to learn a new situation.
- Check that the story is possible. Times, amounts and what people know at that moment must fit together from lesson to lesson. Learners notice when a phone remembers something that did not exist yet.

## Analogies

An analogy makes a strange thing familiar, and then it starts to mislead. Use it for the first contact, say where it stops working, and leave it behind.

> Your phone book works like this too: you give a name, it gives a number. The comparison stops at one point. Your contacts are a list on your own phone. DNS has hundreds of millions of names, and no single machine holds them all.

One analogy for one idea. If you need a second one to repair the first, drop both.

## Fun comes from curiosity, stakes and progress

What works:

- A puzzle before the explanation. People read differently when they want to know.
- A prediction before the answer. "Guess first: how many tries does it take?"
- A person with a real problem, and a clock.
- A mistake that costs something.
- A fact that is surprising and true.
- A callback: "This is the address from the very first lesson. Now you can see what is odd about it."
- A challenge that would have been impossible two lessons ago.

What does not: forced jokes, memes, mascots, strings of exclamation marks, "Great job!", "Let's dive in", "Easy, right?", and drama where nothing happens. Never call something easy or obvious. Whoever does not get it at once will feel stupid.

If a passage bores you while you write it, it will bore the learner more. Usually it answers a question nobody asked. Put the question first, or cut it.

## Callouts

| Block | Use it for |
| --- | --- |
| `:::example` | A worked case that can be read on its own. |
| `:::warning` | Something that costs time, money or data. |
| `:::tip` | The one thing to remember, or a shortcut. |
| `:::details` | Depth that can be skipped. |

Two or three in a lesson are plenty. When everything is in a box, nothing stands out.

## Rhythm on the page

- Paragraphs of two to four sentences.
- A heading for every 150 to 250 words.
- Lists for things that are a list. Reasoning belongs in sentences, because a list hides how one thing leads to the next.
- Tables for comparing things by the same criteria.
- A formula only after the idea is clear in words, followed at once by an example with numbers.

## Before you call the lesson done

1. The first two sentences make you want the third.
2. The idea can be said in one sentence, and the lesson ends with it.
3. Every term is explained where it first appears, outside `:::details`.
4. Every value, name and time fits `style.md`.
5. All five questions about the core concept have an answer.
6. The learner knows how to do it, when it does not work, and what to do in a case that falls between two rules.
7. Nothing refers to the source.
8. Read it aloud. Where you stumble, rewrite.
9. It is as good as the first lesson of the course. Put them side by side.

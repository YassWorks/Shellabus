# Curriculum

How to get from a pile of notes to a list of lessons worth taking.

## Decide what matters

Judge each concept against the sentence in the brief, never against how many pages the source spends on it.

| Importance | Ask | Treatment |
| --- | --- | --- |
| core | Would the learner fail at their goal without it? | Gets its own lesson, or most of one. At least two questions, one of them in a later lesson. |
| supporting | Would they be slower, or make a mistake they could have avoided? | Taught where a core idea needs it. At least one question. |
| peripheral | Would nobody notice if it were missing? | One sentence, a `:::details` block, or cut with a reason. |

The same material gives different maps to different people. In a manual about espresso machines, the pressure curve is core for someone who repairs them and peripheral for someone who makes coffee. If you find yourself marking almost everything as core, you have a table of contents, not a map. Go back to the goal.

Cutting is part of the job, and it is honest when it is visible. A cut needs a reason that refers to the goal, such as "not needed to debug a network". "Too long" is not a reason.

## Find what the material takes for granted

Experts leave out what is obvious to them. For every core concept, ask what a sentence in its explanation silently requires. A text on interest rates may assume percentages of percentages. A Kubernetes guide assumes that the reader knows what a process is. If this learner probably lacks it and cannot follow without it, add it with `origin: basics`. Stop at the first level that a capable adult has.

## Plan backwards

1. The end. "After this course, Dana can read a commercial lease and mark the clauses to negotiate."
2. The proof. What could you hand Dana on the last day that shows it? A lease with five problems in it. This becomes the last review lesson.
3. The chapters. What must be possible before that? She can find what she will pay, she can see who carries which risk, and she knows how to leave. Three chapters, each named after something she can do.
4. The lessons. For each chapter, the ideas she needs, in the order she needs them.

The chapters of the source are not a plan. They are ordered for looking things up, or by how the author learned the subject, or by importance to an expert. Use them to check that you missed nothing, after your own plan exists.

## Cut into lessons

One lesson carries one main idea. Describe each lesson in a single sentence that begins with "The learner can now". If the sentence needs an "and", there are two lessons in it.

- "Can tell whether an index will help a query" is one lesson.
- "Knows what indexes are and how transactions work" is two.
- "Knows some more facts about indexes" is none. Merge what matters into the lessons that need it.

A rough check of the size: a teaching lesson holds one core concept and the one or two supporting ones it cannot do without. A map with 12 core concepts gives something like 10 to 16 teaching lessons and three or four reviews. If you have 40 lessons for them, you are padding. If you have 5, you are squeezing, and the learner pays for it with lessons they must read three times.

A 300 page book may need 15 lessons, and a dense 6 page standard may need 12. A one page note about a single idea may need one chapter with two lessons. That is fine.

A chapter usually has three to eight lessons, the review included. A course with fewer than about eight lessons can be a single chapter.

## Put them in order

1. Prerequisites first. Follow `needs` in the concept map.
2. Among the lessons that are possible next, take the one that lets the learner do something soonest.
3. Put things people confuse next to each other, once both are understood alone, and make them tell the two apart.
4. Put the exception after the rule has been used a few times, never in the same breath.

### The first lesson

After the first lesson the learner must be able to do or explain something they could not before. This decides whether there will be a second one.

| Weak first lesson | Strong first lesson |
| --- | --- |
| A short history of databases | Find one customer among ten million rows, and see why it took nine seconds |
| What is contract law? An overview | Is this email already a contract? |
| Introduction to statistics | The test is 99 percent accurate and came back positive. Should you worry? |

If the subject needs five definitions before anything works, find a smaller problem that needs one.

### Review lessons

Every chapter ends with one. It teaches no new concept. Its text is short: a method, a decision table or a case that ties the chapter together. Its eight to twelve questions mix the ideas of the chapter, so that the learner first has to notice which one applies. From the second chapter on, two or three of them bring back earlier chapters.

The last review of the course is the proof from your plan. It should feel like something the learner could never have done on the first day.

## Choose a running scenario

A person with a goal, something at stake, and a reason to need the next idea. Mara wants her bakery's website to work before eight in the morning. That one sentence carries addresses, names, ports and subnets.

A good scenario

- needs the subject. The idea solves her problem, it is not just mentioned near her.
- can grow. Something new goes wrong or gets bigger in each chapter.
- is concrete. It has names, dates, prices and numbers that stay the same for the whole course.
- is close enough to the learner's own goal that they can borrow it.

If one story cannot carry everything, use a small cast or a series of cases from the same place. Never force it. A lesson that explains a formula does not need Mara to walk in and ask about it.

## `outline.md`

```markdown
# How to read a commercial lease

After this course, Dana can read a commercial lease and mark the clauses to negotiate.

## 1. What will this cost? (money)

Dana can work out what she pays in year one and in year five.

| Lesson | The learner can now | Concepts | Opens with |
| --- | --- | --- | --- |
| 1. rent-is-not-the-price | add up the real monthly cost | base-rent, service-charge | Two shops, same rent, one costs 900 more |
| 2. rent-that-grows | calculate the rent after an index clause | index-clause | A letter in year three |
| 3. review | compare two offers over five years | all of the above | The two shops again |

## Cut

- Leases for farmland: Dana rents a shop.
```

The words in brackets and the lesson names become folder names, such as `chapters/01-money/01-rent-is-not-the-price`. Choose them well, because they cannot change once people have started the course.

Read the "opens with" column from top to bottom. If it sounds like a table of contents, the lessons will read like one.

## `style.md`

Write it before the first lesson and add to it after each one. Without it the thirtieth lesson contradicts the third.

```markdown
Reader: Dana, 34, opens her first shop. Smart, busy, has never read a contract. Address her as "you".
Tone: calm and direct, like a friend who is a lawyer. Never funny about money she could lose.

Terms (one word for one thing, explained where it first appears)
- tenant, never lessee or renter (money/rent-is-not-the-price)
- service charge, never additional costs (money/rent-is-not-the-price)

Scenario facts
- Shop: 64 square meters, Mill Street 12, base rent 1,450 a month, service charge 310
- Lease starts on 1 March 2026 and runs for five years
- The landlord is Mr. Okafor. He is fair, but he uses a standard contract.

Already used
- Comparison: deposit as a pawned watch (money/deposits)
- Openings: letter from the landlord, a phone call, two offers side by side
```

## Before you write

- Every lesson has a "can now" sentence with one verb and no "and".
- Every concept that is not cut appears in the table.
- No lesson uses a concept from a later one.
- The first lesson is useful by itself.
- You would want to take this course.

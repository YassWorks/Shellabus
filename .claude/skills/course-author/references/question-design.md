# Question design

## What the app does with your questions

- The learner sees one question at a time. On a large screen, the lesson stays visible next to it. So a question that can be answered by finding a sentence in the lesson tests reading, and nothing else.
- There is one attempt. After it, the app marks each part, shows the correct answer and then your explanation. The question is over, even if the learner guessed.
- Options, pairs and items are shuffled. Never write "option B", "the first one" or "all of the above".
- A question with several parts counts as correct only if every part is.

Two things follow. The explanation is part of the teaching, often the part that is read most carefully. And important ideas must come back later in a different form, because the first time the learner may simply have been told.

## Test the idea, not the sentence

Ask the learner to predict, diagnose, compare, calculate, complete or put in order. Give them a case that the lesson did not show.

| Tests memory | Tests the idea |
| --- | --- |
| What is an index? | This query got slower after the import. Which of these would you check first? |
| Which port does HTTPS use? | The site opens on port 443 and refuses on port 25. What do you know now? |
| What does "service charge" mean? | Two shops have the same rent. Which one is cheaper in year three? |
| What are the three stages of fermentation? | The dough doubled in one hour instead of three. What was different, and what will the bread taste like? |

Quick test: hide the lesson and ask somebody who understood it. They can answer. Now give the lesson to somebody who does not understand it and let them search. If they can answer too, rewrite the question.

A few recall questions are fine for words the learner will really need, such as a term they must type or say. One in a lesson, at most.

## How many, and in which order

- Four to eight for a teaching lesson, eight to twelve for a review.
- From easy to hard. The first one builds confidence, but it still needs the idea.
- Every question must be answerable from this lesson and earlier ones, outside `:::details`.
- At least three types in every chapter. Do not use the same type three times in a row.
- Do not ask for the example of the lesson again. Use new values or a new case, so that remembering the page is not enough.
- Vary what is asked, too. Four questions that fill in the same table with new numbers put the learner on autopilot, even if the first one was good.
- A new core concept gets a question now and another one in a later lesson, in a different form.

## Choose the type by what is being learned

| Learning | Type |
| --- | --- |
| Decisions, diagnosis, misconceptions | `choice` |
| Vocabulary in context, syntax, configuration | `blanks` |
| Recall of a key term | `text` |
| Relationships between things | `match` |
| Processes and sequences | `order` |
| Telling similar things apart | `categorize` |
| Quantities and estimates | `number` |

## Wrong options

A wrong option is a mistake that real people make. Take it from `misconceptions` in the concept map, or do the task yourself in the wrong way and see what comes out.

- All options have about the same length, tone and precision. The correct one is not the longest and not the only careful one. The tool warns about length.
- No joke options. Three sensible options are better than four with a silly one.
- No clues from grammar, such as a question that ends in "an" when only one option starts with a vowel.
- No double negatives, no "which of these is not", unless spotting the exception is the skill.
- Each wrong option has a `why` that speaks to the person who chose it: what they were probably thinking, and where it leads.
- Each wrong option is really wrong. Look for the expert who could defend it, and for the reader who understands the prompt differently.

```yaml
- type: choice
  prompt: The orders table has an index on `email`. This query is still slow. Why?
  options:
    - text: "`lower(email)` is not what the index holds"
      correct: true
    - text: The table has too many rows for an index
      why: Large tables are where an index helps most.
    - text: The index has to be rebuilt every night
      why: The database updates it with every write.
    - text: An index only speeds up writing
      why: It is the other way around. Writing gets a little slower.
  explanation: The index is sorted by `email` as it was typed. The query asks for a changed version of it, so the order does not help, and the database reads every row again.
```

(The prompt would show the query in a code block. Use `prompt: |` for that.)

## Explanations

Say why the answer is right, and why the tempting mistake is wrong. Two or three sentences. Whoever got it wrong should think "ah", and whoever got it right should learn one more thing.

- Weak: "Correct! The answer is 443."
- Weak: "See the lesson for details."
- Better: "A refusal is an answer, so the machine is on and the address is right. Only the program behind port 25 is missing."

Do not repeat the prompt, do not praise, and do not scold. The app already says whether it was right. Do not repeat the `why` texts either. The learner sees both.

## Hints

A hint gives a direction, never the answer. "Who is sending this packet?" makes them look at the right place. Give one when the learner may not know where to begin, and leave it out when it would only say "think again".

## Rules for each type

### choice

- Say in the prompt which decision is needed. "Which of these is true?" with four unrelated statements is four questions in one.
- If more than one option can be correct, the app shows checkboxes. Use `multiple: true` when there is only one, and knowing that would give it away.
- True or false questions are a coin toss. If you use one, the explanation has to be worth it.
- Mix the topics of the options as little as possible. If three options are about ports and one is about names, the odd one stands out.

### blanks

- Remove words that carry the meaning, never filler. The sentence around the blank must make exactly one idea fit.
- Accept every reasonable variant: `{{80|eighty}}`, singular and plural, with and without the article. Typos are not forgiven, so do not use blanks for words that are hard to spell. Use a `bank` instead.
- With a `bank`, add two or three wrong words that fit grammatically.
- Best for things with a fixed form: commands, configuration, formulas in words, a filled in form.

```yaml
- type: blanks
  prompt: Make the search fast for the page that lists the orders of one customer.
  text: |
    ```sql
    CREATE {{INDEX}} orders_by_customer
    ON orders ({{customer_id}});
    ```
  bank: [TABLE, order_date, total]
  explanation: The page filters by customer, so that column has to be sorted. An index on the date would be ignored by this query.
```

### text

- Ask for one word or a short term, and make sure there is only one. Then list every way to write it.
- Ask yourself what else somebody could sensibly type. If a second word is defensible, change the question.
- Best when the learner will really need to produce the word, not only recognize it.

### match

- Three to six pairs of the same kind. The right side must not repeat words from the left.
- One or two `extras` stop the learner from finding the last pair by elimination.
- Every other combination must be clearly wrong.

### order

- The sequence must have exactly one valid order. Test each neighbor: could these two be swapped, or happen at the same time? If so, merge them or choose others.
- Four to six steps. No numbers and no "then" or "finally" in the text, because they give it away.
- Each step matters because the next one needs it. Say so in the explanation.

### categorize

- The groups are things that people really confuse.
- Every item belongs to one group without doubt. Collect the difficult ones, but not the disputed ones.
- Two or three items for each group, all of them new cases, not examples from the lesson.
- Mix the surface: if all items of one group mention money, the learner sorts by the word.

### number

- Say in the prompt which unit and which rounding you expect.
- Set a `tolerance` that fits the rounding. For "rounded to one decimal", `0.05` accepts the exact value as well. Whole numbers need none.
- Give only the `keys` that help. If the answer needs a logarithm, include `log2`, and one or two others, so that the key does not give the method away.
- Let the learner decide what to calculate. "Calculate 60 times 24" is arithmetic. "How many addresses are left after the third shop opens?" is the idea.
- Write `answer` as the calculation, such as `2^6 - 2`. The app computes it, and the next author sees where it came from.
- An estimate is a good question too, with a wide tolerance: "Roughly how many years would it take? Any answer within 20 percent counts." Then set `tolerance: 20%`.

```yaml
- type: number
  prompt: Rent is 1,450 a month and rises by 3 percent once a year. What is the monthly rent in the third year? Round to a whole number.
  answer: 1450 * 1.03^2
  tolerance: 0.5
  hint: How many times has the rent gone up by then?
  explanation: The first year has no increase, so the third year has two, and $$1450 \cdot 1.03^2 \approx 1538$$. Adding 6 percent gives 1537, because it forgets that the second increase also applies to the first.
```

## Reviews

- Mix the ideas, so that the learner first has to find out which one applies. Outside the course nobody tells them the chapter.
- Bring back older ideas in new clothes: another type, another case, another direction. If the lesson asked for the size from the number, the review asks for the number from the size.
- Include one or two questions that combine three ideas. They are the best questions of the course, and the reason to finish it.
- The last question of a course is a case the learner could not have understood on the first day.

## Before you go on

1. Answer every question yourself without looking at the key.
2. For each one, name the concept from the map. If you cannot, drop it.
3. Read only the options, without the prompt. If the correct one stands out, fix it.
4. Read each explanation as someone who just got it wrong.
5. Check that no question gives away the answer to another one in the same lesson.
6. Fill in `tested_in`. If you insert a question later, the numbers after it move, so update them.

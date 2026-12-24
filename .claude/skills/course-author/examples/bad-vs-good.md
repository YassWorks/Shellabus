# Bad and good

Weak passages and questions as agents typically write them, and what they become. The subjects differ, so that you copy the thinking and not the topic.

## 1. The opening that announces itself

Weak:

> Welcome to this lesson! Today we are going to dive into sourdough hydration, a crucial concept for any baker. Hydration refers to the ratio of water to flour in a dough, expressed as a percentage.

Better:

> Lena follows the same recipe as her sister, with the same flour and the same oven. Her sister's loaf stands tall. Lena's spreads out like a pancake. The only difference is 60 grams of water.
>
> Sixty grams is four tablespoons. How can that decide the shape of a bread?

What changed: a person, a visible difference, and a question the reader now wants answered. The definition of hydration comes one paragraph later, and by then it is a relief.

## 2. The summary that pretends to teach

Weak:

> There are several isolation levels: read uncommitted, read committed, repeatable read and serializable. Each offers a different trade-off between consistency and performance. It is important to choose the right level for your application.

Better:

> Two people open the last concert ticket at the same second. The website asks the database, "Is seat 14 free?", twice, and gets "yes" twice. Both pay.
>
> The database did nothing wrong. It was asked two separate questions, and both answers were true when it gave them. What was missing is a promise: until this buyer is done, nobody else may act on seat 14. How strong that promise is, is what an isolation level decides.

What changed: the weak version lists names and says that choosing is important. The better one shows what goes wrong, and the reader understands why the thing exists. The four levels come next, one at a time, each with the mistake it prevents.

## 3. Pointing at the source

Weak:

> As shown in figure 3.2, the manual recommends a different torque for aluminum. See section 7 for the complete table.

Better:

> Aluminum threads tear out long before the bolt feels tight. On this engine, the small bolts take 10 newton meters where they go into steel, and only 6 where they go into aluminum. Not sure what a part is made of? Hold a magnet against it. If it does not stick, use the lower value.

What changed: the learner has no figure and no section 7. The numbers they need are here, copied from the material, with a way to use them.

## 4. Four new words in one sentence

Weak:

> The lessee shall indemnify the lessor against third party claims arising from the demised premises.

Better:

> A customer slips on the wet floor of Dana's shop and wants 4,000 for a broken wrist. He sends the bill to the owner of the building, because the owner has more money.
>
> This clause decides who pays in the end. It says that Dana takes over such claims: if somebody demands money from the owner because of what happened in her shop, she pays it for him. In contracts this is called an indemnity.

What changed: the case comes first, then the meaning in plain words, then the official term, because Dana will meet it in the contract.

## 5. A rule without its limit

Weak:

> Always take the average to get a typical value.

Better:

> Nine people in a room earn 3,000 a month, and one earns 100,000. The average is 12,700, and nobody in the room earns anything like it.
>
> The average is pulled toward extreme values. For money, prices and waiting times, use the median: sort the values and take the one in the middle. Here it is 3,000.

What changed: the reader learns when the rule fails, with numbers they can check in their head.

## 6. A list where an explanation belongs

Weak:

> Benefits of version control:
> - Collaboration
> - History
> - Branching
> - Backup

Better:

> On Friday the shop worked. On Monday it does not, and four people changed something over the weekend. With version control you ask one question, "what changed since Friday?", and get eleven lines instead of a guess. You see who wrote them and why, and you can take back exactly those eleven.

What changed: four nouns became one situation. The reader could have written the nouns without knowing anything.

## 7. Advice nobody can follow

Weak:

> Make sure that your backups work correctly.

Better:

> A backup you have never restored is a hope. Once a month, take last night's backup and restore it on a different computer. Open three files you changed yesterday. If they open and show yesterday's changes, the backup works. Write down how long it took, because that is how long your customers will wait on the day it matters.

What changed: who does what, when, and how to tell that it worked.

## 8. Fun that is not fun

Weak:

> Buckle up, because fractions are about to get WILD!!! Don't worry, it's super easy!

Better:

> Two pizzas cost the same. One is 30 centimeters wide, and the other is 40. How much more pizza do you get? Most people say "a third". The answer is nearly 80 percent more.

What changed: the surprise is in the subject. Nobody is told how to feel, and nobody who finds it difficult is told that it is easy.

## Questions

### 9. Find the sentence

Weak:

```yaml
- type: choice
  prompt: What is hydration?
  options:
    - text: The ratio of water to flour in a dough, expressed as a percentage
      correct: true
    - text: The temperature of the oven
    - text: A kind of flour
  explanation: Hydration is the ratio of water to flour, expressed as a percentage.
```

Better:

```yaml
- type: number
  prompt: Lena's dough has 500 grams of flour and 400 grams of water. It spreads out like a pancake. She wants to try 68 percent hydration, with the same amount of flour. How many grams of water does she leave out?
  answer: 400 - 500 * 0.68
  unit: grams
  hint: Work out how much water 68 percent of the flour is.
  explanation: 68 percent of 500 grams is 340 grams, so she leaves out 60. The percentage always refers to the flour, never to the whole dough, which is the usual mistake here.
```

What changed: the weak question can be answered by matching words, the correct option is the longest, and two options are silly. The better one can only be solved by someone who can use the idea, and the explanation names the tempting mistake.

### 10. The careful option gives it away

Weak:

```yaml
- type: choice
  prompt: Why did both buyers get seat 14?
  options:
    - text: Because each purchase checked the seat before the other one had finished, and nothing prevented them from acting on the same answer
      correct: true
    - text: Bad luck
    - text: A virus
    - text: All of the above
  explanation: See the lesson.
```

Better:

```yaml
- type: choice
  prompt: Two buyers paid for seat 14 in the same second. What allowed that?
  options:
    - text: Both checked the seat before either had paid
      correct: true
    - text: The database was too slow for two buyers
      why: A faster one would only make it rarer. Two checks can still happen before the first payment.
    - text: The second payment arrived before the first one
      why: The order of the payments does not matter. Both had been told that the seat was free.
    - text: The database returned a wrong answer
      why: Both answers were true at the moment they were given.
  explanation: The gap between checking and paying is the problem. As long as somebody else can act inside that gap, it will happen on a busy day, no matter how fast the machine is.
```

What changed: four options of the same length, each a mistake that somebody really makes, and each with a reply to the person who chose it. Options are shuffled, so "all of the above" could even appear at the top.

### 11. Blanks in the wrong place

Weak:

```yaml
- type: blanks
  prompt: Fill in the blanks.
  text: |
    A lease {{is}} a contract {{between}} a landlord and a tenant.
  explanation: This is the definition of a lease.
```

Better:

```yaml
- type: blanks
  prompt: Dana's lease has an index clause. The price index rose from 100 to 104. Complete the letter from her landlord.
  text: |
    The index rose by {{4|four}} percent. Your rent of 1,450 therefore rises by {{58}} to {{1,508|1508}} a month.
  hint: The rent rises by the same percentage as the index.
  explanation: 4 percent of 1,450 is 58. The clause raises the base rent only. A landlord who applies it to the service charge as well is asking for too much.
```

What changed: the weak blanks test grammar. The better ones carry the meaning, accept the variants people type, and end in something the learner will really receive one day.

### 12. An order with two right answers

Weak:

```yaml
- type: order
  prompt: Put the steps of baking a bread in order.
  items: [Weigh the flour, Weigh the water, Mix, Bake]
  explanation: This is the correct order.
```

Weighing the water first is just as good, so a learner who understood everything is told that they are wrong.

Better:

```yaml
- type: order
  prompt: Lena's bread came out flat again. Put her next attempt in an order that works.
  items:
    - Mix the flour and the water
    - Let the dough rise until it has doubled
    - Shape the loaf
    - Let the shaped loaf rest
    - Bake it
  explanation: Shaping presses gas out of the dough, so the loaf needs a rest to fill up again. Skip that rest and it goes into the oven flat, which is what happened last time.
```

What changed: every step needs the one before it, and the explanation says why the step that people skip matters.

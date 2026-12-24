# Why the example chapter works

`great-chapter/` is the first chapter of a course for complete beginners, "How the internet finds things". Read the four lessons first. This page explains the choices, so that you can make the same kind of choice in a different subject. Do not copy its phrases, its bakery or the order of its paragraphs.

The brief behind it: a capable adult who has never studied networks and wants to find out why a website does not open. That is why the chapter teaches a method for finding the broken step, and why the history of the internet, the layers of the protocols and the header fields are missing.

## The chapter as a whole

- It is one morning. Six o'clock, twenty to seven, eight o'clock. Each lesson solves the problem the last one left open: the number works and the name does not, then the name works and the mail does not, then the customers call. The scenario creates the need for each idea.
- Each lesson has one idea that fits into one sentence, and the closing `:::tip` is that sentence.
- Three points (name, machine, program) carry the review. The learner met each of them alone, so the method costs no new effort.
- The same few values return everywhere: `203.0.113.24`, `bakery.example`, port 443. Nobody has to learn a new situation to follow a new idea.

## 1. Every machine needs an address

- The opening is a failure with a clock. The question that closes it, "What did four numbers do that the name could not?", can only be answered by the lesson.
- "IP" is explained in the sentence where it first appears, in as many words as it needs and no more.
- "But why write down where the packet came from?" is asked before it is answered. The learner has a moment to think, and then the reason comes as a small scene: a server that has never heard of Mara.
- The image shows a packet with its two addresses, because the layout is the idea. Its alt text gives the content, so nothing is lost without it.
- The section "An address is not a search" shows how the idea fails in practice. A lesson that only shows the good case leaves the learner alone with the bad one.
- IPv6 sits in `:::details`. A curious reader will wonder about it, and nobody needs it for the questions.

The questions:

1. The first one can be answered by everybody who read the rule, but not by guessing: each wrong option breaks it in a different way.
2. The second asks for the answer packet, with a customer the lesson never mentioned. Copying the table from the lesson gives the wrong result.
3. Three of the four typos are valid addresses. The question is about the danger that a wrong address looks fine, and the explanation says so.
5. The number is a small calculation, but the learner has to decide what to multiply. The size of the photo is there to tempt them.
6. The prankster is a case nobody has shown them. It can be solved only by whoever understood what the server knows and what it does not.

## 2. Names are for people

- It opens with a challenge, "without scrolling back", that makes the learner feel the problem instead of being told that numbers are hard to remember.
- The analogy with the contacts of a phone is used once, and the text says where it stops working.
- The sequence diagram earns its place, because who talks to whom, and in which order, is hard to say in words. The next sentence says what to look at: the last arrow.
- The learner gets a command they can type today, how to open the window for it, what the reply looks like when it fails and when it works, and a real name to try it on. "Look at DNS" would have been advice nobody can follow.
- The warning about the number stands in the main text. A simple test that fails for most real websites would do harm in a `:::details` block.
- The example of the website in two places is a puzzle: two people, one moment, two results, and nothing is broken.

The questions:

2. It shows real output and asks what it proves. The tempting mistake is to believe that DNS knows whether the site is running.
5. The dentist's page is strange enough to be interesting, and it tests the warning in a new situation.
6. The number depends on when the answer began to age. The learner who takes the obvious start gets 50, and the explanation speaks to exactly that mistake.

## 3. One machine, many doors

- A new failure, one step further along. The learner sees that the method from the last lesson is not enough.
- "Port" is explained with a building, and one sentence says where the picture is wrong. That sentence is what makes "refused" understandable later.
- The table with three outcomes turns error messages into evidence. It is the part the learner will use most, so it gets a table, an example, a warning and most of the questions. A real website to practice on stands right below it.
- The warning "Refused by whom?" limits the rule at the place where it would mislead. The review comes back to it.

The questions:

3. The learner types a link. A short answer is best when it is something they will really have to produce.
4. It asks for the address together with the port, in a combination the lesson never showed. "The same port twice is forbidden" is not enough to solve it.
6. and 7. look alike: one port works and one does not. In one case it is refused, in the other it is silent. Only that detail decides, and that is the whole lesson.

## 4. Eight o'clock: the doors open

- It teaches no new concept. It arranges three known ones into a method, with a check for each step, and says what to do when a check gives no clear answer.
- The method begins with a question that costs nothing, "Do other websites open for you?", and it also works for a website that is not yours. The learner will use it on their own problems, not on Mara's.
- Neither call in the example is Mara's fault. One is a typing mistake, the other a broken line at the customer's home. The method finds both in a minute.
- It says what it costs to skip the method: a restart that throws out everybody who is ordering.

The questions:

- They mix the points, so the learner first has to find out which one applies.
- 3 asks for the command from lesson 2, typed from memory, with another name.
- 5 puts actions in order that depend on each other. The explanation says why no step can move.
- 9 is the hardest. The message blames the program, and the cause is the name. Someone who learned "refused means the program is down" by heart gets it wrong, and the explanation shows them why the method starts on the left.
- 10 returns to the "from" address of the first lesson, in a case that sounds completely different.

## What to take with you

1. Let the scenario create the need, then teach the idea that meets it.
2. Put the way it fails into every lesson, and tell the learner how to check.
3. Ask about cases the lesson did not show, and use the mistakes people make as wrong options.
4. Write the explanation for the person who just got it wrong.

---
title: "Eight o'clock: the doors open"
minutes: 11
---

The first customers are inside, and the phone rings. Someone cannot open the website. A minute later it rings again: another customer, another error. Mara has one hand in the dough. She needs a method, not a guess.

First she asks a question that costs nothing: "Do other websites open for you?" If they do not, the fault is on the customer's side, and there is nothing to repair in the bakery.

If only her website fails, she follows the trip. It passes three points, always in the same order:

```mermaid
flowchart LR
  accTitle: A visit passes the name, then the machine, then the program
  name[Name] --> machine[Machine] --> program[Program]
```

| Point | The question | The check |
| --- | --- | --- |
| Name | Does the name lead to the right address? | Ask `nslookup`, and compare |
| Machine | Does anything reply at that address? | Knock. "Connected" and "refused" both mean yes |
| Program | Is a program listening on the right port? | The same knock. Only "connected" means yes |

`nslookup` asks the resolver. It does not show what the customer's own phone still remembers. In the first hours after a move, the two can differ.

What if the knock on port 443 stays silent? Then try another port that should be open on that machine, such as 22. If that one connects, a firewall is guarding the first. If every port is silent, the machine is off or cannot be reached.

Work from left to right and stop at the first "no". There is no point in restarting a program when the name leads to the wrong machine. And if all three say yes, the trip is fine and the fault lies inside the program. That is a job for whoever built it.

:::example[Two calls, one minute]
"It says the name cannot be found," says the first caller. Other websites open. So Mara asks `nslookup` and gets `203.0.113.24`, the right address. For her, the name works. "Could you read me what you typed, letter by letter?"

It was `bakry.example`.

The second caller waits and waits, and nothing appears. Do other websites open? No, none of them. That caller needs their internet provider, not a baker.
:::

Both errors were real, and nothing was broken in the bakery. If Mara had restarted the server to be safe, she would have thrown out everybody who was ordering bread at that moment.

The method also works for a website that is not yours. You may not know its right address, but you can see whether the name has one, and whether anything answers there.

The questions below mix everything from this chapter.

---
title: The second bakery
minutes: 12
---

A year has passed, and Mara opens a second shop. She sits down with a pencil and draws the network herself.

```mermaid
flowchart TD
  accTitle: The router joins the staff network, the guest network and the internet
  net[Internet] --- router["Router<br/>198.51.100.90"]
  router --- staff["Staff<br/>192.168.40.0/26"]
  router --- guests["Guests<br/>192.168.40.64/26"]
```

Look at what is in that small drawing.

There is one public address, and everything behind the router shares it. Inside there are two private networks, cut out of the same `192.168.40` in blocks of 64. The staff has 0 to 63. The guests have 64 to 127. The blocks from 128 upward are still free, and Mara is already thinking about cameras.

The router stands in both networks, so it needs an address in each: `192.168.40.1` for the staff and `192.168.40.65` for the guests.

The website stays where it is. `bakery.example` still leads to `203.0.113.24`, and the second shop is simply one more place from which people visit it.

:::warning[Two networks are not a wall]
Why two networks? So that a guest's phone cannot reach the till. But splitting them does only half of the job. A packet from a guest to the till now has to go through the router, and many routers simply pass it on. They drop packets from the internet that nobody asked for, but joining their own networks is what they are made for.

So Mara adds one rule: nothing from the guest network may enter the staff network. Many routers have a switch for it, with a name like "Allow guests to access my local network", and it must be off. The names differ, so she does not trust them. She joins the guest wifi with her laptop and tries to open the till. Now failure is the right answer.
:::

Here is the whole course as five questions:

| When you want to know | Ask |
| --- | --- |
| Which machine does this name mean? | DNS |
| Which program on the machine? | The port |
| Does this address work outside the building? | Is it private or public? |
| How many machines fit? | $$2^{32-n} - 2$$ |
| Is it next door? | Do the fixed bits match? |

You could not have read that drawing when you started. Now you are going to run it. The questions below cover both chapters, so keep an eye on Mara's plan.

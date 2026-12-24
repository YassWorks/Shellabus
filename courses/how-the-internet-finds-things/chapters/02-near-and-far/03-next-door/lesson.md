---
title: Next door or far away
minutes: 8
---

Mara buys a used label printer. She connects it to the wifi, and it does not work. The laptop is on, the printer is on, both have an address, and they stand on the same table.

- laptop: `192.168.10.23/24`
- label printer: `192.168.20.9/24`

To Mara they are half a meter apart. To the laptop, the printer might as well be on another continent. How can it tell?

## The question before every packet

Before a machine sends anything, it asks itself one question: is the other address in my own network?

```mermaid
flowchart TD
  accTitle: Before sending, a machine checks if the address is in its own network
  start[A packet is ready] --> check{In my network?}
  check -->|Yes| direct[Send it directly]
  check -->|No| router[Hand it to the router]
```

If the answer is yes, it sends the packet straight to the other machine, like calling across the room. If the answer is no, it gives the packet to the router and trusts it to know the way.

Both paths are normal. The trouble starts when a machine picks the wrong one.

## Comparing the fixed bits

You already know everything you need to answer that question. Two addresses are in the same network when their fixed bits are the same.

With a /24, the fixed bits are exactly the first three numbers, so you can compare them by eye:

| | First three numbers | Last number |
| --- | --- | --- |
| Laptop | 192.168.10 | 23 |
| Till | 192.168.10 | 5 |
| Label printer | 192.168.20 | 9 |

The till is next door. The label printer is not, because 10 and 20 differ in the fixed part. So the laptop hands its packet to the router. The router has never heard of a network `192.168.20.0`, and the label is never printed.

Where did the 20 come from? Somebody typed that address into the printer by hand, for the office it stood in before. A machine that was set up by hand does not ask the router for an address. In the menu of the printer Mara changes it to `192.168.10.30`, which nobody else uses and which the router does not hand out. Then she tells her label program the new address, and the first label comes out.

## When the border falls inside a number

The guest wifi is `192.168.30.0/26`, and 26 is not a multiple of 8. The border between fixed and free lies inside the last number. The trick is to think in blocks.

A /26 has 64 addresses, so the last number is cut into blocks of 64:

| Block | Last number |
| --- | --- |
| First | 0 to 63 |
| Second | 64 to 127 |
| Third | 128 to 191 |
| Fourth | 192 to 255 |

Two addresses are next door when they are in the same block. So with a /26, `192.168.30.50` and `192.168.30.70` look like close neighbors, but there is a border at 64 between them. And `192.168.30.70` and `192.168.30.120` are in the same network, although they look further apart.

:::example[Which block is .200 in?]
Count in steps of 64: 0, 64, 128, 192, and the next one would be 256. The last step that is not above 200 is 192. So `192.168.30.200/26` belongs to the block that starts at 192, and that network is written `192.168.30.192/26`.
:::

## The wrong size

A machine needs three settings to take part in a network: its own address, the size of the network, and the inside address of the router. (A fourth one, the address of a resolver, is only needed for names.) Usually the router hands out all of them. When somebody types them in, the size is easy to get wrong, and hard to notice.

:::warning[Too sure of itself]
Suppose somebody sets the laptop to /16 instead of /24. Now it only compares the first two numbers. It believes that every address starting with `192.168` is next door, so it calls out for them directly and never asks the router. Machines in other networks never hear it. Websites still open, because their addresses start differently. Only the nearby networks seem to have vanished.
:::

:::details[How does a machine find its neighbor in the room?]
It asks everyone in the network at once: "Who has 192.168.10.5?" The till replies with a hardware number that was built into it, and from then on the packets go straight to it. This question only reaches machines in the same network, which is why a wrong size leads to silence.
:::

:::tip[The one thing to remember]
Same fixed bits: next door. Anything else: ask the router.
:::

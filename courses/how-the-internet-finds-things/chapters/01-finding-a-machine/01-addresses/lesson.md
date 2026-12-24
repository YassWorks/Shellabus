---
title: Every machine needs an address
minutes: 7
---

It is six in the morning. Mara's bakery opens in two hours, and her new website takes the orders for opening day. She types `bakery.example` into her phone and gets an error.

Then she finds an email from the company that rents her a server. That is the computer that holds her website, and it stands in a hall she has never seen. One line says "Your server: 203.0.113.24". She types those numbers instead of the name, and there it is: her website, with photos of warm bread.

So the server was fine all along. What did four numbers do that the name could not?

## A number that points at one machine

Machines on the internet are found by number. The number is called an IP address. IP stands for Internet Protocol, which is the set of rules these machines follow.

An IP address is four numbers with dots between them, such as `203.0.113.24`. Each of the four goes from 0 to 255 and never higher. (There is a good reason for 255. You will see it in the second chapter.)

An address does the same job as the address on a letter. It says where to deliver. It does not say who lives there or what is inside.

## What actually travels

A web page does not travel in one piece. It is cut into small pieces called packets, and a single photo can take hundreds of them. If one gets lost on the way, only that piece is sent again, and not the whole photo.

Every packet carries two addresses: where it is going, and where it came from.

![A packet drawn as a box. The top says from 198.51.100.7 and to 203.0.113.24. Below is a piece of the message: Please send me the front page.](assets/packet.svg)

The "to" address is easy to understand. But why write down where the packet came from?

Picture the server at the moment Mara's packet arrives. It has the front page ready, but it has never heard of Mara or her phone. The only clue about where to send the page is the "from" address on the packet it just received. So it takes that address and writes it in the "to" field of its answer.

:::example[One visit, two trips]
This is what the packets of Mara's visit look like:

| Packet | From | To |
| --- | --- | --- |
| Her request | 198.51.100.7 | 203.0.113.24 |
| The answer | 203.0.113.24 | 198.51.100.7 |

The two addresses have swapped places. Every visit to a website works like this: requests go one way, and answers come back the other.
:::

## An address is not a search

When you misspell a word in a search engine, it guesses what you meant. The network never does that. Nearly every number that follows the rules could be a real destination, so a typo usually is just a different destination.

Say Mara types `203.0.113.42`. Nothing tells her that she swapped two digits. Her packets go to whichever machine has that number, and it may belong to a stranger. If nobody uses the number, she waits until her browser gives up.

:::warning[An address says where, not who]
If Mara moves her website to another server, the website stays the same but the address changes. Anyone who wrote down the old numbers ends up in the wrong place.
:::

That is an uncomfortable way to run a bakery. Numbers are hard to remember, easy to mistype, and they change. This is exactly why names exist, and why the name `bakery.example` still has to be fixed before eight.

:::details[I have seen much longer addresses with letters in them]
Those are IPv6 addresses, such as `2001:db8::18`. The kind in this course is called IPv4. It allows about 4.3 billion addresses, which is less than one per person on Earth, so a longer kind was added next to it. Many machines have one of each. Packets, "from" and "to" work the same way for both.
:::

:::details[Can I open Mara's website myself?]
No. The names and addresses in her story are set aside for examples, so that no real server gets surprise visits from curious readers.
:::

:::tip[The one thing to remember]
The "to" address gets a packet to one machine, and the "from" address is the only way back.
:::

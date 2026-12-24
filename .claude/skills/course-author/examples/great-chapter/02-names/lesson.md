---
title: Names are for people
minutes: 9
---

Without scrolling back: what was the address of Mara's server?

If you had to think, you know why nobody prints `203.0.113.24` on a paper bag. People remember names. Packets need numbers. Something has to translate between the two, and at six this morning that something said "I have never heard of bakery.example".

## Your phone does this all day

When you tap "Mum" in your contacts, your phone dials a number you probably could not recite. The internet has the same service for websites. It is called DNS, the Domain Name System. You give it a name, and it gives you an address.

The comparison stops at one point. Your contacts are a list on your own phone. DNS has hundreds of millions of names that change every minute, and no single machine holds them all. So your phone asks somebody who knows how to find out.

Two machines do the work:

- A resolver looks up names on behalf of others. Your internet provider usually runs one, and your phone uses it without telling you.
- A name server holds the official answer for certain names. One of them is in charge of `bakery.example`.

```mermaid
sequenceDiagram
  accTitle: The phone asks the resolver, the resolver asks the name server, the address comes back, and only then does the phone contact the web server
  participant P as Phone
  participant R as Resolver
  participant N as Name server
  participant W as Web server
  P->>R: Where is bakery.example?
  R->>N: Where is bakery.example?
  N-->>R: 203.0.113.24
  R-->>P: 203.0.113.24
  P->>W: Please send the page
```

Look at the last arrow. The phone now talks to the web server directly, by number. The resolver and the name server are finished. They never see the page, and no packet is ever delivered to a name.

## The six o'clock mystery, solved

The number worked, so the server was on. The name failed, so the lookup is the step to blame. Mara can check that, because every computer has a small program that asks DNS and shows the reply. On her laptop she presses the Windows key, types `cmd` and presses Enter. (On a Mac she would open the app called Terminal.) Then she types:

```text
nslookup bakery.example
```

The reply contains this line:

```text
*** Can't find bakery.example: No answer
```

The wording differs from computer to computer. Some only repeat the name and show no address below it. Either way, DNS has no address for the name.

Names are rented, just like servers, and the company she rents hers from also runs the name server. She logs in on the website of that company, opens the DNS settings of her name, and finds the list of addresses empty. She adds `203.0.113.24`, waits ten minutes, and asks again:

```text
Server:   resolver.example
Address:  198.51.100.1

Name:     bakery.example
Address:  203.0.113.24
```

The first two lines name the resolver that was asked. The last two are the answer. The name works.

You can try this now with `example.com`, a real website that exists for practice. You may get several addresses, some of them long and with letters, and any of them will do. "Non-authoritative answer" only means that you heard it from a resolver and not from the name server itself.

:::warning[The number is not a test for every website]
Mara's server holds one website, so its number opens it. Most small websites share a server with hundreds of others. That server reads the name in the request to choose the right one. With only a number it shows an error, a security warning or somebody else's page, although nothing is broken. `nslookup` is a fair test for every name.
:::

## Answers are remembered

Why did she have to wait? Asking takes time, so the phone and the resolver both keep each answer for a while, even the answer "no address". This is called caching. Whoever owns the name decides how long an answer may be kept.

The clock keeps running when an answer is passed on. If it may be kept for 60 minutes, and the resolver has had it for 40, your phone keeps it for the last 20.

Caching keeps the web fast. It also causes one of the strangest problems you will ever see.

:::example[The website that is in two places]
Say Mara moves her website to a new server on a Tuesday and writes the new address in the name server. Her neighbor, whose phone asks a different resolver, opens `bakery.example` and sees the new site. Mara opens it at the same moment and sees the old one.

Nothing is broken. Mara visited her website twenty minutes earlier, so her phone still remembers the old address and does not ask again. Once the time limit has passed, it asks, and gets the new one.
:::

:::details[How does the resolver know which name server to ask?]
It reads the name from right to left. First it asks one of the root servers, which know who is in charge of everything ending in `.example`. That machine, in turn, knows which name server is in charge of `bakery.example`. Each one only needs to know the next, which is how DNS manages without one giant list.
:::

:::tip[The one thing to remember]
DNS turns a name into an address, and then it steps aside. When you doubt a name, ask `nslookup`.
:::

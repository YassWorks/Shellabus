---
title: Everything markdown can do
minutes: 6
---

Open localhost:port in a browser, run nginx:latest on port:80, and meet at 10:30am. It costs $49 now and $50 later.

Text can be **bold**, *italic*, ~~gone~~ or `inline code`. Links go to [example.com](https://example.com) in a new tab.

## An image

![A packet with a From field, a To field and a message](assets/packet.svg)

## A diagram

```mermaid
sequenceDiagram
  Laptop->>Resolver: Where is bakery.example?
  Resolver->>Name server: Where is bakery.example?
  Name server-->>Resolver: 203.0.113.24
  Resolver-->>Laptop: 203.0.113.24
```

```mermaid
flowchart LR
  A[Laptop] --> B{Same network?}
  B -->|Yes| C[Send directly]
  B -->|No| D[Send to the router]
```

## An embed

::html{src="assets/slider.html" height=160 title="Address counter"}

::html{src="assets/plain.html" height=160 title="A page without styles"}

## Math

The size is $$2^{32 - n}$$ addresses, and as a block:

$$
\text{hosts} = 2^{32 - n} - 2
$$

## Callouts

:::tip[Use the last two digits]
A tip with `code` and **bold**.
:::

:::warning
A warning without a title.
:::

:::example[Mara opens her shop]
An example with a list:

- one
- two
:::

:::details[Why does this work?]
Because the network part is fixed, only the free bits can change.
:::

## Lists and tables

1. First
2. Second
   - Nested

- [x] Done
- [ ] Not done

| Port | Service | Used for |
| ---: | --- | --- |
| 80 | HTTP | Pages without encryption |
| 443 | HTTPS | Pages with encryption |

> A quote keeps its place.

## Code

```ts
// Turns a prefix into a number of addresses.
export function size(prefix: number): number {
  return 2 ** (32 - prefix); // 256 for /24
}
```

```nginx
server {
  listen 80;
  server_name bakery.example;
}
```

```
Plain text without a language, with a line that is long enough to need sideways scrolling on a phone.
```

::unknown[thing]

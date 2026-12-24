---
title: What the slash means
minutes: 9
---

Mara wants free wifi for her guests, on a network of its own. She opens the settings page of the router. It suggests `192.168.30.0` for the new network and asks a single question: "Network size?" Next to it stands the network she already has: `192.168.10.0/24`.

She needs room for 50 phones, and the new network should be smaller than the one she has. Some messages go to every device in a network, so a small one stays quieter. Should she type a bigger number than 24, or a smaller one?

Make a guess before you read on. Most people get this wrong the first time.

## Why everything stops at 255

Computers store numbers in switches that are either off or on, written as 0 or 1. One such switch is called a bit.

With one bit you can count two things: 0 and 1. Add a second bit and you have four combinations: 00, 01, 10, 11. Every extra bit doubles the count, because each old combination now exists twice, once with a 0 in front and once with a 1.

| Bits | Combinations |
| --- | --- |
| 1 | 2 |
| 2 | 4 |
| 3 | 8 |
| 4 | 16 |
| 8 | 256 |

Each of the four numbers in an IP address is stored in 8 bits. That gives 256 combinations, and counting starts at 0, so the highest one is 255. That is the reason you were promised in the first lesson.

Four numbers of 8 bits each make 32 bits for the whole address.

## The fixed part and the free part

A network is a block of addresses that belong together. All of them start with the same bits, and only the rest differs from machine to machine.

The number after the slash says how many bits are the same. In `192.168.10.0/24`, the first 24 bits are fixed. That is three numbers of 8 bits: `192.168.10`. The last 8 bits are free, so the block holds 256 addresses, from `192.168.10.0` to `192.168.10.255`.

Now move the slider and watch the two parts. Start by going from 24 to 25.

::html{src="assets/network-size.html" height=330 title="Move a slider to change the number after the slash and see how many machines fit"}

Going from 24 to 25 cut the network in half. That is why so many people guess wrong: the number counts the fixed bits, the ones that machines cannot use. A bigger number after the slash means a smaller network.

You can also calculate the size. With $$n$$ fixed bits, $$32 - n$$ bits are free, and each free bit doubles the count:

$$
2^{32-n}
$$

For a /26 that is 32 minus 26, so 6 free bits. Doubling 1 six times gives 2, 4, 8, 16, 32, 64, which is written $$2^6 = 64$$. It works backwards too. If you need 64 addresses, that takes six doublings, so 6 bits must be free and the other 26 are fixed.

## Two addresses are taken

A /26 has 64 addresses, but it only has room for 62 machines. In every block, two addresses have a job of their own:

- the first one stands for the network as a whole, such as `192.168.10.0`
- the last one reaches every machine in the network at once, such as `192.168.10.255`

What is left for machines is $$2^{32-n} - 2$$.

:::example[Room for 50 phones]
Mara counts what she needs: 50 phones, one address for the router, and a few to spare. Then she compares sizes:

| Size | Addresses | For machines |
| --- | --- | --- |
| /27 | 32 | 30 |
| /26 | 64 | 62 |
| /25 | 128 | 126 |

A /27 is too small. A /26 is the smallest that works. She types 26, a bigger number than 24.
:::

:::warning[A full network looks like broken wifi]
The router gives each device an address when it joins. When none is left, the next phone may still show full signal, but it cannot open a single page. Its wifi settings then show no address, or one that starts with 169.254, which a device makes up when nobody gives it one. Many routers also keep an address reserved for hours after a phone has left, so count the guests of a whole day and not only the chairs. When in doubt, choose the next larger size.
:::

:::details[My router shows 255.255.255.0 and no slash]
That is the same information in an older form, called a subnet mask. Every 255 stands for 8 fixed bits, so 255.255.255.0 is a /24. A /26 has two more fixed bits and is written 255.255.255.192.
:::

:::tip[The one thing to remember]
The slash counts the fixed bits. One more bit fixed means half the addresses.
:::

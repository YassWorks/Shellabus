---
title: The address everyone has
minutes: 8
---

The bakery has survived its first week, and Mara sets up the back office. A till and a printer join her laptop on the wifi of the shop. She looks up the address of the laptop in its network settings: `192.168.10.23`.

She mentions it to Jonas, who has the bookshop. He is silent for a moment. "That is my laptop," he says. He checks, at home, on the other side of town. His laptop has the address `192.168.10.23` as well.

In the first chapter an address led to exactly one machine. Here are two machines with the same one, and both work perfectly. How?

## Addresses that stay indoors

Three groups of addresses are set aside for use inside homes, shops and offices. They are called private addresses:

| From | To |
| --- | --- |
| 10.0.0.0 | 10.255.255.255 |
| 172.16.0.0 | 172.31.255.255 |
| 192.168.0.0 | 192.168.255.255 |

Private addresses mean nothing outside the building they are used in. The machines that pass packets along on the internet throw away every packet that is going to one.

That is why they can repeat. Think of the word "kitchen". Inside your home, "put it in the kitchen" is perfectly clear, although every home has one. On an envelope, "The Kitchen" gets a letter nowhere. But one home cannot have two of them. If two machines on the wifi of the shop share an address, packets for one of them end up at the other.

The other addresses that machines use on the internet are public. A public address is unique in the whole world, like the `203.0.113.24` of Mara's web server.

## One public address for the whole shop

Inside the shop, private addresses are all you need. The till sends a receipt from `192.168.10.5` to the printer at `192.168.10.9`, and nothing ever leaves the building.

But how does the laptop open a website, if nobody out there can reply to `192.168.10.23`?

Through the router. That is the box from the internet provider that joins the network of the shop to the rest of the world. It also hands every device its private address when the device joins the wifi. The router itself has two addresses: `192.168.10.1` on the inside, and `198.51.100.7` on the outside. Every packet that leaves the shop goes through it, and on the way out the router does something clever:

1. It writes down which machine in the shop sent the packet, and where it is going.
2. It replaces the private "from" address with its own public one.
3. When the answer comes back, it looks at its notes, puts the private address in the "to" field, and passes the packet on.

```mermaid
flowchart LR
  accTitle: The till, the printer and the laptop share the public address of the router
  till["Till<br/>192.168.10.5"] --> router["Router<br/>198.51.100.7"]
  printer["Printer<br/>192.168.10.9"] --> router
  laptop["Laptop<br/>192.168.10.23"] --> router
  router --> server["Web server<br/>203.0.113.24"]
```

This trick is called NAT, network address translation. You have seen it at work already. In the first lesson the packets of Mara's phone said they came from `198.51.100.7`. That was never the address of her phone. The phone was on the wifi of the shop, and the server only ever saw the router.

:::example[The same packet, inside and outside]
| Where | From | To |
| --- | --- | --- |
| Between laptop and router | 192.168.10.23 | 203.0.113.24 |
| Between router and server | 198.51.100.7 | 203.0.113.24 |

Only the "from" address changes. If the router changed the "to" address as well, the packet would end up somewhere else.
:::

## What does not work

Jonas wants to print a birthday card in the shop, so he sends it from home to `192.168.10.9`. His laptop looks for that address in his own home. There it belongs to his television, or to nothing at all. The packet never crosses the street.

:::warning[Strangers cannot start a conversation]
Suppose a packet arrives from the internet at `198.51.100.7`, and no machine in the shop has asked for it. The router finds nothing in its notes, does not know whom it is for, and drops it. That keeps most unwanted visitors out, as long as nobody has set up an exception in the router.

Her web server is a different case. It has a public address of its own and stands behind no such router, so anybody can start a conversation with it. That is what it is for.
:::

:::details[How do I find these addresses at home?]
On Windows, open the Command Prompt and type `ipconfig`. "IPv4 Address" is your computer, and "Default Gateway" is the inside address of your router. On a Mac or a phone, open the wifi settings and tap the network you are connected to.

If you type the address of the router into a browser, you reach its settings page. The password is often printed on the bottom of the box.
:::

:::details[What if two laptops visit the same website at the same moment?]
Then two answers come back to the same public address, from the same server. The router tells them apart by port. When it changes the "from" address, it also gives each connection its own "from" port, and it writes that in its notes too.
:::

:::tip[The one thing to remember]
Private addresses repeat in every building. The router lends its single public address to all machines behind it.
:::

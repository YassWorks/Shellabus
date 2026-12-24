---
title: One machine, many doors
minutes: 9
---

Twenty to seven. The website opens by name, and to be safe Mara orders a loaf from her own shop. The website says thank you. The email that should announce the order never arrives.

Here is the odd part. The program that shows her website and the program that handles her mail run on the same server, with the same address. A packet arrives at `203.0.113.24`. Which of the two programs should get it?

The address cannot say. It leads to the machine and stops there.

## A second number

Every packet also carries a port: a number that says which program on the machine it is for. The address brings the packet to the machine. The port brings it to the program.

```mermaid
flowchart LR
  accTitle: Packets for one address are handed to different programs by port
  packet[Packet] --> server["203.0.113.24"]
  server -->|port 443| web[Website]
  server -->|port 25| mail[Mail]
  server -->|port 22| remote[Remote control]
```

Think of an apartment building. The street address gets you to the building, and the number on the door gets you to the right home. There is one difference. In a building the door is there even when nobody lives behind it. A port only opens when a program is listening on it, which means the program has told the machine: "Packets for this number are mine."

Two programs cannot listen on the same port of the same address. The second one refuses to start, usually with the message "address already in use". It means that the port is taken. (Hundreds of websites can still share one server, because a single program listens on port 443 and serves them all.)

## Why you never type one

You have opened thousands of websites without typing a port. That works because people agreed on standard numbers long ago:

| Port | Used for |
| --- | --- |
| 443 | Websites with encryption, `https://` |
| 80 | Websites without encryption, `http://` |
| 25 | Mail from one server to another |
| 22 | Controlling a server from far away |

Encryption scrambles the content, so that only the browser and the server can read it. For everyone along the way it is noise.

When you open `https://bakery.example`, your browser fills in 443 for you. For any other port you write it yourself, after a colon: `https://bakery.example:8443`. The same works with an address: `203.0.113.24:25` means port 25 on Mara's server.

Any number up to 65535 can be a port. The standard ones are a habit, not a law. A website on port 8443 works perfectly well, but only for people who know the number.

## Knock on a port

You can try a port without a browser. Open the same window as for `nslookup` and type:

```text
curl -v telnet://203.0.113.24:25
```

`telnet` means "connect, and ask for nothing", and `-v` means "tell me everything". A name works in place of the number. The reply is several lines long. Look for the one with one of these words:

| You see | It means |
| --- | --- |
| "Connected" or "Established connection" | A program is listening. Leave with Ctrl and C. |
| "Refused", within a few seconds | A machine replied, but usually nobody is listening on this port. |
| "Timed out", after a long wait | Nothing came back at all. |

"Refused" is good news of a kind, because something is alive at that address. After "timed out" you know much less. The machine may be off, the address may be wrong, or a firewall is in the way. A firewall is a guard that throws away packets for ports that should stay closed, usually without a word. It can sit on the server itself or in front of it.

Try it with the practice site from the last lesson. `example.com:443` connects at once. `example.com:22` stays silent until your computer gives up, because a guard keeps that door shut.

:::example[Mara finds her missing mail]
Mara knocks on two ports of her server:

- `203.0.113.24:443` connects at once.
- `203.0.113.24:25` is refused at once.

The first result shows that the address is right and the server is on. So the refusal on port 25 most likely means that the mail program is not running. She looks, and it was never started. She starts it, orders another loaf, and the email drops into her inbox.
:::

:::warning[Refused by whom?]
"Refused" tells you that some machine replied. If the address is wrong, it was a stranger's machine. Check the address before you blame the program.
:::

:::details[My computer says something else]
"No route to host" and "unreachable" mean that the packet found no way to the machine. Treat them like silence. If Windows complains about a URI, you opened PowerShell instead of the Command Prompt. Type `curl.exe` there instead of `curl`.
:::

:::details[Port 25 stays silent when I try it at home]
Many internet providers throw away packets to port 25, because infected computers used it to send spam. That silence comes from a guard on your side of the trip and says nothing about the server. Try another port, or try from another place.
:::

:::details[Does Mara's phone have ports too?]
Yes. Every packet carries two ports, just as it carries two addresses. For its own side the phone picks a free high number, such as 52814, and a different one for each connection. When the answer comes back to that port, the phone knows which app or browser tab was waiting for it.
:::

:::tip[The one thing to remember]
The address finds the machine. The port finds the program.
:::

# Course format

A course is one `.zip` file with text files and images inside. This page describes version 1 of the format. Every example can be copied as it is.

## The smallest course

```
course.yaml
chapters/
  01-basics/
    chapter.yaml
    01-addresses/
      lesson.md
```

`course.yaml`

```yaml
format: 1
id: networking-101
title: Networking 101
description: How machines find and talk to each other.
```

`chapters/01-basics/chapter.yaml`

```yaml
title: The basics
```

`chapters/01-basics/01-addresses/lesson.md`

```markdown
---
title: Every machine needs an address
---

A letter without an address goes nowhere. The same is true for data.
```

Put `course.yaml` and `chapters` in a zip and drop it into the app. One wrapper folder around them is fine.

## Files and folders

```
course.yaml                 required
chapters/                   required
  01-basics/
    chapter.yaml            required in every chapter
    01-addresses/
      lesson.md             required in every lesson
      questions.yaml        optional
    02-ports/
      lesson.md
      questions.yaml
assets/                     optional: images and HTML files
  packet.png
  subnet-explorer.html
```

### course.yaml

| Key | Required | Meaning |
| --- | --- | --- |
| `format` | yes | Always `1`. |
| `id` | yes | Identifies the course. Lowercase letters, digits and hyphens. |
| `title` | yes | Shown everywhere. |
| `description` | yes | One or two sentences for the library. |
| `version` | no | Any text. Shown when a newer copy replaces the course. |
| `author` | no | Shown on the course page. |
| `language` | no | A code such as `en` or `pt-BR`. The default is `en`. |
| `direction` | no | `ltr` or `rtl`. The default is `ltr`. |
| `cover` | no | An image, 16:9 looks best. |

```yaml
format: 1
id: networking-101
title: Networking 101
description: How machines find and talk to each other.
version: 1.0.0
author: Jane Doe
language: en
direction: ltr
cover: assets/cover.png
```

### chapter.yaml

```yaml
title: The basics
description: Names, addresses and ports.
```

`description` is optional.

### lesson.md

A lesson starts with its settings between two `---` lines. The markdown follows.

```markdown
---
title: Every machine needs an address
minutes: 6
---

The lesson starts here. The title is shown above it, so do not repeat it.
```

`minutes` is optional.

## Order and IDs

- Chapter and lesson folders start with a number and a hyphen. The number sets the order, so `2-ports` comes before `10-review`.
- The ID is the rest of the name. `01-basics/02-ports` has the ID `basics/ports`.
- The rest of the name uses lowercase letters, digits and hyphens.
- Two folders next to each other cannot share a number or an ID.
- Progress is saved under the IDs. You can change the numbers to reorder lessons without touching anyone's progress. Changing the text of a folder name makes it a new lesson.
- Changing the `id` in `course.yaml` makes it a new course.

## Writing YAML

- Every value is read as the exact text you typed. `1.10` stays `1.10`, `010` stays `010`, and `yes` and `null` are ordinary words.
- Unknown keys are errors, so a typo never goes unnoticed.
- Values are easier to read without quotes. Use quotes when a value starts with one of these characters: `` ` ``, `*`, `&`, `!`, `%`, `@`, `[`, `{`, `>`, `|`, `#`, or when it contains `: ` or ` #`.
- Use `|` for text that spans lines or holds backslashes, quotes or blanks. Inside it nothing needs an escape:

```yaml
explanation: |
  The path is `C:\temp`, and the "s" in https stands for secure.

  This is a second paragraph.
```

## Lesson content

Lessons are written in GitHub flavored markdown: headings, lists, task lists, tables, links, quotes, inline code and code blocks. Prompts, options, hints and explanations accept the same markdown.

- Start headings at `##`. The lesson title is the only larger one.
- Links to websites open in a new tab. They must start with `https://`, `http://` or `mailto:`.
- HTML tags in markdown are not shown. Use the features below.

### Images

```markdown
![A packet with a sender address and a receiver address](assets/packet.png)
```

- Paths start at the course root, never at the lesson. Images from the internet are not allowed, because a course must work offline.
- Supported types: png, jpg, jpeg, gif, webp, avif and svg.
- The text in the brackets describes the image for people who cannot see it. Leaving it out is a warning.
- The learner can click an image to enlarge it.

### Diagrams

A code block with the language `mermaid` becomes a [Mermaid](https://mermaid.js.org/intro/) diagram in the colors of the app.

````markdown
```mermaid
flowchart LR
  laptop[Laptop] --> router[Router] --> server[Server]
```
````

- Do not set colors in the diagram, and keep it small: about eight boxes fit on a phone.
- A line such as `accTitle: How a packet leaves the house` under the first line names the diagram for screen readers. Without it they read out the labels.

### Interactive HTML

```markdown
::html{src="assets/subnet-explorer.html" height=400 title="Subnet explorer"}
```

- `src` is required. `title` describes the embed for screen readers, and leaving it out is a warning.
- `height` is the height in pixels while the file loads. After that the frame follows the content, between 40 and 1600 pixels.
- The file runs in a locked frame. It has no network, no storage and no access to the page. Scripts and styles must be inline, and images must be `data:` URIs or inline SVG. Links inside it do nothing.

The app is dark. A file that uses at least one of the variables below gets the colors, the fonts and a transparent page of the app. A file that uses none of them is shown exactly as it is, on a plain white page.

| Variable | Use |
| --- | --- |
| `--background`, `--foreground` | Page and text |
| `--card`, `--card-foreground` | Raised boxes and the text on them |
| `--muted`, `--muted-foreground` | Quiet boxes and secondary text |
| `--primary`, `--primary-foreground` | Main buttons and the text on them |
| `--border` | Lines and frames |
| `--success`, `--warning`, `--destructive` | Right, careful and wrong |
| `--radius` | Corner radius |
| `--font-sans`, `--font-mono` | Text and code |

A complete file:

```html
<style>
  body { padding: 16px; }
  input { width: 100%; accent-color: var(--primary); }
  output { color: var(--success); font-size: 28px; }
</style>
<label for="bits">Free bits</label>
<input id="bits" type="range" min="0" max="16" value="8">
<p>Addresses: <output id="size">256</output></p>
<script>
  const bits = document.getElementById("bits");
  bits.oninput = () => {
    document.getElementById("size").value = 2 ** bits.value;
  };
</script>
```

### Math

Formulas use LaTeX between double dollar signs. On their own lines they become a block.

```markdown
A network with $$n$$ fixed bits has $$2^{32-n}$$ addresses.

$$
hosts = 2^{32-n} - 2
$$
```

A single dollar sign is always plain text, so "$5 now and $6 later" is safe.

### Callouts

```markdown
:::tip[Use the last two digits]
The title in brackets is optional.
:::

:::warning
Changing this on a live server disconnects everyone.
:::

:::example[Mara opens her shop]
An example can hold lists, code and images.
:::
```

### Collapsible detail

For depth that curious readers want and others can skip. Never hide something a question needs.

```markdown
:::details[Why does this work?]
Every extra bit doubles the number of combinations.
:::
```

Any other word after the colons is shown as plain text and reported as a warning. Text such as `localhost:port`, `nginx:latest` and `10:30am` is always safe.

### Code

A block with a language is highlighted and gets a copy button.

````markdown
```nginx
server {
  listen 80;
}
```
````

## Questions

`questions.yaml` is a list. The learner sees one question at a time, answers once, and then gets the correct answer and the explanation. There are seven types.

Every type accepts these keys:

| Key | Required | Meaning |
| --- | --- | --- |
| `type` | yes | One of the seven names below. |
| `prompt` | yes | The question. Only `blanks` can do without it. |
| `hint` | no | Help the learner can ask for before checking. |
| `explanation` | no | Shown after checking. Leaving it out is a warning. |

A question with several parts is correct when every part is correct. Each part is also marked on its own.

### choice

```yaml
- type: choice
  prompt: Which of these are private addresses?
  options:
    - text: 10.0.0.5
      correct: true
    - text: 192.168.1.20
      correct: true
    - text: 8.8.8.8
      why: This one is public. It belongs to Google's DNS service.
  explanation: The 10.x.x.x and 192.168.x.x ranges are reserved for private networks.
```

- One correct option gives radio buttons. More than one gives checkboxes and "Select all that apply". `multiple: true` forces checkboxes, so that the number of correct options is not given away.
- `why` appears next to that option after checking.
- Options are shuffled. `shuffle: false` keeps your order, which suits true or false and options that form a scale.

### blanks

```yaml
- type: blanks
  prompt: Complete the sentence.
  text: |
    HTTP uses port {{80|eighty}} and HTTPS uses port {{443}}.
  explanation: The S in HTTPS stands for secure, and secure traffic got its own port.
```

- `{{80|eighty}}` accepts both answers. The first one is shown as the correct answer.
- Blanks work in paragraphs, lists, tables, inline code and code blocks. They do not work inside links, formulas and diagrams.
- Write `text: |` and put the text on the next lines. Without it, YAML stumbles over text that starts with `{{`, and over `\{{` in double quotes.
- `\{{` writes a literal `{{`. Inside a blank, `\|` writes a literal `|`.
- `caseSensitive: true` makes capitals count.

With `bank` the learner picks from words instead of typing. The bank holds every correct answer plus the wrong words you list. An empty list `[]` is allowed.

````yaml
- type: blanks
  prompt: Make this server answer secure traffic.
  text: |
    ```nginx
    server {
      listen {{443}} {{ssl}};
    }
    ```
  bank: ["80", tcp]
  explanation: Secure traffic arrives on port 443, and `ssl` tells the server to decrypt it.
````

### text

```yaml
- type: text
  prompt: What does DNS stand for?
  answers: [Domain Name System, Domain Name Service]
  explanation: It turns names people remember into addresses machines use.
```

List every answer you would accept. The first one is shown as the correct answer. `caseSensitive: true` makes capitals count.

### match

```yaml
- type: match
  prompt: Link each protocol to its job.
  pairs:
    - left: DNS
      right: Turns names into addresses
    - left: DHCP
      right: Hands out addresses
  extras: [Encrypts traffic]
  explanation: DHCP gives you an address. DNS finds everyone else's.
```

`extras` are optional wrong items for the right side. When two right sides are the same, either one counts.

### order

```yaml
- type: order
  prompt: What happens when you open a website?
  items:
    - The browser asks DNS for the address
    - DNS replies with an IP address
    - The browser connects to that address
    - The server sends the page
  explanation: No connection is possible until the name becomes an address.
```

Write at least three items in the correct order. The learner never starts with the correct order.

### categorize

```yaml
- type: categorize
  prompt: Private or public?
  groups:
    - name: Private
      items: [10.1.2.3, 192.168.0.1]
    - name: Public
      items: [8.8.8.8, 1.1.1.1]
  explanation: Private ranges never appear on the open internet.
```

Two to five groups, each with at least one item.

### number

```yaml
- type: number
  prompt: How many addresses are in a /26 network?
  answer: 2^6
  unit: addresses
  hint: A /26 leaves 6 bits free.
  explanation: 32 minus 26 leaves 6 free bits, and $$2^6 = 64$$.
```

The learner answers on a calculator and can enter a calculation instead of a result.

| Key | Default | Meaning |
| --- | --- | --- |
| `answer` | none | A number or a calculation. |
| `tolerance` | `0` | How far off an answer may be: `0.01`, or a share of the answer such as `1%`. |
| `unit` | none | Shown next to the number. |
| `keys` | `basic` | `basic`, `scientific` or a list such as `[".", "+", "sqrt", "log2"]`. |
| `angle` | `rad` | `deg` makes `sin`, `cos` and `tan` use degrees. |

- `basic` holds `. + - * / ^ ( )`. `scientific` adds `sqrt % mod abs log ln log2 sin cos tan pi e`. Digits are always there.
- `log` has base 10, and `%` divides by 100. `-2^2` is -4, `2^3^2` is 512, and `2(3+1)` is 8.
- When the result has endless decimals, say in the prompt how to round and set a matching `tolerance`.
- An unfinished calculation or a division by zero shows a message and never counts as wrong.

## Typed answers

For `text` and `blanks`, the app ignores spaces around the answer, repeated spaces, the style of quotes, and capitals unless `caseSensitive` is `true`. Typos are not forgiven, so list reasonable variants.

## Limits

- 200 MB unpacked, 50 MB for one file, 5,000 files.
- Hidden files and system files such as `.DS_Store` and `__MACOSX` are ignored.

## Checking a course

The app shows every problem when you import a zip. Errors stop the import. Warnings do not.

The course tool runs the same checks without the app. It needs Node 20 or newer and nothing else, and it comes with the skill in `scripts/course.mjs`.

```sh
node course.mjs new my-course
node course.mjs validate my-course
node course.mjs pack my-course
```

`new` creates a starter course. `pack` checks strictly, which means warnings count as errors, and writes the zip.

Besides mistakes in the files, the tool warns about missing explanations, images without a description, unused assets, lessons over 1,200 words, embeds that need the network, and a correct option that is much longer than the others.

## Editor support

The skill also holds JSON Schemas for every YAML file. With them an editor completes keys and marks mistakes while you type. In VS Code, install the YAML extension by Red Hat and add this to `.vscode/settings.json`, with the path to your copy of the skill:

```json
{
  "yaml.schemas": {
    "./course-author/schemas/course.schema.json": "**/course.yaml",
    "./course-author/schemas/chapter.schema.json": "**/chapter.yaml",
    "./course-author/schemas/questions.schema.json": "**/questions.yaml"
  }
}
```

Editors do not check the settings at the top of `lesson.md`. The tool does.

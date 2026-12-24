# Visuals

For every lesson, ask one question: is there something here that words explain badly? Often the answer is no, and then the lesson needs no visual. A diagram that repeats the paragraph above it costs time and teaches nothing.

| What the learner has to see | Use |
| --- | --- |
| Who talks to whom, and when | Mermaid sequence diagram |
| Steps with decisions, parts and how they connect | Mermaid flowchart |
| States of one thing, and what changes them | Mermaid state diagram |
| What happens when a value changes | Interactive HTML |
| How something really looks | An image from the material |
| The shape or the parts of something | An SVG you draw |
| Values to compare or look up | A table, not a picture |
| A trend in data | An SVG chart you draw, with the numbers in the text |

Never add decoration. Never show a picture you made as if it were a photo, a screenshot or a measurement.

The app is dark. It has light text on a nearly black page, and everything you make must work on it.

## Diagrams

Use a code block with the language `mermaid`:

````markdown
```mermaid
flowchart LR
  accTitle: An order waits for the payment before it is packed
  order[Order] --> payment{Paid?}
  payment -->|yes| pack[Pack]
  payment -->|no| remind[Remind]
```
````

- Keep it small, because it has to be readable on a phone: up to eight boxes, up to four participants in a sequence, labels of one to three words. If it does not fit, it shows two ideas. Make two diagrams.
- `flowchart LR` suits up to four boxes in a row. Use `flowchart TD` for longer chains.
- Do not set colors, themes or fonts. The app does it.
- `accTitle:` on the second line says what the diagram shows, for people who cannot see it. Write the message and not the type: "The page is only sent after the address is known", not "Sequence diagram".
- Put labels with brackets, colons or quotes in double quotes: `server["203.0.113.24"]`.
- Say in the text what to look at: "Look at the last arrow."
- `validate` checks the syntax of every diagram. It cannot tell whether the diagram is clear.

## Interactive HTML

Build one when changing a value and seeing the result builds an understanding that a table cannot. A slider that shows a network shrinking is worth it. A button that reveals a text is not.

Good candidates: how two quantities depend on each other, a threshold where something flips, an algorithm to step through, a layout to try. One or two in a course is normal. None is fine.

`examples/embed.html` is a complete one. Include a file with:

```markdown
::html{src="assets/network-size.html" height=430 title="Move the slider and watch the network shrink"}
```

Tell the learner what to try, and what to notice: "Move the slider one step to the left. What happens to the number of addresses?" Then explain it below. Whoever cannot use the embed must still be able to follow the lesson and answer the questions.

### It must be self-contained

The file runs in a locked frame without network, storage or access to the page.

- All CSS and JavaScript inline. No CDN, no web fonts, no `fetch`, no `localStorage`.
- Images as inline SVG or `data:` URIs.
- No links to other pages, and no `alert` or `prompt`.
- The frame grows with its content. Do not give the body a fixed height or `100vh`.

### It must look like the app

As soon as the file uses one of the variables of the app, such as `var(--foreground)`, it gets its colors, its fonts and a transparent page. Use variables for every color:

```css
body { padding: 16px; }
.box { border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); }
.quiet { color: var(--muted-foreground); }
.good { color: var(--success); }
button { background: var(--primary); color: var(--primary-foreground); }
```

`format.md` lists all of them. A file that uses none is shown unchanged on a white page. That is right for a finished page that came with the material, and wrong for one you write.

To look at a file outside the app, put this block at the top while you work, and remove it afterwards:

```html
<style>
  :root {
    --background: #202020; --foreground: #fafafa; --card: #2a2a2a; --card-foreground: #fafafa;
    --muted: #373737; --muted-foreground: #ababab; --border: #ffffff1a; --radius: 10px;
    --primary: #e5e5e5; --primary-foreground: #171717;
    --success: #42d18e; --warning: #f5b83d; --destructive: #ff6467;
    --font-sans: system-ui; --font-mono: ui-monospace, monospace;
  }
  body { margin: 0; background: var(--background); color: var(--foreground); font: 16px/1.6 var(--font-sans); }
</style>
```

### It must work for everyone

- Readable and usable at a width of 360 pixels, without scrolling sideways.
- Buttons and handles at least 44 pixels high.
- Usable with the keyboard. Real `<button>`, `<input>` and `<select>` elements give you that for free. If something can be dragged, add buttons that do the same.
- A `<label>` for every control, and `aria-live="polite"` on the result.
- Never use color as the only sign. Add a word, a number or a shape.
- Nothing moves by itself. Start animations with a button, and respect `prefers-reduced-motion`.

## Images

- Use images from the material when they teach something. Crop them to what matters.
- Store them in `assets/` with a speaking name, and keep them small: 1,600 pixels wide is plenty.
- If a figure only holds text or a table, rewrite it as text or a table.
- Write alt text that gives the information, not the appearance: `![The queue grows from 3 to 400 orders between 9:00 and 9:10, then stays flat]`, not `![Chart]`. If the image holds something a question needs, say it in the text as well.
- A diagram from the source uses the terms of the source. If your course uses others, draw it again.

### Drawing an SVG

An SVG file is shown as an image. It cannot use the variables of the app, and it does not get its fonts.

- Give it a background of its own, such as a `<rect>` in `#171717` with rounded corners, and light lines and text.
- Set `viewBox`, `width` and `height`. A drawing 720 units wide with text of 18 units or more stays readable on a phone.
- Use `font-family="system-ui, sans-serif"`. Leave space around the text, because fonts differ.
- Two or three colors, with one of them for the thing that matters.
- For a chart, start the axis at zero for bars, label values directly instead of using a legend, and use only numbers that are in the material.

The cover of the course is an image in 16:9. A simple SVG with one motif from the running scenario is enough. It is optional.

## Look at it

If you have a browser, look at every diagram, image and embed before you deliver. The best way is to load the packed course into the app and open each lesson, once in a wide window and once at 360 pixels.

- Can you read every label without zooming?
- Does the eye land first on what matters?
- Move every control to both ends. Does anything overlap, jump or show `NaN`?
- Use the embed with the Tab and arrow keys only.

If you have no browser, keep the visuals simple, and say in the final message that nobody has looked at them.

## Rights

Images and long passages from the material usually belong to someone. For private study this is rarely a problem. If the course will be shared, tell the user which images came from where, and offer to draw your own.

# The Markdown manual

**English** · [Español](README.es.md) · [Deutsch](README.de.md)

Everything a page written in Markdown can do here, each thing with its result. The source is [this same file](https://github.com/patchamama/GitHub-File-Renderer/blob/main/examples/markdown/README.md).

![Mountains in the morning](pictures/morning.svg)

## Contents

1. [Headings](#headings)
2. [Text](#text)
3. [Lists](#lists)
4. [Links](#links)
5. [Pictures](#pictures)
6. [Videos](#videos)
7. [Notices](#notices)
8. [Panels that hide things](#panels-that-hide-things)
9. [Tables](#tables)
10. [Code](#code)
11. [Diagrams](#diagrams)
12. [Questions](#questions)
13. [Comments](#comments)

## Headings

The page has a single level 1, its title.

```md
## Level 2 begins a section
### Level 3
#### Level 4
##### Level 5
```

### Level 3

#### Level 4

##### Level 5

## Text

**Bold**, *italic*, ***both***, ~~struck out~~, `code`, <mark>marked</mark>, <ins>underlined</ins>, H<sub>2</sub>O, x<sup>2</sup> and keys such as <kbd>Ctrl</kbd> + <kbd>N</kbd>.

<span style="color:#b8500a;font-weight:700">Styles inside the text</span> are painted here; GitHub leaves them out.

A note goes at the foot of the page.[^one]

[^one]: The foot of the page, with a way back.

## Lists

- First
- Second
  - With another inside
    - And one more

Numbered:

1. First
2. Second
   1. With another inside

To do:

- [x] Write the text
- [x] ~~Choose the pictures~~
- [ ] Publish it

## Links

To [another Markdown page](pages/another.md), to [a part of this one](#notices), to [a page in HTML](../web/index.html) and to [another site](https://commonmark.org).

## Pictures

A picture of the repository, found from the place of this file:

![Mountains in the evening](pictures/evening.svg)

With its size, side by side:

<img src="pictures/morning.svg" width="210" alt=""> <img src="pictures/noon.svg" width="210" alt="">

## Videos

A link to YouTube alone in its line becomes the video. The player is loaded only when you press it.

[Big Buck Bunny](https://www.youtube.com/watch?v=aqz-KE-bpKQ)

## Notices

> [!NOTE]
> Something worth knowing.

> [!TIP]
> A shorter way to do it.

> [!IMPORTANT]
> Without this it does not work.

> [!WARNING]
> Careful: this can go wrong.

> [!CAUTION]
> Error: this breaks things.

> And a quote, which is somebody else speaking.

## Panels that hide things

<details>
<summary>Show the answer</summary>

Inside there is room for **anything**:

- 6 × 7 = **42**
- `code`

</details>

<details open>
<summary>A second panel, open from the beginning</summary>

| a | b |
|---|---|
| 1 | 2 |

</details>

## Tables

| Left | Center | Right |
|:---|:---:|---:|
| Pawn | ♟ | 1 |
| Knight | ♞ | 3 |
| Queen | ♛ | 9 |

## Code

With colors, and a button that copies it:

```js
// 3 + 4 = 7
const add = (a, b) => a + b
console.log(add(3, 4))
```

```diff
- const old = 1
+ const fresh = 2
```

## Diagrams

With [Mermaid](https://mermaid.js.org), written as text:

```mermaid
flowchart LR
  A[Repository] --> B{"Private?"}
  B -- "yes" --> C[Ask for the key] --> D((" Open "))
  B -- "no" --> D
```

```mermaid
sequenceDiagram
  participant P as You
  participant A as App
  participant G as GitHub
  P->>A: Open it
  A->>G: Give me the page
  G-->>A: Here it is
  Note over A: Kept for later
```

```mermaid
pie title Your week
  "Write" : 3
  "Read" : 5
  "Play" : 4
```

## Questions

A block of code of the kind `quiz` can be answered here:

```quiz
? What makes text bold?
- [ ] _one line_
- [x] **two asterisks**
- [ ] # a hash
> Two asterisks, or two underscores, on each side.

? Which piece jumps over others?
- [ ] The bishop
- [ ] The rook
- [x] The knight
> The knight, in chess.
```

## Comments

Between this line and the next there is a comment that nobody sees.

<!-- this comment is not shown -->

It is only in the source.

---

A rule separates parts. That is all. [Back to the top](#the-markdown-manual)

# The Markdown manual

**English** · [Español](README.es.md) · [Deutsch](README.de.md)

Everything a page written in Markdown can do here, each thing with its result. The source is [this same file](https://github.com/patchamama/GitHub-File-Renderer/blob/main/examples/markdown/README.md). Each example shows what is written and, beside or below it, what comes out.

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

<div class="example">
<div class="code" data-label="Code">

```md
### Level 3
#### Level 4
##### Level 5
```

</div>
<div class="result" data-label="Result">

### Level 3
#### Level 4
##### Level 5

</div>
</div>

## Text

<div class="example">
<div class="code" data-label="Code">

```md
**Bold**,
*italic*,
***both***,
~~struck out~~,
`code`,
<mark>marked</mark>,
<ins>underlined</ins>,
H<sub>2</sub>O,
x<sup>2</sup> and keys such as <kbd>Ctrl</kbd> + <kbd>N</kbd>.
```

</div>
<div class="result" data-label="Result">

**Bold**,
*italic*,
***both***,
~~struck out~~,
`code`,
<mark>marked</mark>,
<ins>underlined</ins>,
H<sub>2</sub>O,
x<sup>2</sup> and keys such as <kbd>Ctrl</kbd> + <kbd>N</kbd>.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
<span style="color:#b8500a;font-weight:700">Styles inside the text</span> are painted here; GitHub leaves them out.
```

</div>
<div class="result" data-label="Result">

<span style="color:#b8500a;font-weight:700">Styles inside the text</span> are painted here; GitHub leaves them out.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
A note goes at the foot of the page.[^one]

[^one]: The foot of the page, with a way back.
```

</div>
<div class="result" data-label="Result">

A note goes at the foot of the page.[^one]

</div>
</div>

[^one]: The foot of the page, with a way back.

## Lists

<div class="example">
<div class="code" data-label="Code">

```md
- First
- Second
  - With another inside
    - And one more
```

</div>
<div class="result" data-label="Result">

- First
- Second
  - With another inside
    - And one more

</div>
</div>

Numbered:

<div class="example">
<div class="code" data-label="Code">

```md
1. First
2. Second
   1. With another inside
```

</div>
<div class="result" data-label="Result">

1. First
2. Second
   1. With another inside

</div>
</div>

To do:

<div class="example">
<div class="code" data-label="Code">

```md
- [x] Write the text
- [x] ~~Choose the pictures~~
- [ ] Publish it
```

</div>
<div class="result" data-label="Result">

- [x] Write the text
- [x] ~~Choose the pictures~~
- [ ] Publish it

</div>
</div>

## Links

<div class="example">
<div class="code" data-label="Code">

```md
To [another Markdown page](pages/another.md), to [a part of this one](#notices), to [a page in HTML](../web/index.html) and to [another site](https://commonmark.org).
```

</div>
<div class="result" data-label="Result">

To [another Markdown page](pages/another.md), to [a part of this one](#notices), to [a page in HTML](../web/index.html) and to [another site](https://commonmark.org).

</div>
</div>

## Pictures

A picture of the repository, found from the place of this file:

<div class="example">
<div class="code" data-label="Code">

```md
![Mountains in the evening](pictures/evening.svg)
```

</div>
<div class="result" data-label="Result">

![Mountains in the evening](pictures/evening.svg)

</div>
</div>

With its size, side by side:

<div class="example">
<div class="code" data-label="Code">

```md
<img src="pictures/morning.svg" width="150" alt="">
<img src="pictures/noon.svg" width="150" alt="">
```

</div>
<div class="result" data-label="Result">

<img src="pictures/morning.svg" width="150" alt="">
<img src="pictures/noon.svg" width="150" alt="">

</div>
</div>

## Videos

A link to YouTube alone in its line becomes the video. The player is loaded only when you press it.

<div class="example">
<div class="code" data-label="Code">

```md
[Big Buck Bunny](https://www.youtube.com/watch?v=aqz-KE-bpKQ)
```

</div>
<div class="result" data-label="Result">

[Big Buck Bunny](https://www.youtube.com/watch?v=aqz-KE-bpKQ)

</div>
</div>

## Notices

<div class="example">
<div class="code" data-label="Code">

```md
> [!NOTE]
> Something worth knowing.
```

</div>
<div class="result" data-label="Result">

> [!NOTE]
> Something worth knowing.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
> [!TIP]
> A shorter way to do it.
```

</div>
<div class="result" data-label="Result">

> [!TIP]
> A shorter way to do it.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
> [!IMPORTANT]
> Without this it does not work.
```

</div>
<div class="result" data-label="Result">

> [!IMPORTANT]
> Without this it does not work.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
> [!WARNING]
> Careful: this can go wrong.
```

</div>
<div class="result" data-label="Result">

> [!WARNING]
> Careful: this can go wrong.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
> [!CAUTION]
> Error: this breaks things.
```

</div>
<div class="result" data-label="Result">

> [!CAUTION]
> Error: this breaks things.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
> And a quote, which is somebody else speaking.
```

</div>
<div class="result" data-label="Result">

> And a quote, which is somebody else speaking.

</div>
</div>

## Panels that hide things

<div class="example">
<div class="code" data-label="Code">

```md
<details>
<summary>Show the answer</summary>

Inside there is room for **anything**:

- 6 × 7 = **42**
- `code`

</details>
```

</div>
<div class="result" data-label="Result">

<details>
<summary>Show the answer</summary>

Inside there is room for **anything**:

- 6 × 7 = **42**
- `code`

</details>

</div>
</div>

A second panel, open from the beginning:

<div class="example">
<div class="code" data-label="Code">

```md
<details open>
<summary>A second panel, open from the beginning</summary>

| a | b |
|---|---|
| 1 | 2 |

</details>
```

</div>
<div class="result" data-label="Result">

<details open>
<summary>A second panel, open from the beginning</summary>

| a | b |
|---|---|
| 1 | 2 |

</details>

</div>
</div>

## Tables

<div class="example">
<div class="code" data-label="Code">

```md
| Left | Center | Right |
|:---|:---:|---:|
| Pawn | ♟ | 1 |
| Knight | ♞ | 3 |
| Queen | ♛ | 9 |
```

</div>
<div class="result" data-label="Result">

| Left | Center | Right |
|:---|:---:|---:|
| Pawn | ♟ | 1 |
| Knight | ♞ | 3 |
| Queen | ♛ | 9 |

</div>
</div>

## Code

With colors, and a button that copies it:

<div class="example">
<div class="code" data-label="Code">

````md
```js
// 3 + 4 = 7
const add = (a, b) => a + b
console.log(add(3, 4))
```
````

</div>
<div class="result" data-label="Result">

```js
// 3 + 4 = 7
const add = (a, b) => a + b
console.log(add(3, 4))
```

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

````md
```diff
- const old = 1
+ const fresh = 2
```
````

</div>
<div class="result" data-label="Result">

```diff
- const old = 1
+ const fresh = 2
```

</div>
</div>

## Diagrams

With [Mermaid](https://mermaid.js.org), written as text:

<div class="example">
<div class="code" data-label="Code">

````md
```mermaid
flowchart LR
  A[Repository] --> B{"Private?"}
  B -- "yes" --> C[Ask for the key] --> D(("Open"))
  B -- "no" --> D
```
````

</div>
<div class="result" data-label="Result">

```mermaid
flowchart LR
  A[Repository] --> B{"Private?"}
  B -- "yes" --> C[Ask for the key] --> D(("Open"))
  B -- "no" --> D
```

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

````md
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
````

</div>
<div class="result" data-label="Result">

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

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

````md
```mermaid
pie title Your week
  "Write" : 3
  "Read" : 5
  "Play" : 4
```
````

</div>
<div class="result" data-label="Result">

```mermaid
pie title Your week
  "Write" : 3
  "Read" : 5
  "Play" : 4
```

</div>
</div>

## Questions

A block of code of the kind `quiz` can be answered here:

<div class="example">
<div class="code" data-label="Code">

````md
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
````

</div>
<div class="result" data-label="Result">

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

</div>
</div>

## Comments

Between this line and the next there is a comment that nobody sees.

<div class="example">
<div class="code" data-label="Code">

```md
Between this line and the next there is a comment that nobody sees.

<!-- this comment is not shown -->

It is only in the source.
```

</div>
<div class="result" data-label="Result">

Between this line and the next there is a comment that nobody sees.

<!-- this comment is not shown -->

It is only in the source.

</div>
</div>

A rule separates parts:

<div class="example">
<div class="code" data-label="Code">

```md
---
```

</div>
<div class="result" data-label="Result">

---

</div>
</div>

That is all. [Back to the top](#the-markdown-manual)

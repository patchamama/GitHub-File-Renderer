# Das Markdown-Handbuch

[English](README.md) · [Español](README.es.md) · **Deutsch**

Alles, was eine Markdown-Seite hier kann, jeweils mit Ergebnis. Der Quelltext ist [diese Datei selbst](https://github.com/patchamama/GitHub-File-Renderer/blob/main/examples/markdown/README.de.md). Jedes Beispiel zeigt, was man schreibt, und daneben oder darunter, was dabei herauskommt.

![Berge am Morgen](pictures/morning.svg)

## Inhalt

1. [Überschriften](#überschriften)
2. [Text](#text)
3. [Listen](#listen)
4. [Links](#links)
5. [Bilder](#bilder)
6. [Videos](#videos)
7. [Hinweise](#hinweise)
8. [Klappen, die etwas verbergen](#klappen-die-etwas-verbergen)
9. [Tabellen](#tabellen)
10. [Code](#code)
11. [Diagramme](#diagramme)
12. [Fragen](#fragen)
13. [Kommentare](#kommentare)

## Überschriften

Die Seite hat nur eine Ebene 1, ihren Titel.

<div class="example">
<div class="code" data-label="Code">

```md
### Ebene 3
#### Ebene 4
##### Ebene 5
```

</div>
<div class="result" data-label="Ergebnis">

### Ebene 3
#### Ebene 4
##### Ebene 5

</div>
</div>

## Text

<div class="example">
<div class="code" data-label="Code">

```md
**Fett**,
*kursiv*,
***beides***,
~~durchgestrichen~~,
`Code`,
<mark>markiert</mark>,
<ins>unterstrichen</ins>,
H<sub>2</sub>O,
x<sup>2</sup> und Tasten wie <kbd>Strg</kbd> + <kbd>N</kbd>.
```

</div>
<div class="result" data-label="Ergebnis">

**Fett**,
*kursiv*,
***beides***,
~~durchgestrichen~~,
`Code`,
<mark>markiert</mark>,
<ins>unterstrichen</ins>,
H<sub>2</sub>O,
x<sup>2</sup> und Tasten wie <kbd>Strg</kbd> + <kbd>N</kbd>.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
<span style="color:#b8500a;font-weight:700">Stile im Text</span> werden hier gezeigt; GitHub lässt sie weg.
```

</div>
<div class="result" data-label="Ergebnis">

<span style="color:#b8500a;font-weight:700">Stile im Text</span> werden hier gezeigt; GitHub lässt sie weg.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
Eine Anmerkung steht am Fuß der Seite.[^one]

[^one]: Der Fuß der Seite, mit einem Weg zurück.
```

</div>
<div class="result" data-label="Ergebnis">

Eine Anmerkung steht am Fuß der Seite.[^one]

</div>
</div>

[^one]: Der Fuß der Seite, mit einem Weg zurück.

## Listen

<div class="example">
<div class="code" data-label="Code">

```md
- Erstens
- Zweitens
  - Mit einer weiteren darin
    - Und noch eine
```

</div>
<div class="result" data-label="Ergebnis">

- Erstens
- Zweitens
  - Mit einer weiteren darin
    - Und noch eine

</div>
</div>

Nummeriert:

<div class="example">
<div class="code" data-label="Code">

```md
1. Erstens
2. Zweitens
   1. Mit einer weiteren darin
```

</div>
<div class="result" data-label="Ergebnis">

1. Erstens
2. Zweitens
   1. Mit einer weiteren darin

</div>
</div>

Aufgaben:

<div class="example">
<div class="code" data-label="Code">

```md
- [x] Den Text schreiben
- [x] ~~Die Bilder wählen~~
- [ ] Veröffentlichen
```

</div>
<div class="result" data-label="Ergebnis">

- [x] Den Text schreiben
- [x] ~~Die Bilder wählen~~
- [ ] Veröffentlichen

</div>
</div>

## Links

<div class="example">
<div class="code" data-label="Code">

```md
Zu [einer anderen Markdown-Seite](pages/another.de.md), zu [einem Teil dieser Seite](#hinweise), zu [einer HTML-Seite](../web/index.html) und zu [einer anderen Website](https://commonmark.org).
```

</div>
<div class="result" data-label="Ergebnis">

Zu [einer anderen Markdown-Seite](pages/another.de.md), zu [einem Teil dieser Seite](#hinweise), zu [einer HTML-Seite](../web/index.html) und zu [einer anderen Website](https://commonmark.org).

</div>
</div>

## Bilder

Ein Bild des Repositorys, gesucht vom Ort dieser Datei aus:

<div class="example">
<div class="code" data-label="Code">

```md
![Berge am Abend](pictures/evening.svg)
```

</div>
<div class="result" data-label="Ergebnis">

![Berge am Abend](pictures/evening.svg)

</div>
</div>

Mit Größe, nebeneinander:

<div class="example">
<div class="code" data-label="Code">

```md
<img src="pictures/morning.svg" width="150" alt="">
<img src="pictures/noon.svg" width="150" alt="">
```

</div>
<div class="result" data-label="Ergebnis">

<img src="pictures/morning.svg" width="150" alt="">
<img src="pictures/noon.svg" width="150" alt="">

</div>
</div>

## Videos

Ein YouTube-Link allein in seiner Zeile wird zum Video. Der Player wird erst beim Anklicken geladen.

<div class="example">
<div class="code" data-label="Code">

```md
[Big Buck Bunny](https://www.youtube.com/watch?v=aqz-KE-bpKQ)
```

</div>
<div class="result" data-label="Ergebnis">

[Big Buck Bunny](https://www.youtube.com/watch?v=aqz-KE-bpKQ)

</div>
</div>

## Hinweise

<div class="example">
<div class="code" data-label="Code">

```md
> [!NOTE]
> Etwas Wissenswertes.
```

</div>
<div class="result" data-label="Ergebnis">

> [!NOTE]
> Etwas Wissenswertes.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
> [!TIP]
> Ein kürzerer Weg.
```

</div>
<div class="result" data-label="Ergebnis">

> [!TIP]
> Ein kürzerer Weg.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
> [!IMPORTANT]
> Ohne das geht es nicht.
```

</div>
<div class="result" data-label="Ergebnis">

> [!IMPORTANT]
> Ohne das geht es nicht.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
> [!WARNING]
> Vorsicht: Das kann schiefgehen.
```

</div>
<div class="result" data-label="Ergebnis">

> [!WARNING]
> Vorsicht: Das kann schiefgehen.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
> [!CAUTION]
> Fehler: Das macht etwas kaputt.
```

</div>
<div class="result" data-label="Ergebnis">

> [!CAUTION]
> Fehler: Das macht etwas kaputt.

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

```md
> Und ein Zitat: Hier spricht jemand anderes.
```

</div>
<div class="result" data-label="Ergebnis">

> Und ein Zitat: Hier spricht jemand anderes.

</div>
</div>

## Klappen, die etwas verbergen

<div class="example">
<div class="code" data-label="Code">

```md
<details>
<summary>Antwort zeigen</summary>

Darin ist Platz für **alles**:

- 6 × 7 = **42**
- `code`

</details>
```

</div>
<div class="result" data-label="Ergebnis">

<details>
<summary>Antwort zeigen</summary>

Darin ist Platz für **alles**:

- 6 × 7 = **42**
- `code`

</details>

</div>
</div>

Eine zweite Klappe, von Anfang an offen:

<div class="example">
<div class="code" data-label="Code">

```md
<details open>
<summary>Eine zweite Klappe, von Anfang an offen</summary>

| a | b |
|---|---|
| 1 | 2 |

</details>
```

</div>
<div class="result" data-label="Ergebnis">

<details open>
<summary>Eine zweite Klappe, von Anfang an offen</summary>

| a | b |
|---|---|
| 1 | 2 |

</details>

</div>
</div>

## Tabellen

<div class="example">
<div class="code" data-label="Code">

```md
| Links | Mitte | Rechts |
|:---|:---:|---:|
| Bauer | ♟ | 1 |
| Springer | ♞ | 3 |
| Dame | ♛ | 9 |
```

</div>
<div class="result" data-label="Ergebnis">

| Links | Mitte | Rechts |
|:---|:---:|---:|
| Bauer | ♟ | 1 |
| Springer | ♞ | 3 |
| Dame | ♛ | 9 |

</div>
</div>

## Code

Mit Farben und einem Knopf zum Kopieren:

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
<div class="result" data-label="Ergebnis">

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
<div class="result" data-label="Ergebnis">

```diff
- const old = 1
+ const fresh = 2
```

</div>
</div>

## Diagramme

Mit [Mermaid](https://mermaid.js.org), als Text geschrieben:

<div class="example">
<div class="code" data-label="Code">

````md
```mermaid
flowchart LR
  A[Repository] --> B{"Privat?"}
  B -- "ja" --> C[Nach Schlüssel fragen] --> D(("Öffnen"))
  B -- "nein" --> D
```
````

</div>
<div class="result" data-label="Ergebnis">

```mermaid
flowchart LR
  A[Repository] --> B{"Privat?"}
  B -- "ja" --> C[Nach Schlüssel fragen] --> D(("Öffnen"))
  B -- "nein" --> D
```

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

````md
```mermaid
sequenceDiagram
  participant P as Du
  participant A as App
  participant G as GitHub
  P->>A: Öffnen
  A->>G: Gib mir die Seite
  G-->>A: Hier ist sie
  Note over A: Für später behalten
```
````

</div>
<div class="result" data-label="Ergebnis">

```mermaid
sequenceDiagram
  participant P as Du
  participant A as App
  participant G as GitHub
  P->>A: Öffnen
  A->>G: Gib mir die Seite
  G-->>A: Hier ist sie
  Note over A: Für später behalten
```

</div>
</div>

<div class="example">
<div class="code" data-label="Code">

````md
```mermaid
pie title Deine Woche
  "Schreiben" : 3
  "Lesen" : 5
  "Spielen" : 4
```
````

</div>
<div class="result" data-label="Ergebnis">

```mermaid
pie title Deine Woche
  "Schreiben" : 3
  "Lesen" : 5
  "Spielen" : 4
```

</div>
</div>

## Fragen

Ein Codeblock der Art `quiz` lässt sich hier beantworten:

<div class="example">
<div class="code" data-label="Code">

````md
```quiz
? Was macht Text fett?
- [ ] _eine Linie_
- [x] **zwei Sternchen**
- [ ] # eine Raute
> Zwei Sternchen oder zwei Unterstriche auf jeder Seite.

? Welche Figur springt über andere?
- [ ] Der Läufer
- [ ] Der Turm
- [x] Der Springer
> Der Springer, im Schach.
```
````

</div>
<div class="result" data-label="Ergebnis">

```quiz
? Was macht Text fett?
- [ ] _eine Linie_
- [x] **zwei Sternchen**
- [ ] # eine Raute
> Zwei Sternchen oder zwei Unterstriche auf jeder Seite.

? Welche Figur springt über andere?
- [ ] Der Läufer
- [ ] Der Turm
- [x] Der Springer
> Der Springer, im Schach.
```

</div>
</div>

## Kommentare

Zwischen dieser Zeile und der nächsten steht ein Kommentar, den niemand sieht.

<div class="example">
<div class="code" data-label="Code">

```md
Zwischen dieser Zeile und der nächsten steht ein Kommentar, den niemand sieht.

<!-- dieser Kommentar wird nicht gezeigt -->

Er steht nur im Quelltext.
```

</div>
<div class="result" data-label="Ergebnis">

Zwischen dieser Zeile und der nächsten steht ein Kommentar, den niemand sieht.

<!-- dieser Kommentar wird nicht gezeigt -->

Er steht nur im Quelltext.

</div>
</div>

Eine Linie trennt Teile:

<div class="example">
<div class="code" data-label="Code">

```md
---
```

</div>
<div class="result" data-label="Ergebnis">

---

</div>
</div>

Das war alles. [Nach oben](#das-markdown-handbuch)

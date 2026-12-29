# Das Markdown-Handbuch

[English](README.md) · [Español](README.es.md) · **Deutsch**

Alles, was eine Markdown-Seite hier kann, jeweils mit Ergebnis. Der Quelltext ist [diese Datei selbst](https://github.com/patchamama/GitHub-File-Renderer/blob/main/examples/markdown/README.de.md).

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

```md
## Ebene 2 beginnt einen Abschnitt
### Ebene 3
#### Ebene 4
##### Ebene 5
```

### Ebene 3

#### Ebene 4

##### Ebene 5

## Text

**Fett**, *kursiv*, ***beides***, ~~durchgestrichen~~, `Code`, <mark>markiert</mark>, <ins>unterstrichen</ins>, H<sub>2</sub>O, x<sup>2</sup> und Tasten wie <kbd>Strg</kbd> + <kbd>N</kbd>.

<span style="color:#b8500a;font-weight:700">Stile im Text</span> werden hier gezeigt; GitHub lässt sie weg.

Eine Anmerkung steht am Fuß der Seite.[^one]

[^one]: Der Fuß der Seite, mit einem Weg zurück.

## Listen

- Erstens
- Zweitens
  - Mit einer weiteren darin
    - Und noch eine

Nummeriert:

1. Erstens
2. Zweitens
   1. Mit einer weiteren darin

Aufgaben:

- [x] Den Text schreiben
- [x] ~~Die Bilder wählen~~
- [ ] Veröffentlichen

## Links

Zu [einer anderen Markdown-Seite](pages/another.de.md), zu [einem Teil dieser Seite](#hinweise), zu [einer HTML-Seite](../web/index.html) und zu [einer anderen Website](https://commonmark.org).

## Bilder

Ein Bild des Repositorys, gesucht vom Ort dieser Datei aus:

![Berge am Abend](pictures/evening.svg)

Mit Größe, nebeneinander:

<img src="pictures/morning.svg" width="210" alt=""> <img src="pictures/noon.svg" width="210" alt="">

## Videos

Ein YouTube-Link allein in seiner Zeile wird zum Video. Der Player wird erst beim Anklicken geladen.

[Big Buck Bunny](https://www.youtube.com/watch?v=aqz-KE-bpKQ)

## Hinweise

> [!NOTE]
> Etwas Wissenswertes.

> [!TIP]
> Ein kürzerer Weg.

> [!IMPORTANT]
> Ohne das geht es nicht.

> [!WARNING]
> Vorsicht: Das kann schiefgehen.

> [!CAUTION]
> Fehler: Das macht etwas kaputt.

> Und ein Zitat: Hier spricht jemand anderes.

## Klappen, die etwas verbergen

<details>
<summary>Antwort zeigen</summary>

Darin ist Platz für **alles**:

- 6 × 7 = **42**
- `code`

</details>

<details open>
<summary>Eine zweite Klappe, von Anfang an offen</summary>

| a | b |
|---|---|
| 1 | 2 |

</details>

## Tabellen

| Links | Mitte | Rechts |
|:---|:---:|---:|
| Bauer | ♟ | 1 |
| Springer | ♞ | 3 |
| Dame | ♛ | 9 |

## Code

Mit Farben und einem Knopf zum Kopieren:

```js
// 3 + 4 = 7
const add = (a, b) => a + b
console.log(add(3, 4))
```

```diff
- const old = 1
+ const fresh = 2
```

## Diagramme

Mit [Mermaid](https://mermaid.js.org), als Text geschrieben:

```mermaid
flowchart LR
  A[Repository] --> B{"Privat?"}
  B -- "ja" --> C[Nach Schlüssel fragen] --> D((" Öffnen "))
  B -- "nein" --> D
```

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

```mermaid
pie title Deine Woche
  "Schreiben" : 3
  "Lesen" : 5
  "Spielen" : 4
```

## Fragen

Ein Codeblock der Art `quiz` lässt sich hier beantworten:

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

## Kommentare

Zwischen dieser Zeile und der nächsten steht ein Kommentar, den niemand sieht.

<!-- dieser Kommentar wird nicht gezeigt -->

Er steht nur im Quelltext.

---

Eine Linie trennt Teile. Das war alles. [Nach oben](#das-markdown-handbuch)

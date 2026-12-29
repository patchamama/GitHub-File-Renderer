# El manual de Markdown

[English](README.md) · **Español** · [Deutsch](README.de.md)

Todo lo que aquí puede hacer una página escrita en Markdown, cada cosa con su resultado. El texto original es [este mismo archivo](https://github.com/patchamama/GitHub-File-Renderer/blob/main/examples/markdown/README.es.md). Cada ejemplo muestra lo que se escribe y, al lado o debajo, lo que sale.

![Montañas por la mañana](pictures/morning.svg)

## Índice

1. [Títulos](#títulos)
2. [Texto](#texto)
3. [Listas](#listas)
4. [Enlaces](#enlaces)
5. [Imágenes](#imágenes)
6. [Vídeos](#vídeos)
7. [Avisos](#avisos)
8. [Paneles que ocultan datos](#paneles-que-ocultan-datos)
9. [Tablas](#tablas)
10. [Código](#código)
11. [Diagramas](#diagramas)
12. [Preguntas](#preguntas)
13. [Comentarios](#comentarios)

## Títulos

La página tiene un solo nivel 1, su título.

<div class="example">
<div class="code" data-label="Código">

```md
### Nivel 3
#### Nivel 4
##### Nivel 5
```

</div>
<div class="result" data-label="Resultado">

### Nivel 3
#### Nivel 4
##### Nivel 5

</div>
</div>

## Texto

<div class="example">
<div class="code" data-label="Código">

```md
**Negrita**,
*cursiva*,
***las dos***,
~~tachado~~,
`código`,
<mark>marcado</mark>,
<ins>subrayado</ins>,
H<sub>2</sub>O,
x<sup>2</sup> y teclas como <kbd>Ctrl</kbd> + <kbd>N</kbd>.
```

</div>
<div class="result" data-label="Resultado">

**Negrita**,
*cursiva*,
***las dos***,
~~tachado~~,
`código`,
<mark>marcado</mark>,
<ins>subrayado</ins>,
H<sub>2</sub>O,
x<sup>2</sup> y teclas como <kbd>Ctrl</kbd> + <kbd>N</kbd>.

</div>
</div>

<div class="example">
<div class="code" data-label="Código">

```md
<span style="color:#b8500a;font-weight:700">Los estilos dentro del texto</span> se pintan aquí; GitHub los quita.
```

</div>
<div class="result" data-label="Resultado">

<span style="color:#b8500a;font-weight:700">Los estilos dentro del texto</span> se pintan aquí; GitHub los quita.

</div>
</div>

<div class="example">
<div class="code" data-label="Código">

```md
Una nota va al pie de la página.[^one]

[^one]: El pie de la página, con un enlace para volver.
```

</div>
<div class="result" data-label="Resultado">

Una nota va al pie de la página.[^one]

</div>
</div>

[^one]: El pie de la página, con un enlace para volver.

## Listas

<div class="example">
<div class="code" data-label="Código">

```md
- Primero
- Segundo
  - Con otra dentro
    - Y una más
```

</div>
<div class="result" data-label="Resultado">

- Primero
- Segundo
  - Con otra dentro
    - Y una más

</div>
</div>

Numerada:

<div class="example">
<div class="code" data-label="Código">

```md
1. Primero
2. Segundo
   1. Con otra dentro
```

</div>
<div class="result" data-label="Resultado">

1. Primero
2. Segundo
   1. Con otra dentro

</div>
</div>

Tareas:

<div class="example">
<div class="code" data-label="Código">

```md
- [x] Escribir el texto
- [x] ~~Elegir las imágenes~~
- [ ] Publicarlo
```

</div>
<div class="result" data-label="Resultado">

- [x] Escribir el texto
- [x] ~~Elegir las imágenes~~
- [ ] Publicarlo

</div>
</div>

## Enlaces

<div class="example">
<div class="code" data-label="Código">

```md
A [otra página en Markdown](pages/another.es.md), a [una parte de ésta](#avisos), a [una página en HTML](../web/index.html) y a [otro sitio](https://commonmark.org).
```

</div>
<div class="result" data-label="Resultado">

A [otra página en Markdown](pages/another.es.md), a [una parte de ésta](#avisos), a [una página en HTML](../web/index.html) y a [otro sitio](https://commonmark.org).

</div>
</div>

## Imágenes

Una imagen del repositorio, que se busca desde el lugar de este archivo:

<div class="example">
<div class="code" data-label="Código">

```md
![Montañas al atardecer](pictures/evening.svg)
```

</div>
<div class="result" data-label="Resultado">

![Montañas al atardecer](pictures/evening.svg)

</div>
</div>

Con su tamaño, una al lado de otra:

<div class="example">
<div class="code" data-label="Código">

```md
<img src="pictures/morning.svg" width="150" alt="">
<img src="pictures/noon.svg" width="150" alt="">
```

</div>
<div class="result" data-label="Resultado">

<img src="pictures/morning.svg" width="150" alt="">
<img src="pictures/noon.svg" width="150" alt="">

</div>
</div>

## Vídeos

Un enlace a YouTube solo en su línea se convierte en el vídeo. El reproductor se carga únicamente al pulsarlo.

<div class="example">
<div class="code" data-label="Código">

```md
[Big Buck Bunny](https://www.youtube.com/watch?v=aqz-KE-bpKQ)
```

</div>
<div class="result" data-label="Resultado">

[Big Buck Bunny](https://www.youtube.com/watch?v=aqz-KE-bpKQ)

</div>
</div>

## Avisos

<div class="example">
<div class="code" data-label="Código">

```md
> [!NOTE]
> Algo que conviene saber.
```

</div>
<div class="result" data-label="Resultado">

> [!NOTE]
> Algo que conviene saber.

</div>
</div>

<div class="example">
<div class="code" data-label="Código">

```md
> [!TIP]
> Una forma más corta de hacerlo.
```

</div>
<div class="result" data-label="Resultado">

> [!TIP]
> Una forma más corta de hacerlo.

</div>
</div>

<div class="example">
<div class="code" data-label="Código">

```md
> [!IMPORTANT]
> Sin esto no funciona.
```

</div>
<div class="result" data-label="Resultado">

> [!IMPORTANT]
> Sin esto no funciona.

</div>
</div>

<div class="example">
<div class="code" data-label="Código">

```md
> [!WARNING]
> Cuidado: esto puede salir mal.
```

</div>
<div class="result" data-label="Resultado">

> [!WARNING]
> Cuidado: esto puede salir mal.

</div>
</div>

<div class="example">
<div class="code" data-label="Código">

```md
> [!CAUTION]
> Error: esto rompe cosas.
```

</div>
<div class="result" data-label="Resultado">

> [!CAUTION]
> Error: esto rompe cosas.

</div>
</div>

<div class="example">
<div class="code" data-label="Código">

```md
> Y una cita, que es otra persona hablando.
```

</div>
<div class="result" data-label="Resultado">

> Y una cita, que es otra persona hablando.

</div>
</div>

## Paneles que ocultan datos

<div class="example">
<div class="code" data-label="Código">

```md
<details>
<summary>Mostrar la respuesta</summary>

Dentro cabe **cualquier cosa**:

- 6 × 7 = **42**
- `code`

</details>
```

</div>
<div class="result" data-label="Resultado">

<details>
<summary>Mostrar la respuesta</summary>

Dentro cabe **cualquier cosa**:

- 6 × 7 = **42**
- `code`

</details>

</div>
</div>

Un segundo panel, abierto desde el principio:

<div class="example">
<div class="code" data-label="Código">

```md
<details open>
<summary>Un segundo panel, abierto desde el principio</summary>

| a | b |
|---|---|
| 1 | 2 |

</details>
```

</div>
<div class="result" data-label="Resultado">

<details open>
<summary>Un segundo panel, abierto desde el principio</summary>

| a | b |
|---|---|
| 1 | 2 |

</details>

</div>
</div>

## Tablas

<div class="example">
<div class="code" data-label="Código">

```md
| Izquierda | Centro | Derecha |
|:---|:---:|---:|
| Peón | ♟ | 1 |
| Caballo | ♞ | 3 |
| Dama | ♛ | 9 |
```

</div>
<div class="result" data-label="Resultado">

| Izquierda | Centro | Derecha |
|:---|:---:|---:|
| Peón | ♟ | 1 |
| Caballo | ♞ | 3 |
| Dama | ♛ | 9 |

</div>
</div>

## Código

Con colores y un botón que lo copia:

<div class="example">
<div class="code" data-label="Código">

````md
```js
// 3 + 4 = 7
const add = (a, b) => a + b
console.log(add(3, 4))
```
````

</div>
<div class="result" data-label="Resultado">

```js
// 3 + 4 = 7
const add = (a, b) => a + b
console.log(add(3, 4))
```

</div>
</div>

<div class="example">
<div class="code" data-label="Código">

````md
```diff
- const old = 1
+ const fresh = 2
```
````

</div>
<div class="result" data-label="Resultado">

```diff
- const old = 1
+ const fresh = 2
```

</div>
</div>

## Diagramas

Con [Mermaid](https://mermaid.js.org), escritos como texto:

<div class="example">
<div class="code" data-label="Código">

````md
```mermaid
flowchart LR
  A[Repositorio] --> B{"¿Privado?"}
  B -- "sí" --> C[Pedir la clave] --> D(("Abrir"))
  B -- "no" --> D
```
````

</div>
<div class="result" data-label="Resultado">

```mermaid
flowchart LR
  A[Repositorio] --> B{"¿Privado?"}
  B -- "sí" --> C[Pedir la clave] --> D(("Abrir"))
  B -- "no" --> D
```

</div>
</div>

<div class="example">
<div class="code" data-label="Código">

````md
```mermaid
sequenceDiagram
  participant P as Tú
  participant A as App
  participant G as GitHub
  P->>A: Ábrela
  A->>G: Dame la página
  G-->>A: Aquí está
  Note over A: Guardada para después
```
````

</div>
<div class="result" data-label="Resultado">

```mermaid
sequenceDiagram
  participant P as Tú
  participant A as App
  participant G as GitHub
  P->>A: Ábrela
  A->>G: Dame la página
  G-->>A: Aquí está
  Note over A: Guardada para después
```

</div>
</div>

<div class="example">
<div class="code" data-label="Código">

````md
```mermaid
pie title Tu semana
  "Escribir" : 3
  "Leer" : 5
  "Jugar" : 4
```
````

</div>
<div class="result" data-label="Resultado">

```mermaid
pie title Tu semana
  "Escribir" : 3
  "Leer" : 5
  "Jugar" : 4
```

</div>
</div>

## Preguntas

Un bloque de código del tipo `quiz` se puede responder aquí:

<div class="example">
<div class="code" data-label="Código">

````md
```quiz
? ¿Qué pone el texto en negrita?
- [ ] _una línea_
- [x] **dos asteriscos**
- [ ] # una almohadilla
> Dos asteriscos, o dos guiones bajos, a cada lado.

? ¿Qué pieza salta sobre las demás?
- [ ] El alfil
- [ ] La torre
- [x] El caballo
> El caballo, en ajedrez.
```
````

</div>
<div class="result" data-label="Resultado">

```quiz
? ¿Qué pone el texto en negrita?
- [ ] _una línea_
- [x] **dos asteriscos**
- [ ] # una almohadilla
> Dos asteriscos, o dos guiones bajos, a cada lado.

? ¿Qué pieza salta sobre las demás?
- [ ] El alfil
- [ ] La torre
- [x] El caballo
> El caballo, en ajedrez.
```

</div>
</div>

## Comentarios

Entre esta línea y la siguiente hay un comentario que nadie ve.

<div class="example">
<div class="code" data-label="Código">

```md
Entre esta línea y la siguiente hay un comentario que nadie ve.

<!-- este comentario no se muestra -->

Solo está en el texto original.
```

</div>
<div class="result" data-label="Resultado">

Entre esta línea y la siguiente hay un comentario que nadie ve.

<!-- este comentario no se muestra -->

Solo está en el texto original.

</div>
</div>

Una raya separa partes:

<div class="example">
<div class="code" data-label="Código">

```md
---
```

</div>
<div class="result" data-label="Resultado">

---

</div>
</div>

Eso es todo. [Volver arriba](#el-manual-de-markdown)

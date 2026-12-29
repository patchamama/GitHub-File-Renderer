# El manual de Markdown

[English](README.md) · **Español** · [Deutsch](README.de.md)

Todo lo que aquí puede hacer una página escrita en Markdown, cada cosa con su resultado. El texto original es [este mismo archivo](https://github.com/patchamama/GitHub-File-Renderer/blob/main/examples/markdown/README.es.md).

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

```md
## El nivel 2 empieza un apartado
### Nivel 3
#### Nivel 4
##### Nivel 5
```

### Nivel 3

#### Nivel 4

##### Nivel 5

## Texto

**Negrita**, *cursiva*, ***las dos***, ~~tachado~~, `código`, <mark>marcado</mark>, <ins>subrayado</ins>, H<sub>2</sub>O, x<sup>2</sup> y teclas como <kbd>Ctrl</kbd> + <kbd>N</kbd>.

<span style="color:#b8500a;font-weight:700">Los estilos dentro del texto</span> se pintan aquí; GitHub los quita.

Una nota va al pie de la página.[^one]

[^one]: El pie de la página, con un enlace para volver.

## Listas

- Primero
- Segundo
  - Con otra dentro
    - Y una más

Numerada:

1. Primero
2. Segundo
   1. Con otra dentro

Tareas:

- [x] Escribir el texto
- [x] ~~Elegir las imágenes~~
- [ ] Publicarlo

## Enlaces

A [otra página en Markdown](pages/another.es.md), a [una parte de ésta](#avisos), a [una página en HTML](../web/index.html) y a [otro sitio](https://commonmark.org).

## Imágenes

Una imagen del repositorio, que se busca desde el lugar de este archivo:

![Montañas al atardecer](pictures/evening.svg)

Con su tamaño, una al lado de otra:

<img src="pictures/morning.svg" width="210" alt=""> <img src="pictures/noon.svg" width="210" alt="">

## Vídeos

Un enlace a YouTube solo en su línea se convierte en el vídeo. El reproductor se carga únicamente al pulsarlo.

[Big Buck Bunny](https://www.youtube.com/watch?v=aqz-KE-bpKQ)

## Avisos

> [!NOTE]
> Algo que conviene saber.

> [!TIP]
> Una forma más corta de hacerlo.

> [!IMPORTANT]
> Sin esto no funciona.

> [!WARNING]
> Cuidado: esto puede salir mal.

> [!CAUTION]
> Error: esto rompe cosas.

> Y una cita, que es otra persona hablando.

## Paneles que ocultan datos

<details>
<summary>Mostrar la respuesta</summary>

Dentro cabe **cualquier cosa**:

- 6 × 7 = **42**
- `code`

</details>

<details open>
<summary>Un segundo panel, abierto desde el principio</summary>

| a | b |
|---|---|
| 1 | 2 |

</details>

## Tablas

| Izquierda | Centro | Derecha |
|:---|:---:|---:|
| Peón | ♟ | 1 |
| Caballo | ♞ | 3 |
| Dama | ♛ | 9 |

## Código

Con colores y un botón que lo copia:

```js
// 3 + 4 = 7
const add = (a, b) => a + b
console.log(add(3, 4))
```

```diff
- const old = 1
+ const fresh = 2
```

## Diagramas

Con [Mermaid](https://mermaid.js.org), escritos como texto:

```mermaid
flowchart LR
  A[Repositorio] --> B{"¿Privado?"}
  B -- "sí" --> C[Pedir la clave] --> D((" Abrir "))
  B -- "no" --> D
```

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

```mermaid
pie title Tu semana
  "Escribir" : 3
  "Leer" : 5
  "Jugar" : 4
```

## Preguntas

Un bloque de código del tipo `quiz` se puede responder aquí:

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

## Comentarios

Entre esta línea y la siguiente hay un comentario que nadie ve.

<!-- este comentario no se muestra -->

Solo está en el texto original.

---

Una raya separa partes. Eso es todo. [Volver arriba](#el-manual-de-markdown)

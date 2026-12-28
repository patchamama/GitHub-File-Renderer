<div align="center">

# 🌐 GitHub File Renderer

**Render any GitHub file in the browser — HTML, Markdown, CSS, XML and more.**
No backend. No setup. Just paste a URL.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-patchamama.github.io-blue?style=for-the-badge&logo=github)](https://patchamama.github.io/GitHub-File-Renderer/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)
[![Built with React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org)

🔗 **[https://patchamama.github.io/GitHub-File-Renderer/](https://patchamama.github.io/GitHub-File-Renderer/)**

</div>

---

## Why

GitHub's built-in viewer only shows raw source or a bare-bones preview — it was never designed to render full web pages. This means that **many GitHub repositories hosting HTML websites have no way to be previewed without deploying them elsewhere first**. If you want to see how the site actually looks, you'd normally need to clone the repo, install dependencies, and run a local server.

**GitHub File Renderer solves that in one step**: paste the GitHub URL, and the page renders exactly as intended — with styles, scripts, images and navigation all working.

- 🖼 HTML files render with CSS and JavaScript fully loaded
- 📝 Markdown renders with images and clickable links
- 🔗 Navigation between pages in the same repository works transparently
- 🔒 Password-protected pages (SHA-256 hash pattern) prompt for a password before rendering

---

## Apps: a repository as a program of its own

The same idea without the address bar. **Apps** opens a repository, public or private, and shows it as an app: its name, its picture, no sign of GitHub. It works without a network after the first time.

| System | How |
|---|---|
| Any browser, iPhone, iPad | [patchamama.github.io/GitHub-File-Renderer/app/](https://patchamama.github.io/GitHub-File-Renderer/app/), then *Install* or *Add to Home Screen* |
| Windows, macOS, Linux, Android | [Releases](https://github.com/patchamama/GitHub-File-Renderer/releases/latest) |

1. The first time it asks for a **QR code**: with the camera, from a picture, or typed. The code holds the address and the key.
2. The app opens, and what it needs is kept on the device.
3. *Add an app* puts another one beside it. Each has a card, its own settings, and in the computer its own backend.

To give an app to somebody: its settings (⚙) → *Give it to somebody else* shows its QR.

### Try it

| Example | Address |
|---|---|
| A website with menu, pictures and scripts | `https://github.com/patchamama/GitHub-File-Renderer/tree/main/examples/web` |
| A guide in Markdown with pictures and links | `https://github.com/patchamama/GitHub-File-Renderer/blob/main/examples/markdown/README.md` |

With **Open what it has published**, `owner/name` is enough: the app finds the branch and folder of GitHub Pages, or `gh-pages`, `docs`, `dist` and `public`. Private repositories work too. A site that exists only as the result of a workflow, not as files in a branch, cannot be opened.

### The key

Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) for that one repository with *Contents: Read-only* (and *Pages: Read-only* if you like), and an expiry date.

- The QR **contains the key**. Whoever has it can read the repository until you revoke the token.
- The key stays on the device and is sent only to `api.github.com`.
- In the browser and on phones all the apps share one site, so the code of one could read what another keeps, its key included. Add only apps you trust there. In the program for computers each app has an address of its own.

### `app.json`

Optional, in the folder that is opened:

```json
{
  "title": "Three views",
  "short": "Views",
  "entry": "index.html",
  "icon": "icon.svg",
  "color": "#23456e",
  "files": true,
  "packs": "packs/index.json.gz",
  "backend": { "folder": "server", "run": "main.py", "requirements": "requirements.txt", "paths": ["/api/"] }
}
```

| Field | Meaning |
|---|---|
| `entry` | The page to open. Without it: `index.html`, then `README.md` |
| `files` | The page may keep files on the computer with `PUT` and `GET /__app/files/<name>` (only in the program for computers) |
| `packs` | For large apps: thousands of files in a few compressed ones, in groups the person can choose to keep. Put the pages in them too: only what is in a pack is kept without being visited |
| `backend` | A Python program in a folder of the repository, and the addresses it answers. Only on computers with Python 3, and only after the person allows it |

The backend gets its own Python environment. It listens on `HOST` and `PORT`, keeps its data in `APP_DATA`, and requests from the page arrive with the header `X-App-Key`, equal to `APP_KEY`.

A page may link to `__app/settings` (relative to its root) to offer the settings.

### Portable

The programs for computers need no installation: unpack and open (on macOS, first move the app and its folder out of Downloads together with the Finder). All they save stays in the folder `Apps-data` beside them, so the whole folder can travel on a USB stick, with its apps ready for use without a network. **It holds the keys too**: take care of the stick. Without that folder they save in the account of the computer. They show their window with Edge, Chrome or another browser of the system.

### Programs for a single repository

`app-maker` makes programs with your name and picture that open one repository only. The files can go inside, or be read from GitHub with a key inside or typed by each person.

### Phones

- **Android:** the APK is installed by hand. To keep one signature between versions, add the secrets `ANDROID_KEYSTORE` (base64), `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_ALIAS` to the repository. Without them each release has to be installed anew.
- **iPhone:** Apple installs only signed apps. Use the web app, or sign `apps-ios-unsigned.ipa` with your own account. An app added to the Home Screen has a memory of its own: scan the code again inside it.

---

## How it works

```mermaid
flowchart TD
    A([User pastes a GitHub URL]) --> B[Parse & normalize\nto raw.githubusercontent.com]
    B --> C[Fetch file content\nvia CORS]
    C --> D{File type?}

    D -->|HTML| E{Password\nprotected?}
    D -->|Markdown| M[Render with marked\nResolve images & links]
    D -->|Other| N[Display as plain text]

    E -->|Yes| F[Show password prompt\nVerify SHA-256 hash]
    F -->|Wrong password| F
    F -->|Correct| G
    E -->|No| G[Parse HTML\nDetect dependencies]

    G --> H[Fetch all CSS & JS files\nin parallel]
    H --> I[Inline CSS → style tags\nInline JS → script tags]
    I --> J[Rewrite asset URLs\nimages · video · audio]
    J --> K[Intercept internal links\nmark as in-repo navigation]
    K --> L[Inject into\nsandboxed iframe]

    M --> L
    N --> L

    L --> O([Rendered page])
    O -->|User clicks\nan internal link| B
```

1. The URL is parsed and normalized to a `raw.githubusercontent.com` address
2. The file is fetched — CORS is permitted by GitHub's raw content server
3. **For HTML files:**
   - All `<link rel="stylesheet">` and `<script src>` references are detected
   - Each dependency is fetched and **inlined** directly into the document
     _(required because GitHub's raw server responds with `Content-Type: text/plain` and a restrictive CSP, which prevents the browser from loading external resources from within an iframe)_
   - Image, video and audio `src` attributes are rewritten to absolute raw URLs
   - Internal links to other files in the same repo are intercepted and trigger a new render cycle instead of navigating away
4. **For Markdown files:** rendered via `marked` with a custom renderer that resolves images and repo-internal links
5. The final self-contained document is injected into a sandboxed `<iframe>`

---

## Supported URL formats

```
# GitHub blob URL (copy directly from the browser address bar)
https://github.com/owner/repo/blob/branch/path/to/file.html

# Raw URL — refs/heads style
https://raw.githubusercontent.com/owner/repo/refs/heads/branch/path/to/file.html

# Raw URL — direct
https://raw.githubusercontent.com/owner/repo/branch/path/to/file.html
```

---

## Examples

| Type                      | URL                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| HTML site with CSS + JS   | `https://github.com/patchamama/Interactive-Video-Navigator/blob/main/subtitles.show.html`   |
| Password-protected HTML   | `https://github.com/patchamama/Hapkido-Taekwondo-Trainingsvideos/blob/main/docs/index.html` |
| Markdown with image links | `https://raw.githubusercontent.com/patchamama/preguntas-entrevista-react/main/README.md`    |

---

## Supported file types

| Extension          | How it renders                                                         |
| ------------------ | ---------------------------------------------------------------------- |
| `.html`, `.htm`    | Full render — inlined CSS/JS, resolved assets, in-repo link navigation |
| `.md`, `.markdown` | Rendered with `marked` — images and links resolved to raw GitHub URLs  |
| `.css`             | Displayed as plain text                                                |
| `.xml`             | Displayed as plain text                                                |
| Everything else    | Displayed as plain text                                                |

---

## Tech stack

| Tool                             | Purpose                              |
| -------------------------------- | ------------------------------------ |
| React 19 + TypeScript            | UI framework                         |
| Vite                             | Build tool                           |
| Tailwind CSS + Typography plugin | Styling                              |
| TanStack Query                   | Fetching and caching remote files    |
| `marked`                         | Markdown rendering                   |
| Web Crypto API (`crypto.subtle`) | SHA-256 password verification        |
| GitHub Actions                   | Automated deployment to GitHub Pages |

---

## Local development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
# → http://localhost:5173/
```

```bash
# Production build (outputs to docs/)
npm run build

# Preview the production build locally
npm run preview
```

```bash
# Apps
node scripts/sync-app.mjs                  # after a change in desktop/web/connect.*: the web app uses the same page
python tests/app.test.py                   # web app, with and without a network (Playwright)
(cd desktop && go test ./...)              # program for computers
bash desktop/scripts/release.sh 2.0.0      # its files, in desktop/release/
```

A tag `vX.Y.Z` makes the release for every system (`.github/workflows/release.yml`).

---

## Deployment

The app builds to the `docs/` folder. GitHub Pages serves it directly from that folder on the `main` branch.

**To deploy your own fork:**

1. Fork this repository and push your changes
2. Go to **Settings → Pages**
3. Set **Source** to `Deploy from a branch` → `main` → `/docs`
4. Your site will be live at `https://<your-username>.github.io/<repo-name>/`

Alternatively, the included `.github/workflows/deploy.yml` supports deploying via **GitHub Actions** (Settings → Pages → Source: GitHub Actions).

---

## Known limitations

| Limitation           | Details                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------- |
| Private repositories | Not in this page, which reads `raw.githubusercontent.com`; use [Apps](#apps-a-repository-as-a-program-of-its-own) |
| Binary files         | Images in HTML load fine via absolute URL; binary files opened directly render as plain text |
| Large files          | Content is fetched entirely client-side; very large HTML files may be slow                   |
| CSS `@import`        | Inlined CSS files do not yet recursively resolve their own `@import` statements              |

---

## Roadmap

- [ ] Recursive `@import` resolution inside fetched CSS files
- [ ] Syntax highlighting for plain text / code files (CSS, XML, JS, etc.)
- [ ] Dark / light mode toggle
- [ ] Copy shareable link button
- [ ] Branch or tag selector
- [ ] Handle CSS injected dynamically via JavaScript
- [ ] Navigation breadcrumb showing the current file path within the repo
- [ ] Support for GitHub Gists

---

## License

[MIT](LICENSE)

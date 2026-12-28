<div align="center">

<img src="public/app/icon-192.png" width="96" alt="">

# GitHub File Renderer

**Turn any GitHub repository, public or private, into an app.**<br>
Scan a QR code, and it opens with its own name and icon. After the first time it works offline.

[![Release](https://img.shields.io/github/v/release/patchamama/GitHub-File-Renderer?style=flat-square&color=1d5fd1)](https://github.com/patchamama/GitHub-File-Renderer/releases/latest)
[![Build](https://img.shields.io/github/actions/workflow/status/patchamama/GitHub-File-Renderer/release.yml?style=flat-square)](https://github.com/patchamama/GitHub-File-Renderer/actions)
![Windows, macOS, Linux, Android, iOS, Web](https://img.shields.io/badge/runs%20on-Windows%20·%20macOS%20·%20Linux%20·%20Android%20·%20iOS%20·%20Web-23456e?style=flat-square)

[**Open the web app**](https://patchamama.github.io/GitHub-File-Renderer/app/) · [**Download**](https://github.com/patchamama/GitHub-File-Renderer/releases/latest) · [**Quick viewer**](https://patchamama.github.io/GitHub-File-Renderer/)

<table><tr>
<td><img src=".github/pictures/add.png" width="190" alt="Adding an app with a QR code"></td>
<td><img src=".github/pictures/cards.png" width="190" alt="A card for each app"></td>
<td><img src=".github/pictures/website.png" width="190" alt="A website opened as an app"></td>
<td><img src=".github/pictures/markdown.png" width="190" alt="A Markdown guide opened as an app"></td>
</tr></table>

</div>

## What it does

- 📷 **Opens with a QR code.** It holds the address of the repository and a read-only key. The camera of any phone reads it.
- 🗂 **Many apps, one place.** Each has its card, its settings and, on computers, its own Python backend if it brings one.
- ✈️ **Works offline.** The first visit keeps what the app needs. New versions arrive when there is a network.
- 🔒 **Private repositories.** The key stays on the device and goes only to `api.github.com`.
- 🌍 **Published sites.** It finds what a repository has on GitHub Pages, also when the repository is private.
- 🎒 **Portable.** On computers there is nothing to install, and everything can travel on a USB stick.
- 📝 **Websites and Markdown,** with their pictures, links, styles and scripts.

## Get it

| | |
|---|---|
| 🌐 **Any browser** | [Open the web app](https://patchamama.github.io/GitHub-File-Renderer/app/) and choose *Install* |
| 🪟 **Windows** | [`x64`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-windows-amd64.zip) · [`ARM`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-windows-arm64.zip) |
| 🍎 **macOS** | [`Apple chip`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-macos-arm64.zip) · [`Intel`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-macos-amd64.zip) |
| 🐧 **Linux** | [`x64`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-linux-amd64.tar.gz) · [`ARM`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-linux-arm64.tar.gz) |
| 🤖 **Android 8+** | [`APK`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-android.apk) |
| 📱 **iPhone, iPad** | Open the web app in Safari, then *Share* → *Add to Home Screen*, and scan the code inside it |

The programs have no paid certificate. The first time, on Windows choose *More info* → *Run anyway*; on macOS, *System Settings* → *Privacy & Security* → *Open Anyway*. They use the Edge, Chrome or other browser of the computer for their window.

## Try it in a minute

Open the web app, choose *I have the address of a repository* and press one of the examples, or paste:

| Example | Address |
|---|---|
| Website with menu, pictures and scripts | `https://github.com/patchamama/GitHub-File-Renderer/tree/main/examples/web` |
| Markdown guide with pictures and links | `https://github.com/patchamama/GitHub-File-Renderer/blob/main/examples/markdown/README.md` |

## Give your app to somebody

1. Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) for **that one repository**, with *Contents: Read-only* and an expiry date.
2. Add the app once with its address and the token.
3. Open its settings (⚙) → *Give it to somebody else*. Send the QR code.

> [!IMPORTANT]
> The QR code **contains the key**. Whoever has it can read the repository until you revoke the token on GitHub.

> [!WARNING]
> In the browser and on phones all apps share one site, so the code of one could read what another keeps, its key included. Add only apps you trust there. On computers each app is kept apart.

## Make a repository ready

Nothing is required: `index.html` opens, or else `README.md`. An optional `app.json` in the folder gives it a name and an icon:

```json
{
  "title": "Three views",
  "short": "Views",
  "entry": "index.html",
  "icon": "icon.svg",
  "color": "#23456e"
}
```

<details>
<summary><b>More options: a backend, saved files, very large apps</b></summary>

```json
{
  "files": true,
  "packs": "packs/index.json.gz",
  "backend": { "folder": "server", "run": "main.py", "requirements": "requirements.txt", "paths": ["/api/"] }
}
```

| Field | Meaning |
|---|---|
| `backend` | A Python program in a folder of the repository, and the addresses it answers. Only on computers with Python 3, and only after the person allows it. It gets its own environment, listens on `HOST` and `PORT` and keeps data in `APP_DATA`. Requests from the page carry the header `X-App-Key`, equal to `APP_KEY` |
| `files` | The page may keep files on the computer: `PUT` and `GET` at `/__app/files/<name>` |
| `packs` | For thousands of files: a few compressed ones, in groups the person can choose to keep. Put the pages in them too, because only what is in a pack is kept without being visited |

A page may link to `__app/settings`, relative to its root, to offer the settings.

Without `packs`, a repository is kept for offline use up to 4,000 files or 600 MB.

</details>

<details>
<summary><b>Published sites</b></summary>

With *Open what it has published*, `owner/name` is enough. The app looks for the branch and folder of GitHub Pages, then `gh-pages`, `docs`, `dist` and `public`. To ask for the first one the token also needs *Pages: Read-only*. A site that exists only as the result of a workflow, not as files in a branch, cannot be opened.

</details>

<details>
<summary><b>Portable copies</b></summary>

Unpack and open. All that is saved stays in the folder `Apps-data` beside the program: apps, files **and keys**, so take care of the stick. Without that folder it is saved in the account of the computer. On macOS, move the app and its folder out of *Downloads* with the Finder first.

</details>

<details>
<summary><b>A program for one repository only</b></summary>

`app-maker`, in the [release](https://github.com/patchamama/GitHub-File-Renderer/releases/latest), makes programs with your name and picture for a single repository. The files go inside, or are read from GitHub with a key inside or typed by each person.

</details>

<details>
<summary><b>Signing the phone apps</b></summary>

- **Android:** each release is signed with a new key, so a new version has to replace the old one by hand. To avoid it, add the secrets `ANDROID_KEYSTORE` (base64), `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_ALIAS` to the repository.
- **iPhone:** Apple installs only signed apps. `apps-ios-unsigned.ipa` is for people who sign it with their own account.

</details>

## The quick viewer

[patchamama.github.io/GitHub-File-Renderer](https://patchamama.github.io/GitHub-File-Renderer/) shows one public file, rendered, without adding anything: paste its address from GitHub or `raw.githubusercontent.com`. HTML comes with its styles, scripts and links, Markdown with its pictures, and pages protected with a SHA-256 password ask for it first.

## Development

```bash
npm install && npm run dev                 # the quick viewer
npm run build                              # everything GitHub Pages serves, in docs/
node scripts/sync-app.mjs                  # after changing desktop/web/connect.*, shared with the web app
python tests/app.test.py                   # web app, online and offline (Playwright)
(cd desktop && go test ./...)              # program for computers
bash desktop/scripts/release.sh 2.1.0      # its files, in desktop/release/
```

| Folder | Content |
|---|---|
| `src/` | Quick viewer: React, TypeScript, Vite, Tailwind |
| `public/app/` | Web app: service worker, IndexedDB, no libraries but the QR and Markdown readers |
| `desktop/` | Program for computers and app maker: Go, standard library only |
| `mobile/` | Android (Java) and iOS (Swift) windows for the web app |
| `examples/` | The examples above |

A tag `vX.Y.Z` builds and publishes the release for every system.

## License

MIT

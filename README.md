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
<td><img src=".github/pictures/settings.png" width="190" alt="Settings with eight looks and six languages"></td>
<td><img src=".github/pictures/cards.png" width="190" alt="A card for each app"></td>
<td><img src=".github/pictures/website.png" width="190" alt="A website opened as an app"></td>
<td><img src=".github/pictures/markdown.png" width="190" alt="A Markdown guide opened as an app"></td>
</tr></table>

</div>

## What it does

- 🚀 **Starts with something to open.** Two examples, your own repositories, a QR code, an address, or a page of your computer.
- 🔎 **Browses your repositories.** With the account that Git or the GitHub CLI already use on the computer, or with a key. Search by name, also in all of GitHub, and pick any HTML or Markdown page, a file of code, a book, a Word document, a PDF or a picture.
- 📷 **Opens with a QR code.** It holds the address of the repository and a read-only key.
- 📦 **Turns an app into its own program.** A copy that opens only that app, ready to give away. On phones, its own icon.
- 🖱 **Pages for mouse and keyboard, on a phone.** It notices them and offers a simulated mouse and keys. Camera, GPS, sensors and Bluetooth are there for the apps that ask.
- ✈️ **Works offline.** The first visit keeps what the app needs. New versions arrive when there is a network.
- 🎨 **Shows code with its colors.** `.py`, `.js`, `.css`, `.xml`, `.json` and some fifty more, with numbered lines, and `.csv` as a table.
- 📚 **Opens e-books.** EPUB, MOBI, AZW3, FB2 and CBZ without DRM, in [Calibre Chess Viewer](https://github.com/patchamama/calibre-chess-viewer), the reader of calibre. The book goes from this page to that one inside the browser, and stays on its shelf there. It needs a network to start.
- 📄 **Shows Word (`.docx`) and PDF.** A PDF opens in the reader of the browser or, where there is none, as on Android, in one of its own.
- 📝 **Reads Markdown as GitHub does, and more.** Contents, alerts, task lists, colored code, a tab with the source, Mermaid diagrams, videos and questions that can be answered. The [manual](examples/markdown/README.md) shows it all ([español](examples/markdown/README.es.md), [Deutsch](examples/markdown/README.de.md)).
- 🗂 **Serves any page properly.** An internal server instead of `file://`, so scripts, styles and data load. Python backends too, on computers.
- 🎨 **Eight looks** (minimalist, iOS, Android, Mac OS X, Windows 95, Windows 2000, sketch, your own), light and dark, in six languages. The apps as large or small icons, or as a list.
- 🎒 **Portable and up to date.** Nothing to install, and it fits on a USB stick. It looks for new versions and asks before installing them, or does it by itself: you choose.

## Get it

| | |
|---|---|
| 🌐 **Any browser** | [Open the web app](https://patchamama.github.io/GitHub-File-Renderer/app/) and choose *Install* |
| 🧩 **Extension** | For Chrome, Edge, Brave and Firefox: opens private repositories with the session you have in GitHub. [How to add it](extension/README.md), or *Add to the browser* in the web app |
| 🪟 **Windows** | [`x64`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-windows-amd64.zip) · [`ARM`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-windows-arm64.zip) |
| 🍎 **macOS** | [`Apple chip`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-macos-arm64.zip) · [`Intel`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-macos-amd64.zip) |
| 🐧 **Linux** | [`x64`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-linux-amd64.tar.gz) · [`ARM`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-linux-arm64.tar.gz) |
| 🤖 **Android 8+** | [`APK`](https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-android.apk) |
| 📱 **iPhone, iPad** | Open the web app in Safari, then *Share* → *Add to Home Screen*, and scan the code inside it |

The programs have no paid certificate. The first time, on Windows choose *More info* → *Run anyway*; on macOS, *System Settings* → *Privacy & Security* → *Open Anyway*. Their window uses Chromium, Chrome, Brave, Firefox or another browser of the computer, in that order; the settings let you choose.

## Use it

| To open | Choose |
|---|---|
| A repository of yours | *My repositories*, then the page |
| Something you were given | *Scan a QR code*, with the camera or from a picture |
| Any repository | *Address and key*. The key is only for private ones |
| A private repository, without a key | *Address and key*, only with its address: the web app proposes the [extension](extension/README.md) and, once it is there, goes on by itself |
| A website that is already published | *Address and key*, with its `https://` address. It is shown from there, so it needs the internet unless it works offline by itself |
| A page of your computer | *A page of this computer*, or drop the file on the program |

A small tab at the right edge opens a menu that begins with *Home*. **Ctrl+N**, or ten touches at the top of the screen, do it always. *Recommendations* has public pages and retro games to begin with.

An account can have recommendations of its own, which only its owner is offered: the list `OWN` in `desktop/web/connect.js` gives the repositories, and only those that exist are shown. The program recognises the account that Git or the GitHub CLI use on the computer. A published website, such as the Calibre Chess Viewer, can be lent one folder of a private repository to read: it asks the program for each file and never gets the key.

The [example website](examples/web) has three games to try it with, in English, Spanish and German: tic-tac-toe, chess against Stockfish and draughts with three sets of rules.

## Mouse, keyboard and the parts of the device

Pages made for a computer also work on a phone or a tablet.

| | |
|---|---|
| 🖱 **Simulated mouse** | *Like a trackpad:* slide to move, tap to click, tap twice for a double click, hold and slide to drag or to select text. Two fingers turn the wheel, and a tap with two fingers is the right button. *Or the finger is the mouse,* and drags what it touches. One button keeps the mouse pressed |
| ⌨️ **Keys on the screen** | Arrows or WASD, Space, Enter, Esc, Shift, Ctrl, and a whole keyboard with *ABC*. Several can be held at once |
| 🔎 **It notices by itself** | When a page only listens to a mouse or to keys, the app asks whether to help, and remembers the answer for that page. *Settings → On a touch screen* has *Ask*, *Always* and *Never*, and the speed of the pointer. The tab at the right edge turns both on and off at any time |
| 🔌 **Real ones** | A mouse or a keyboard that is connected, by cable or Bluetooth, takes over at once, and the simulated one steps aside |
| 🖥 **Other screens** | The pages of the app fill any size, from a small phone to a television, also when a phone or tablet is connected to a screen or its window changes size. How an app looks there depends on the app |

An app can also use the parts of the device with the standard functions of the web. The person is always asked first:

| Part | Function for the page | Computer | Android app | Android browser | iPhone, iPad |
|---|---|---|---|---|---|
| Camera, microphone | `mediaDevices.getUserMedia` | ✅ | ✅ | ✅ | ✅ |
| Position (GPS) | `navigator.geolocation` | ✅ | ✅ | ✅ | ✅ |
| Accelerometer, gyroscope | `devicemotion` | if it has one | ✅ | ✅ | ✅ ¹ |
| Compass | `deviceorientation(absolute)` | if it has one | ✅ | ✅ | ✅ ¹ |
| Temperature, light, air pressure, humidity and every other sensor | `window.Phone.sensors(true)`, answered in `window.__sensors(list)` | — | ✅ ⁵ | — | — ⁴ |
| Infrared lamp | `window.Phone.infrared()`, `window.Phone.flash()` | — | ✅ ⁵ | — | — ⁴ |
| Bluetooth LE | `navigator.bluetooth` | ✅ ² | ✅ ³ | ✅ ² | — ⁴ |
| Gamepad | `navigator.getGamepads` | ✅ | ✅ | ✅ | ✅ |
| USB, serial port | `navigator.usb`, `navigator.serial` | ✅ ² | — | USB only | — ⁴ |

¹ An iPhone gives its movement only after a touch. The app asks for it when an older page does not. ² With Chromium, Chrome, Edge or another browser of that family; not with Firefox. ³ Lent by the program, because the browser inside Android apps has none: choosing a device, connecting, reading, writing and notifications. ⁴ Apple does not give it to web pages. The free browser [Bluefy](https://apps.apple.com/app/bluefy-web-ble-browser/id1492822055) has Bluetooth for them: open a published page there, such as [this one](https://patchamama.github.io/GitHub-File-Renderer/examples/web/devices.html). ⁵ Those that the phone has.

On a phone, *Open with* in the settings chooses the browser. On an iPhone the app offers Bluefy, and goes there by itself from the first time that it did open; the system may ask before it changes. No page can find out whether Bluefy is installed. Bluefy has no service worker, so there the app opens websites and what a repository has published with GitHub Pages, from their own address; the files of a repository without a published page need Safari or another browser. Each browser keeps its own apps and keys.

The example [*Devices*](examples/web/devices.html) tries them all.

> [!NOTE]
> The simulated mouse cannot open the native menus of the system, nor the effects a page only draws under a real pointer (`:hover`). It cannot get into websites opened from their own address either, because the browser keeps them apart.

## Give your app to somebody

In the menu of its card (⋯):

- *Give it to somebody else* shows its QR code.
- *Make it a program of its own* puts a copy on the desktop that opens only that app.

If the app is open with your account, it first needs a key of its own, because the one of your account is never given away. The program opens GitHub with everything filled in: read-only, for one year. There you choose the repository, press *Generate token* and copy it; back in the program it is put in its place. GitHub offers no way to create such a key without that step.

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

With *Open what it has published*, `owner/name` is enough. The app looks for the branch and folder of GitHub Pages, then `gh-pages`, `docs`, `dist` and `public`. To ask for the first one the token also needs *Pages: Read-only*. A public site that a workflow builds, and is in no branch, is opened from its own address; a private one cannot be.

</details>

<details>
<summary><b>Portable copies</b></summary>

Unpack and open. All that is saved stays in the folder `Apps-data` beside the program: apps, files **and keys**, so take care of the stick. Without that folder it is saved in the account of the computer. On macOS, move the app and its folder out of *Downloads* with the Finder first.

</details>

<details>
<summary><b>Accounts and keys</b></summary>

- *Use the accounts of this computer* asks Git Credential Manager and the GitHub CLI. Their key is not copied: it is asked for each time. If Git has no account, it may open its own window to sign in.
- GitHub no longer accepts a password in its API, so an account is added with a key, never with user and password.
- Keys and accounts are kept in `Apps-data/config`, or in the folder of your user.

</details>

<details>
<summary><b>Programs with the files inside</b></summary>

`app-maker`, in the [release](https://github.com/patchamama/GitHub-File-Renderer/releases/latest), makes programs for every system at once that carry the files of a repository inside, with your picture and an expiry date.

</details>

<details>
<summary><b>Signing the phone apps</b></summary>

- **Android:** each release is signed with a new key, so a new version has to replace the old one by hand. To avoid it, add the secrets `ANDROID_KEYSTORE` (base64), `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_ALIAS` to the repository.
- **For one repository only:** build `mobile/android` with `APP_TITLE`, `APP_ID` and `APP_CODE` (a code without its key), and the app asks only for the key.
- **iPhone:** Apple installs only signed apps. `apps-ios-unsigned.ipa` is for people who sign it with their own account.

</details>

## The quick viewer

[patchamama.github.io/GitHub-File-Renderer](https://patchamama.github.io/GitHub-File-Renderer/) shows one public file, rendered, without adding anything: paste its address from GitHub or `raw.githubusercontent.com`. HTML comes with its styles, scripts and links, Markdown with its pictures, and pages protected with a SHA-256 password ask for it first.

## Development

```bash
npm install && npm run dev                 # the quick viewer
npm run build                              # everything GitHub Pages serves, in docs/
node scripts/sync-app.mjs                  # after changing desktop/web/, shared with the web app
python tests/app.test.py                   # web app, online and offline (Playwright)
python tests/examples.test.py              # rules of the games and the manual
python tests/pad.test.py                   # simulated mouse and keyboard, with real touches
(cd desktop && go test ./...)              # program for computers
bash desktop/scripts/release.sh 2.1.0      # its files, in desktop/release/
```

| Folder | Content |
|---|---|
| `src/` | Quick viewer: React, TypeScript, Vite, Tailwind |
| `public/app/` | Web app: service worker, IndexedDB, no libraries but the QR and Markdown readers |
| `desktop/` | Program for computers and app maker: Go, standard library only. `desktop/web/` is the page all of them share |
| `extension/` | Extension for browsers: `python extension/build.py` puts its files in `public/extension/` |
| `mobile/` | Android (Java) and iOS (Swift) windows for the web app |
| `examples/` | The examples above |

Before a release, change the version in `package.json` and run `node scripts/sync-app.mjs`: installed web apps notice it. A tag `vX.Y.Z` builds and publishes the release for every system.

## License

MIT. The parts of others keep theirs: see `desktop/web/vendor/` and `examples/web/games/`. The chess example uses [Stockfish](https://github.com/niklasf/stockfish.js) (GPL-3.0), which runs as a separate program.

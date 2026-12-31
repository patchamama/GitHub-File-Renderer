# Signing it for Firefox

Firefox only keeps extensions signed by Mozilla. This one is prepared to be signed as **unlisted** (*On your own*): it is not shown in the shop, it is installed from the web app with one click, and it renews itself from `public/extension/updates.json`.

1. `python extension/build.py`
2. Sign in at <https://addons.mozilla.org/developers/> and accept its agreement.
3. *Submit a New Add-on* → **On your own** → upload `public/extension/firefox-unsigned.zip`. The validator should show no errors.
4. *Do you need to submit source code?* → **No**: nothing is minified, joined or generated but the libraries below, which are those of their authors, unchanged.
5. Paste *Notes for reviewers*, below. When it is signed, download the `.xpi`.
6. `python extension/build.py the-file.xpi`, then `npm run build`, commit and push. The web app then offers *Install the extension* in Firefox.

For the next version, change `VERSION` in `build.py` and repeat.

To be **listed** in the shop instead, remove `update_url` from `build.py` (the shop does not accept it) and use the texts below. Do not change the ID `visor-github@patchamama.github.io`.

## Notes for reviewers

> The extension renders files of GitHub repositories, with the session the person already has in github.com. It only reads. No data is collected; history and favourites stay in storage.local.
>
> How to test: open any public repository, for example https://github.com/patchamama/GitHub-File-Renderer/tree/main/examples/web, and press the icon of the extension.
>
> Libraries, unchanged (folder vendor/):
> - marked.js = marked 18.4.4, lib/marked.umd.js — https://github.com/markedjs/marked/releases/tag/v18.4.4
> - purify.js = DOMPurify 3.5.2, dist/purify.min.js — https://github.com/cure53/DOMPurify/releases/tag/3.5.2
> - mermaid.js = mermaid 11.17.2, dist/mermaid.min.js — https://github.com/mermaid-js/mermaid/releases/tag/mermaid%4011.17.2
> - highlight.js = highlight.js 11.13.0, browser build — https://github.com/highlightjs/highlight.js/releases/tag/11.13.0
>
> webRequest, webRequestBlocking, webRequestFilterResponse: web pages of a repository are shown in a sandboxed frame (no allow-same-origin). Firefox has no sandboxed extension pages, so the frame is requested from https://patchamama.github.io/GitHub-File-Renderer/app/version.json and its response is replaced with the extension's own marco.js. The listener acts only on that address, only for sub_frame, and only when the extension's own page asks for it (fondo.js, function "propio"). Scripts of the repository run only inside that frame, without access to the extension or to github.com, as they would on the published site.
>
> declarativeNetRequest: one session rule that sends navigations inside that frame from the invented host ghv.invalid to salto.html, which tells the viewer which file to show.
>
> puente.js runs only on the web app https://patchamama.github.io/GitHub-File-Renderer/app/. It lets that page open the viewer and pass the two requests of GitHub's device flow (github.com/login/device/code and github.com/login/oauth/access_token), without cookies. Any other address is refused in fondo.js.

## Texts

| | Summary |
|---|---|
| English | Shows websites, Markdown, PDF and pictures of your GitHub repositories, also private ones, with the session you already have open. It only reads. |
| Español | Muestra webs, Markdown, PDF e imágenes de tus repositorios de GitHub, también privados, con la sesión que ya tienes abierta. Solo lee. |
| Deutsch | Zeigt Webseiten, Markdown, PDF und Bilder deiner GitHub-Repositorys, auch privater, mit deiner offenen Sitzung. Es liest nur. |

**Privacy.** The extension collects nothing and has no server. It asks GitHub for the files the person opens, with the session of the browser. History, favourites and what the pages of a repository store stay in the browser and are removed with the extension. A page of a repository may load resources from other sites, as it does when it is published.

# The extension

Opens what a GitHub page shows (websites, Markdown, PDF, pictures, code) rendered, also from private repositories, with the session already open in the browser. It needs no key, only reads, and nothing leaves the browser.

## Add it

The [web app](https://patchamama.github.io/GitHub-File-Renderer/app/) says how under *Add to the browser*, and proposes it when a repository is private. Once it is installed, the page goes on by itself and opens what had been asked for.

| Browser | |
|---|---|
| Chrome, Edge, Brave | Download [chrome.zip](https://patchamama.github.io/GitHub-File-Renderer/extension/chrome.zip). In `chrome://extensions` turn on *Developer mode* and drag the file onto the page. If it is not accepted, unpack it in a folder that stays there, choose *Load unpacked* and that folder. <br>![The steps](../public/extension/steps-en.gif) |
| Firefox 140 or newer | Until Mozilla signs it: [firefox-unsigned.zip](https://patchamama.github.io/GitHub-File-Renderer/extension/firefox-unsigned.zip) in `about:debugging#/runtime/this-firefox`, *Load Temporary Add-on*. It stays until Firefox is closed |

Then press its icon on any page of a repository.

## Sign in with GitHub

The web app can also sign in the way apps do, only to read. It needs a **GitHub App**, which its owner registers once:

1. Open the [form, already filled in](https://github.com/settings/apps/new?name=GitHub-File-Renderer&description=Shows%20websites%2C%20Markdown%2C%20PDF%20and%20pictures%20of%20the%20repositories%20you%20choose.%20It%20only%20reads.&url=https%3A%2F%2Fpatchamama.github.io%2FGitHub-File-Renderer%2Fapp%2F&public=true&webhook_active=false&contents=read&metadata=read&pages=read). The name must be free in all of GitHub.
2. Tick **Enable Device Flow**, check that the permissions are *Contents*, *Metadata* and *Pages*, all *Read-only*, and create it. No secret and no private key are needed: do not make them.
3. Put its **Client ID** (`Iv…`, public) and its name in the address (`github.com/apps/NAME`) in `GITHUB`, in `public/app/core.js`.

`github.com` does not let a page read the answers of this sign-in. The extension reads them for the web app; for browsers without it, [`relay.js`](relay.js) is a tiny server that only passes them on. Until there is a Client ID, the button is not shown.

The keys last eight hours and are renewed by themselves. Each person chooses which repositories can be read, and can remove the app in the settings of GitHub.

## Development

```bash
python extension/build.py                          # dist/ and the files in public/extension/
node extension/tests/prueba.js <chromium>          # the viewer
node extension/tests/render.js <chromium>          # the web app proposes it, it is installed, and signing in
node extension/tests/firefox.js                    # Firefox
```

The tests use a pretend GitHub over HTTPS: they need a self-signed certificate of their own in `tests/cert.tmp` and `tests/llave.tmp`. The version is in `build.py`. To sign it for Firefox, see [FIREFOX.md](FIREFOX.md).

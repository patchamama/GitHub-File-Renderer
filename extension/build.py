"""Makes extension/dist/chrome (Chrome, Edge, Brave), extension/dist/firefox and the files people download, in public/extension:
     python extension/build.py              both programs
     python extension/build.py signed.xpi   takes the file Mozilla signed: Firefox then installs and renews it by itself"""
import hashlib, json, shutil, sys, zipfile
from pathlib import Path
HERE = Path(__file__).resolve().parent; SRC = HERE / "src"; DIST = HERE / "dist"; OUT = HERE.parent / "public/extension"; VERSION = "0.2.0"
VENDOR = HERE.parent / "desktop/web/vendor"; SITE = "https://patchamama.github.io/GitHub-File-Renderer/"; ID = "visor-github@patchamama.github.io"
BASE = {"manifest_version": 3, "name": "__MSG_name__", "version": VERSION, "description": "__MSG_about__", "default_locale": "en", "homepage_url": "https://github.com/patchamama/GitHub-File-Renderer",
        "icons": {str(n): f"iconos/{n}.png" for n in (16, 48, 128)}, "action": {"default_title": "__MSG_button__", "default_icon": {str(n): f"iconos/{n}.png" for n in (16, 48)}},
        "permissions": ["activeTab", "storage", "unlimitedStorage", "declarativeNetRequestWithHostAccess"], "host_permissions": ["https://github.com/*", "https://*.githubusercontent.com/*", "https://ghv.invalid/*", SITE + "*"],
        "content_scripts": [{"matches": [SITE + "app/", SITE + "app/?*", SITE + "app/index.html*"], "js": ["puente.js"], "run_at": "document_start"}],
        "web_accessible_resources": [{"resources": ["salto.html", "salto.js"], "matches": ["<all_urls>"]}]}
CHROME = {"minimum_chrome_version": "123", "background": {"service_worker": "fondo.js"}, "sandbox": {"pages": ["marco.html"]},
          "content_security_policy": {"extension_pages": "script-src 'self'; object-src 'self'", "sandbox": "sandbox allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-pointer-lock allow-presentation; script-src 'self' 'unsafe-inline' 'unsafe-eval' https: http: data: blob:; child-src * data: blob:; worker-src blob: data:"}}
FIREFOX = {"permissions": BASE["permissions"] + ["webRequest", "webRequestBlocking", "webRequestFilterResponse"], "background": {"scripts": ["fondo.js"]},
           "browser_specific_settings": {"gecko": {"id": ID, "strict_min_version": "140.0", "update_url": SITE + "extension/updates.json", "data_collection_permissions": {"required": ["none"]}}, "gecko_android": {"strict_min_version": "142.0"}}}


def pack(folder, file):
    with zipfile.ZipFile(file, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(folder.rglob("*")):
            if f.is_file():
                i = zipfile.ZipInfo(f.relative_to(folder).as_posix(), (2026, 1, 1, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16; z.writestr(i, f.read_bytes())


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    if len(sys.argv) > 1:
        b = Path(sys.argv[1]).read_bytes()
        with zipfile.ZipFile(sys.argv[1]) as z:
            m = json.loads(z.read("manifest.json")); signed = any(n.startswith("META-INF/") for n in z.namelist())
        assert signed and m["version"] == VERSION and m["browser_specific_settings"]["gecko"]["id"] == ID, "not the signed file of this version"
        (OUT / "firefox.xpi").write_bytes(b)
        (OUT / "updates.json").write_text(json.dumps({"addons": {ID: {"updates": [{"version": VERSION, "update_link": SITE + "extension/firefox.xpi", "update_hash": "sha256:" + hashlib.sha256(b).hexdigest()}]}}}, indent=2) + "\n", encoding="utf-8")
    else:
        for name, own in (("chrome", CHROME), ("firefox", FIREFOX)):
            d = DIST / name
            if d.exists(): shutil.rmtree(d)
            shutil.copytree(SRC, d); shutil.copytree(VENDOR, d / "vendor", ignore=shutil.ignore_patterns("LICENSE-jsqr", "LICENSE-qrcode"))
            (d / "manifest.json").write_text(json.dumps({**BASE, **own}, indent=2, ensure_ascii=False), encoding="utf-8")
        pack(DIST / "chrome", OUT / "chrome.zip"); pack(DIST / "firefox", OUT / "firefox-unsigned.zip")
    had = {}
    if (OUT / "updates.json").exists(): had = json.loads((OUT / "updates.json").read_text(encoding="utf-8"))["addons"][ID]["updates"][-1]
    # what the web app offers: signed is the version of firefox.xpi, or nothing; store, the page of a shop, when there is one
    (OUT / "version.json").write_text(json.dumps({"version": VERSION, "signed": had.get("version", ""), "store": ""}) + "\n", encoding="utf-8")
    print("extension", VERSION, "signed:", had.get("version") or "no")


main()

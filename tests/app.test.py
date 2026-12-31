"""The web app from beginning to end with a pretend GitHub: the key is asked for once, what is needed is kept, and without a network
it goes on working. Needs Playwright with its Chromium:   python tests/app.test.py"""
import base64
import gzip
import http.server
import json
import os
import re
import sys
import threading
import unittest
from pathlib import Path

for name in ("DISPLAY", "WAYLAND_DISPLAY"):
    os.environ.pop(name, None)
from playwright.sync_api import sync_playwright  # noqa: E402

APP = Path(__file__).resolve().parents[1] / "public/app"
PACK = b"window.said = 'from a pack';" + b"0123456789"
INDEX = {"groups": [{"id": "base", "title": {"en": "Base"}, "for": ["*"], "size": 40, "pieces": [0]}, {"id": "extra", "title": {"en": "Extra"}, "for": None, "size": 40, "pieces": [1]}],
         "pieces": [["aaaaaaaaaaaa", 40, len(PACK)], ["bbbbbbbbbbbb", 40, 3]], "files": {"data": {"a.js": [0, 0, 28], "sound.bin": [0, 28, 10]}, "more": {"x.txt": [1, 0, 3]}}}
FILES = {
    "app.json": json.dumps({"title": "Chess", "entry": "index.html", "icon": "icon.svg", "packs": "packs/index.json.gz"}).encode(),
    "index.html": b"<!doctype html><title>Game</title><script src='data/a.js'></script><h1>Board</h1><a href='__app/settings'>settings</a>",
    "docs/read.md": b"# A page\n\n![p](pic.svg)\n\n> [!NOTE]\n> read [the next](more/next.md)\n\n```js\nlet a // in the code\n```", "docs/more/next.md": b"# Next\n\n[the game](../../index.html)", "docs/tips.html": b"<title>Useful tips</title><a href='more/next.md'>md</a>", "docs/pic.svg": b"<svg xmlns='http://www.w3.org/2000/svg'/>", "site/index.html": b"<h1>Published</h1>",
    "icon.svg": b"<svg xmlns='http://www.w3.org/2000/svg'/>", "packs/index.json.gz": gzip.compress(json.dumps(INDEX).encode()),
    "packs/aaaaaaaaaaaa.gz": gzip.compress(PACK), "packs/bbbbbbbbbbbb.gz": gzip.compress(b"xyz"),
}
asked, commit, version = [], ["1"], [""]


class Hub(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def answer(self, code, body=b"", **head):
        self.send_response(code)
        for k, v in {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, If-None-Match, Accept", "Access-Control-Expose-Headers": "ETag", "Content-Length": str(len(body)), **head}.items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.answer(204)

    def do_GET(self):
        path = self.path.split("?")[0]
        asked.append(path)
        if self.headers.get("Authorization") != "Bearer good":
            return self.answer(404)
        if path == "/user":
            return self.answer(200, b'{"login":"me"}')
        if path == "/user/repos":
            return self.answer(200, b'[{"full_name":"me/play","private":true,"description":"A game","default_branch":"main"},{"full_name":"me/shelf","private":true,"default_branch":"trunk"},{"full_name":"me/other","default_branch":"main"}]')
        if path == "/search/repositories":
            return self.answer(200, b'{"items":[{"full_name":"you/found","default_branch":"main"}]}')
        if path.startswith("/repos/me/play/git/trees/"):
            return self.answer(200, json.dumps({"tree": [{"path": n, "type": "blob"} for n in FILES]}).encode())
        if path == "/repos/me/play":
            return self.answer(200, b'{"full_name":"me/play","private":true,"default_branch":"main"}')
        if path == "/repos/me/play/pages":
            return self.answer(200, b'{"build_type":"legacy","source":{"branch":"main","path":"/site"}}')
        if path.startswith("/repos/me/play/commits/"):
            return self.answer(200, commit[0].encode()) if commit[0] else self.answer(403)
        if path.startswith("/repos/me/shelf/contents/"):
            at = path.removeprefix("/repos/me/shelf/contents/")
            return self.answer(200, b'[{"name":"one.epub","type":"file","size":3}]') if at == "books/epub" else self.answer(200, b"PK!") if at == "books/epub/one.epub" else self.answer(404)
        body = FILES.get(path.removeprefix("/repos/me/play/contents/"))
        return self.answer(404) if body is None else self.answer(200, body, ETag='"%d"' % hash(body))


class Site(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        name = self.path.split("?")[0].lstrip("/") or "index.html"
        f = APP / name
        if not f.is_file():
            return self.send_error(404)
        body = f.read_bytes()
        if name == "core.js":
            body = body.replace(b"https://api.github.com", b"http://127.0.0.1:%d" % hub.server_port).replace(b"https://raw.githubusercontent.com", b"http://127.0.0.1:%d/raw" % hub.server_port).replace(b"FRESH = 120000", b"FRESH = 0")
        if version[0] and name in ("sw.js", "version.json"):
            body = re.sub(rb"(VERSION = '|version\": *\")[\d.]+", lambda m: m[1] + version[0].encode(), body)
        if version[0] and name == "words.js":
            body = body.replace(b"Your apps", b"Renewed apps")
        self.send_response(200)
        self.send_header("Content-Type", {".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png"}.get(f.suffix, "application/octet-stream"))
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def serve(handler):
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


hub, site = serve(Hub), serve(Site)
HOME = "http://127.0.0.1:%d/" % site.server_port


class App(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()

    def setUp(self):
        self.context = self.browser.new_context(locale="en-US")
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.goto(HOME)

    def tearDown(self):
        self.context.close()

    def connect(self, address="me/play", token="good"):
        self.page.click("#goAsk")
        self.page.fill("#address", address)
        self.page.fill("#token", token)
        self.page.click("#askGo")

    def test_once_with_a_network_and_then_without(self):
        self.connect(token="bad")
        self.page.wait_for_function("document.getElementById('fail').textContent")
        self.page.fill("#token", "good")
        self.page.click("#askGo")
        self.page.wait_for_url("**/app/*/index.html")
        self.assertEqual("Board", self.page.inner_text("h1"))
        self.assertEqual("from a pack", self.page.evaluate("window.said"))
        # everything stops: GitHub and also the place the web app came from
        at = self.page.url
        self.context.set_offline(True)
        del asked[:]
        self.page.goto(HOME)
        self.page.click("#cards .card")
        self.page.wait_for_url("**/app/*/index.html")
        self.assertEqual(["Board", "from a pack"], [self.page.inner_text("h1"), self.page.evaluate("window.said")])
        self.assertEqual("234", self.page.evaluate("fetch('data/sound.bin', { headers: { Range: 'bytes=2-4' } }).then((r) => r.text())"))
        self.assertEqual(503, self.page.evaluate("fetch('more/x.txt').then((r) => r.status)"))   # this group was not kept
        self.assertEqual([], asked)
        self.context.set_offline(False)
        # another group, from the settings
        self.page.click("a")
        self.page.click("#offLabel")
        self.page.wait_for_selector("#groups input[value=extra]")
        self.page.check("#groups input[value=extra]")
        self.page.click("#offGo")
        self.page.wait_for_function("document.querySelectorAll('#groups small').length === 2 && [...document.querySelectorAll('#groups small')].every((x) => x.textContent.includes('✓'))")
        self.context.set_offline(True)
        self.page.goto(at)
        self.assertEqual("xyz", self.page.evaluate("fetch('more/x.txt').then((r) => r.text())"))
        self.context.set_offline(False)
        # a new version arrives
        old, FILES["index.html"], commit[0] = FILES["index.html"], b"<h1>New</h1>", "2"
        try:
            self.page.goto(at)
            self.assertEqual("New", self.page.inner_text("h1"))
        finally:
            FILES["index.html"], commit[0] = old, "1"
        self.assertEqual([], self.errors)

    def test_a_qr_opens_it_and_the_installed_app_has_its_name(self):
        code = "app1." + base64.urlsafe_b64encode(json.dumps({"repo": "me/play", "ref": "main", "path": "", "token": "good"}).encode()).decode().rstrip("=")
        self.page.click("#goScan")
        shot = self.page.evaluate("""(code) => { const q = qrcode(0, 'M'); q.addData('https://example.org/app/#' + code); q.make(); const c = document.createElement('canvas'), n = q.getModuleCount(), k = 6; c.width = c.height = (n + 8) * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.width); g.fillStyle = '#000';
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * k, (y + 4) * k, k, k); return c.toDataURL().split(',')[1]; }""", code)
        self.page.set_input_files("#file", {"name": "qr.png", "mimeType": "image/png", "buffer": base64.b64decode(shot)})
        self.page.wait_for_url("**/app/*/index.html")
        ident = self.page.url.split("/app/")[1].split("/")[0]
        m = self.page.evaluate("(i) => fetch('../../manifest.webmanifest?app=' + i).then((r) => r.json())", ident)
        self.assertEqual(["Chess", True, True], [m["name"], m["icons"][0]["src"].endswith("/icon.svg"), m["start_url"].endswith("?app=" + ident)])
        self.page.goto(HOME + "?app=" + ident + "&settings")
        self.page.click("#shareLabel")
        self.page.click("#share")
        self.page.wait_for_selector("#qr svg")
        self.assertEqual("good", json.loads(base64.urlsafe_b64decode(self.page.input_value("#word")[5:] + "=="))["token"])
        self.page.click("#forgetLabel")
        self.page.click("#forget")
        self.page.wait_for_selector("#home:not([hidden])")
        self.assertEqual([], self.page.evaluate("Core.apps()"))

    def test_a_link_with_a_code_waits_for_the_person(self):
        code = "app1." + base64.urlsafe_b64encode(json.dumps({"repo": "me/play", "ref": "main", "path": "", "token": "good"}).encode()).decode().rstrip("=")
        self.page.wait_for_selector("#home:not([hidden])")
        del asked[:]
        self.page.goto(HOME + "#" + code)
        self.page.wait_for_function("document.getElementById('code').value")
        self.assertEqual([[], HOME], [asked, self.page.url])
        self.page.click("#codeGo")
        self.page.wait_for_url("**/app/*/index.html")

    def test_an_app_made_for_one_repository_asks_only_for_the_key(self):
        code = "app1." + base64.urlsafe_b64encode(json.dumps({"repo": "me/play", "ref": "main"}).encode()).decode().rstrip("=")
        page = self.context.new_page()
        page.add_init_script("window.Phone = { preset: () => '%s', version: () => '1', pin() {} }" % code)
        page.goto(HOME)
        page.wait_for_selector("#ask:not([hidden])")
        self.assertFalse(page.is_visible("#address"))
        page.fill("#token", "good")
        page.click("#askGo")
        page.wait_for_url("**/app/*/index.html")
        page.goto(HOME)   # from now on it opens by itself
        page.wait_for_url("**/app/*/index.html")
        page.keyboard.press("Control+n")
        page.wait_for_selector("#goScan:visible")

    def test_an_icon_of_an_iphone_brings_its_app_along(self):
        self.page.close()
        page = self.context.new_page()
        page.add_init_script("Object.defineProperty(navigator, 'standalone', { value: false })")
        page.goto(HOME)
        page.click("#goAsk")
        page.fill("#address", "me/play")
        page.fill("#token", "good")
        page.click("#askGo")
        page.wait_for_url("**/app/*/index.html")
        page.goto(HOME)
        page.click(".gear")
        page.click("#aloneLabel")
        page.click("#alone")
        page.wait_for_function("location.hash.startsWith('#app1.') && document.getElementById('aloneState').textContent")
        there = page.url
        fresh = self.browser.new_context()
        icon = fresh.new_page()
        icon.add_init_script("Object.defineProperty(navigator, 'standalone', { value: true })")
        icon.goto(there)
        icon.wait_for_url("**/app/*/index.html")
        icon.goto(there)
        icon.wait_for_url("**/app/*/index.html")
        fresh.close()

    def test_a_link_without_a_key_asks_for_it(self):
        code = "app1." + base64.urlsafe_b64encode(json.dumps({"repo": "me/play", "ref": "main"}).encode()).decode().rstrip("=")
        self.page.wait_for_selector("#home:not([hidden])")
        self.page.goto(HOME + "#" + code)
        self.page.wait_for_function("document.getElementById('code').value")
        self.page.click("#codeGo")
        self.page.wait_for_selector("#ask:not([hidden])")
        self.assertEqual("https://github.com/me/play/tree/main", self.page.input_value("#address"))
        self.page.fill("#token", "good")
        self.page.click("#askGo")
        self.page.wait_for_url("**/app/*/index.html")

    def test_several_apps_live_side_by_side(self):
        self.connect()
        self.page.wait_for_url("**/app/*/index.html")
        self.page.goto(HOME)
        self.connect("https://github.com/me/play/blob/main/docs/read.md")
        self.page.wait_for_url(re.compile(r"/view\.html\?"))
        self.page.wait_for_selector("h1")
        self.assertEqual("A page", self.page.inner_text("h1"))
        self.assertIn("/docs/pic.svg", self.page.get_attribute(".md img", "src"))
        self.assertEqual(["note", "in the code"], [self.page.get_attribute(".md .alert", "class").split()[1], self.page.inner_text(".hljs-comment").strip("/ ")])
        self.page.click("text=the next")
        self.page.wait_for_url("**/view.html?*next.md*")
        self.page.click("text=the game")
        self.page.wait_for_url("**/app/*/index.html")
        self.assertEqual("Board", self.page.inner_text("h1"))
        self.page.goto(HOME)
        self.page.wait_for_selector("#cards .card >> nth=1")
        self.assertEqual(["Chess", "read"], [c.inner_text().strip().splitlines()[-1] for c in self.page.query_selector_all("#cards .card")])
        self.assertEqual([], self.errors)

    def test_the_repositories_of_an_account(self):
        self.page.click("#goMine")
        self.page.fill("#accountToken", "good")
        self.page.click("#signGo")
        self.page.wait_for_selector("#repoList li >> nth=1")
        self.page.fill("#search", "game")
        self.assertEqual(1, self.page.locator("#repoList li").count())
        self.page.check("#everywhere")
        self.page.wait_for_selector("text=you/found")
        self.page.uncheck("#everywhere")
        self.page.fill("#search", "")
        self.page.click("text=me/play")
        self.page.fill("#filter", "tips")
        self.page.click("text=tips.html")
        self.page.wait_for_url("**/docs/tips.html")
        self.page.click("text=md")   # a page in HTML leads to one in Markdown
        self.page.wait_for_url("**/view.html?*next.md*")
        self.page.keyboard.press("Control+n")
        self.page.wait_for_selector("#cards .card")
        # its key is never in a QR: the app gets one of its own first
        self.page.click(".gear")
        self.page.click("#shareLabel")
        self.page.click("#share")
        self.page.wait_for_selector("#own:not([hidden])")
        self.page.evaluate("window.open = (u) => { window.opened = u; }")
        self.page.click("#ownMake")
        self.assertIn("contents=read&pages=read&target_name=me", self.page.evaluate("window.opened"))
        self.page.fill("#ownToken", "good")
        self.page.click("#ownGo")
        self.page.wait_for_selector("#qr svg")
        self.assertEqual([], self.errors)

    def test_a_new_version_is_offered_and_taken(self):
        self.page.wait_for_selector("#home:not([hidden])")
        self.assertIn("Version ", self.page.inner_text("#foot"))
        self.page.click("#prefsGo")
        self.assertRegex(self.page.inner_text("#version"), r"Version \d+\.\d+\.\d+ · \w+ \d+, \d{4}")
        self.assertRegex(self.page.inner_text("#updated"), r"Last update on this device: \w+ \d+, \d{4}")
        self.page.click("#check")
        self.page.wait_for_selector("text=It is the latest version.")
        self.page.uncheck("#autoTake")
        version[0] = "99.0.0"
        try:
            self.page.click("#check")
            self.page.wait_for_selector("#news:not([hidden])")
            self.assertIn("99.0.0", self.page.inner_text("#newsText"))
            self.page.click("#newsGo")
            self.page.wait_for_function("window.WORDS && WORDS.en.home === 'Renewed apps'")
            self.page.wait_for_selector("#home:not([hidden])")
            self.page.click("#prefsGo")
            self.assertIn("Version 99.0.0", self.page.inner_text("#version"))
            self.context.set_offline(True)   # and the new one is kept whole
            self.page.reload()
            self.page.wait_for_function("window.WORDS && WORDS.en.home === 'Renewed apps'")
            self.page.wait_for_selector("#examples .card", state="attached")
        finally:
            self.context.set_offline(False)
            version[0] = ""

    def test_it_renews_itself_unless_told_otherwise(self):
        home = "window.WORDS && WORDS.en.home"
        self.page.wait_for_selector("#home:not([hidden])")
        self.page.click("#prefsGo")
        self.assertEqual([True, True], [self.page.is_checked("#autoCheck"), self.page.is_checked("#autoTake")])
        self.page.uncheck("#autoTake")
        version[0] = "98.0.0"
        try:
            for _ in range(2):   # the browser itself finds the new worker, and the pages stay as they are
                self.page.reload()
                self.page.evaluate("navigator.serviceWorker.getRegistration().then((r) => r.update())")
                self.page.wait_for_timeout(1500)
            self.assertEqual("Your apps", self.page.evaluate(home))
            self.page.click("#prefsGo")
            self.page.check("#autoTake")
            self.page.click("#prefsGo")
            version[0] = "98.0.1"   # nobody is asked: another version is found when the page is opened
            self.page.reload()
            self.page.wait_for_function(home + " === 'Renewed apps'", timeout=20000)
            self.page.wait_for_selector("#home:not([hidden])")
            self.page.click("#prefsGo")
            self.page.uncheck("#autoCheck")
            self.assertTrue(self.page.is_disabled("#autoTake"))
        finally:
            version[0] = ""

    def test_looks_and_languages(self):
        self.page.wait_for_selector("#examples .card", state="attached")
        self.assertEqual("en", self.page.get_attribute("html", "lang"))
        self.assertEqual(4, self.page.locator("#examples .card").count())
        for lang, word in (("es", "Ajustes"), ("de", "Einstellungen"), ("it", "Impostazioni"), ("pt", "Definições"), ("fr", "Réglages")):
            if not self.page.is_visible("#prefs"):
                self.page.click("#prefsGo")
            self.page.select_option("#lang", lang)
            self.assertEqual(word, self.page.inner_text("#prefsTitle"))
        for n in range(8):
            self.page.locator("#skins button").nth(n).click()
            self.assertEqual(self.page.evaluate("LOOK.skins")[n], self.page.get_attribute("html", "data-skin"))
        self.page.select_option("#mode", "dark")
        self.page.reload()
        self.page.wait_for_selector("#home:not([hidden])")
        self.assertEqual(["fr", "sketch", "dark"], [self.page.get_attribute("html", k) for k in ("lang", "data-skin", "data-mode")])
        self.assertEqual([], self.errors)

    def test_the_apps_as_icons_or_as_a_list(self):
        self.connect()
        self.page.wait_for_url("**/app/*/index.html")
        self.page.goto(HOME)
        self.page.wait_for_selector("#cards .card")
        tall = {}
        for view in ("", "small", "list", "details"):
            self.page.click("#prefsGo")
            self.page.select_option("#view", view)
            self.page.click("#homeGo")
            self.page.wait_for_selector("#cards .card")
            tall[view] = self.page.locator("#cards .card").bounding_box()
            self.assertEqual(view == "details", self.page.is_visible("#cards .from"))
        self.assertEqual("me/play", self.page.inner_text("#cards .from"))
        self.assertLess(tall["small"]["width"], tall[""]["width"])
        self.assertGreater(tall["list"]["width"], 3 * tall[""]["width"])
        self.assertLess(tall["list"]["height"], tall["small"]["height"])
        self.page.reload()
        self.page.wait_for_selector("#cards .from")
        self.assertEqual([], self.errors)

    def phone(self, agent, code=""):
        """The page in a phone; what it opens in another browser is written down instead"""
        self.context.close()
        self.context = self.browser.new_context(locale="en-US", user_agent=agent, viewport={"width": 390, "height": 800}, has_touch=True)
        self.context.add_init_script("window.jumps = []; document.addEventListener('DOMContentLoaded', () => { if (window.AppConnection) AppConnection.leave = (u) => jumps.push(u) })" + code)
        self.page = self.context.new_page()
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.goto(HOME)
        self.page.wait_for_selector("#home:not([hidden])")

    IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) %s Mobile/15E148 Safari/604.1"

    def test_an_iphone_goes_to_bluefy_by_itself_once_it_is_known(self):
        self.phone(self.IPHONE % "Version/18.5", "; delete Navigator.prototype.bluetooth")
        self.page.wait_for_selector("#jump:not([hidden])")   # offered, because no page can ask whether it is installed
        self.assertEqual([], self.page.evaluate("jumps"))
        self.page.click("#jumpGo")
        self.page.wait_for_function("jumps.length === 1")
        address = "bluefy://open?url=" + HOME.replace(":", "%3A").replace("/", "%2F")
        self.assertEqual(address, self.page.evaluate("jumps[0]"))
        self.page.evaluate("Object.defineProperty(document, 'hidden', { value: true }); document.dispatchEvent(new Event('visibilitychange'))")   # it did open
        self.page.reload()
        self.page.wait_for_selector("#home:not([hidden])")
        self.page.wait_for_timeout(500)
        self.assertEqual([], self.page.evaluate("jumps"))   # once in a visit: whoever comes back is not sent away
        self.page.evaluate("sessionStorage.clear()")
        self.page.reload()
        self.page.wait_for_function("jumps.length === 1")
        self.assertEqual(address, self.page.evaluate("jumps[0]"))
        self.page.evaluate("sessionStorage.clear()")
        self.page.click("#prefsGo")
        self.page.select_option("#browser", "here")
        self.page.reload()
        self.page.wait_for_selector("#home:not([hidden])")
        self.page.wait_for_timeout(500)
        self.assertEqual([[], False], [self.page.evaluate("jumps"), self.page.is_visible("#jump")])
        self.assertEqual([], self.errors)

    def test_who_does_not_want_bluefy_is_not_asked_again(self):
        self.phone(self.IPHONE % "Version/18.5", "; delete Navigator.prototype.bluetooth")
        self.page.click("#jumpNo")
        self.page.evaluate("sessionStorage.clear()")
        self.page.reload()
        self.page.wait_for_selector("#home:not([hidden])")
        self.page.wait_for_timeout(500)
        self.assertFalse(self.page.is_visible("#jump"))

    def test_bluefy_itself_stays_and_an_app_goes_along(self):
        self.phone(self.IPHONE % "Bluefy/3.5")
        self.page.wait_for_timeout(500)
        self.assertEqual([[], False, "bluefy"], [self.page.evaluate("jumps"), self.page.is_visible("#jump"), self.page.evaluate("AppConnection.browsers.here")])
        self.connect()
        self.page.wait_for_url("**/app/*/index.html")
        one = self.page.url.split("/app/")[-1].split("/")[0]
        self.page.goto(HOME)
        self.page.wait_for_selector("#cards .card")
        self.page.click("#prefsGo")
        self.page.select_option("#browser", "firefox")
        self.page.wait_for_function("jumps.length === 1")
        self.assertTrue(self.page.evaluate("jumps[0]").startswith("firefox://open-url?url=http"))
        self.page.evaluate("sessionStorage.clear()")
        self.page.goto(HOME + "?app=" + one)
        self.page.wait_for_function("window.jumps && jumps.length === 1")
        code = self.page.evaluate("decodeURIComponent(jumps[0].split('url=')[1]).split('#')[1]")
        self.assertEqual("me/play", self.page.evaluate("(c) => Core.decode(c).repo", code))

    def without_worker(self, how):
        self.context.route("https://me.github.io/**", lambda r: r.fulfill(status=200 if r.request.url.rstrip("/").endswith(("/play", "/play/part")) else 404, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "text/html"}, body="<title>Out there</title><h1>A site</h1>"))
        self.context.add_init_script(how)
        self.context.on("request", lambda r: self.sent.append(r.url) if r.method == "POST" else None)
        self.page.goto(HOME)
        self.page.wait_for_selector("#examples .card", state="attached")
        self.assertGreater(self.page.locator("#examples .card").count(), 3)

    def test_without_a_service_worker_what_is_published_opens(self):
        for how in ("delete Navigator.prototype.serviceWorker", "ServiceWorkerContainer.prototype.register = () => Promise.reject(new DOMException('no', 'SecurityError'))"):
            for address, opened in (("https://me.github.io/play/", "/play"), ("me.github.io/play/", "/play"), ("me/play", "/play"), ("me/play/tree/main/docs/part", "/play/part")):
                with self.subTest(how=how[:12], address=address):
                    self.context.close()
                    self.context, self.sent = self.browser.new_context(locale="en-US"), []
                    self.page = self.context.new_page()
                    self.page.on("pageerror", lambda e: self.errors.append(str(e)))
                    self.without_worker(how)
                    self.connect(address, "")
                    self.page.wait_for_url("https://me.github.io" + opened)
                    self.assertEqual("A site", self.page.inner_text("h1"))
                    self.page.goto(HOME)
                    self.page.wait_for_selector("#cards .card")
                    self.assertEqual([[], []], [self.sent, self.errors])

    def test_without_a_service_worker_it_says_what_cannot_be_opened(self):
        self.sent = []
        self.without_worker("delete Navigator.prototype.serviceWorker")
        for address in ("me/other", "me/play/blob/main/docs/read.md"):
            self.page.goto(HOME)
            self.connect(address, "")
            self.page.wait_for_function("document.querySelector('#fail').textContent")
            self.assertIn("This browser cannot show the files", self.page.inner_text("#fail"))
        self.assertEqual([[], []], [self.sent, self.errors])

    def test_a_wrong_key_does_not_close_what_is_public(self):
        self.context.route("**/raw/me/open/**", lambda r: r.fulfill(status=200 if r.request.url.endswith("index.html") else 404, headers={"Access-Control-Allow-Origin": "*"}, body="<h1>Open</h1>"))
        self.context.route("**/repos/me/open**", lambda r: r.fulfill(status=204 if r.request.method == "OPTIONS" else 401 if "authorization" in r.request.headers else 200, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*, Authorization"}, body='{"full_name":"me/open","default_branch":"main"}'))
        self.assertEqual(["index.html", ""], self.page.evaluate("Core.open({ address: 'me/open', token: 'old' }).then((c) => [c.entry, c.token])"))
        self.context.route("**/repos/me/closed**", lambda r: r.fulfill(status=401 if "authorization" in r.request.headers else 404, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*, Authorization"}, body="{}"))
        self.assertEqual(401, self.page.evaluate("Core.open({ address: 'me/closed', token: 'old' }).catch((e) => e.code)"))

    def test_an_android_browser_is_chosen_and_no_key_goes_before_the_hash(self):
        self.phone("Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36")
        self.assertFalse(self.page.is_visible("#jump"))
        self.page.click("#prefsGo")
        self.page.select_option("#browser", "firefox")
        self.page.wait_for_function("jumps.length === 1")
        self.assertRegex(self.page.evaluate("jumps[0]"), "^intent://.*#Intent;scheme=http;package=org.mozilla.firefox;S.browser_fallback_url=.*;end$")
        self.assertNotIn("app1.", self.page.evaluate("AppConnection.browsers.link('firefox', 'https://x.y/app/#app1.secret')"))
        self.assertEqual([], self.errors)

    def test_the_source_of_a_page_has_its_tab_when_asked_for(self):
        self.connect("https://github.com/me/play/blob/main/docs/read.md")
        self.page.wait_for_selector(".md h1")
        self.assertFalse(self.page.is_visible("#tabs"))
        there = self.page.url
        self.page.goto(HOME)
        self.page.wait_for_selector("#cards .card")
        self.page.click("#prefsGo")
        self.page.check("#source")
        self.page.goto(there)
        self.page.click("#tabSource")
        self.assertTrue(self.page.inner_text("#source code").startswith("# A page\n\n![p](pic.svg)"))
        self.assertFalse(self.page.is_visible("#page"))
        self.page.click("#tabPage")
        self.assertEqual("A page", self.page.inner_text(".md h1"))
        self.assertEqual([], self.errors)

    def test_going_back_from_an_app_shows_the_cards(self):
        self.connect("https://github.com/me/play/blob/main/docs/read.md")
        for back in (lambda: self.page.click("#back"), self.page.go_back):
            self.page.wait_for_selector(".md h1")
            back()
            self.page.wait_for_selector("#cards .card")
            self.page.wait_for_timeout(600)
            self.assertEqual([HOME, True], [self.page.url, self.page.is_visible("#home")])
            self.page.click("#cards .card")
        self.assertEqual([], self.errors)

    def test_a_menu_of_a_page_may_begin_with_all_the_apps(self):
        self.connect()
        self.page.wait_for_url("**/app/*/index.html")
        self.page.evaluate("(src) => { document.body.insertAdjacentHTML('beforeend', '<ul><li data-apps hidden><a href=\"#\">All</a></li></ul>'); const s = document.createElement('script'); s.src = src; document.body.append(s) }", HOME + "keys.js")
        self.page.click("[data-apps] a")
        self.page.wait_for_selector("#cards .card")

    def test_settings_opened_at_once_get_the_version_too(self):
        self.page.click("#prefsGo")
        self.page.wait_for_function("document.getElementById('version').textContent.startsWith('Version ')")
        self.assertTrue(self.page.is_visible("#prefs"))

    def test_with_several_apps_a_page_leads_back_to_them(self):
        self.connect()
        self.page.wait_for_url("**/app/*/index.html")
        self.page.wait_for_timeout(500)
        self.assertEqual(1, self.page.locator("#apps-tab").count())
        self.page.goto(HOME)
        self.connect("https://github.com/me/play/blob/main/docs/tips.html")
        self.page.wait_for_url("**/docs/tips.html")
        self.page.wait_for_selector("#apps-tab", state="attached")
        box = self.page.locator("#apps-tab").bounding_box()
        self.page.mouse.click(box["x"] + box["width"] - 8, box["y"] + 4)
        self.page.keyboard.press("Enter")   # the first of its two choices has the focus
        self.page.wait_for_selector("#cards .card >> nth=1")
        self.assertEqual(["Chess", "Useful tips"], [c.inner_text().strip().splitlines()[-1] for c in self.page.query_selector_all("#cards .card")])
        self.connect("https://github.com/me/play/blob/main/docs/read.md")
        self.page.click("#apps:visible")
        self.page.wait_for_selector("#cards .card >> nth=2")

    def test_the_newest_files_also_when_github_counts_the_questions(self):
        self.connect()
        self.page.wait_for_url("**/app/*/index.html")
        old, FILES["index.html"], commit[0] = FILES["index.html"], b"<h1>New</h1>", ""   # no answer about the branch
        try:
            self.page.reload()
            self.assertEqual("New", self.page.inner_text("h1"))
        finally:
            FILES["index.html"], commit[0] = old, "1"

    def test_a_published_website_is_an_app_too(self):
        def answer(route):
            route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "text/html"}, body="<title>Out there</title><link rel=icon href='data:image/svg+xml,%3Csvg%2F%3E'><h1>A site</h1>")
        self.context.route("https://some.example/**", answer)
        self.context.route("https://patchamama.github.io/**", answer)
        self.page.click("#goAsk")
        self.page.fill("#address", "https://some.example/play/")
        self.page.click("#askGo")
        self.page.wait_for_url("**/frame.html?app=*")
        self.assertEqual("A site", self.page.frame_locator("iframe").locator("h1").inner_text())
        self.page.goto(HOME)
        self.page.wait_for_selector("#cards .card")
        self.assertTrue(self.page.inner_text("#cards .card").strip().endswith("Out there"))
        self.page.click(".gear")
        self.page.click("#shareLabel")
        self.page.click("#share")   # it has no key, so it can always be given away
        self.page.wait_for_selector("#qr svg")
        self.page.goto(HOME)
        self.page.click("#recsGo")
        self.assertEqual(5, self.page.locator("#recList .card").count())
        self.page.click("#recList .card >> nth=0")
        self.page.wait_for_url("**/frame.html?app=*")
        self.page.goto(HOME)
        self.page.wait_for_selector("#cards .card >> nth=1")
        self.assertIn("Calibre Chess Viewer", self.page.inner_text("#cards"))

    def test_an_account_is_offered_its_own_repositories_and_lends_a_folder_without_its_key(self):
        reader = """<title>Reader</title><h1>-</h1><script>
          const ask = (path, list) => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = (e) => ok(e.data); parent.postMessage({ app: 'library', path, list }, '*', [c.port2]) })
          ;(async () => { const l = await ask('epub', true), f = await ask('epub/one.epub'), out = await ask('../secret'), none = await ask('nothing')
            document.querySelector('h1').textContent = JSON.stringify([l.list, new TextDecoder().decode(f.file), out.code, none.code]) })()</script>"""
        self.context.route("https://patchamama.github.io/**", lambda r: r.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*"}, content_type="text/html", body=reader))
        own = "var OWN = { me: [{ repo: 'shelf', lends: 'books', title: 'Reader', note: 'recBooks', address: RECS[0].address }, { repo: 'play', path: 'site', title: 'Mine', note: 'recOwn' }, { repo: 'not-yet', title: 'Later', note: 'recOwn' }] }, NOT = {"
        self.context.route("**/connect.js", lambda r: r.fulfill(content_type="text/javascript", body=(APP / "connect.js").read_text().replace("var OWN = {", own)))
        self.context.route("**/sw.js", lambda r: r.fulfill(content_type="text/javascript", body="// keeps nothing"))
        self.page.evaluate("navigator.serviceWorker.getRegistrations().then((l) => Promise.all(l.map((r) => r.unregister()))).then(() => caches.keys()).then((l) => Promise.all(l.map((k) => caches.delete(k))))")
        self.page.goto(HOME)
        self.page.evaluate("Core.sign('good')")
        self.page.goto(HOME)
        self.page.wait_for_function("document.querySelector('#mineText').textContent === 'me'")
        self.page.click("#recsGo")
        self.page.wait_for_selector("#recList .card")
        names = self.page.locator("#recList .card span").all_inner_texts()
        self.assertEqual(["Reader", "Mine"], names[:2])
        self.assertNotIn("Later", names)
        self.assertNotIn("Calibre Chess Viewer", names)   # once, with the books
        self.page.click("#recList .card >> nth=0")
        self.page.wait_for_url("**/frame.html?app=*")
        h = self.page.frame_locator("iframe").locator("h1:has-text('one.epub')")
        self.assertEqual([{"repo": "me/shelf", "files": [{"path": "one.epub", "dir": False, "size": 3}]}, "PK!", 400, 404], json.loads(h.inner_text()))
        self.assertNotIn("good", self.page.evaluate("Core.apps().then((l) => JSON.stringify(l))"))
        self.page.goto(HOME)
        self.page.wait_for_selector("#cards .card")
        self.page.wait_for_function("document.querySelector('#mineText').textContent === 'me'")
        self.page.click("#recsGo")
        self.page.wait_for_selector("#recList .card")
        self.assertEqual("Mine", self.page.locator("#recList .card span").first.inner_text())

    def test_what_is_among_the_apps_is_not_offered_again(self):
        self.page.wait_for_selector("#exBox")
        self.assertFalse(self.page.is_visible("#examples"))   # folded until it is asked for
        self.page.click("#exTitle")
        self.assertEqual(4, self.page.locator("#examples .card:visible").count())
        FILES_BEFORE = dict(FILES)
        FILES.update({"raw": b""})
        try:
            self.context.route("**/raw/**", lambda r: r.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*"}, body='{"title":"Three views","entry":"index.html"}' if "app.json" in r.request.url else "<title>x</title>"))
            self.page.click("#examples .card >> nth=0")
            self.page.wait_for_url("**/app/*/examples/web/index.html")
        finally:
            FILES.clear()
            FILES.update(FILES_BEFORE)
        self.page.goto(HOME)
        self.page.wait_for_selector("#cards .card")
        self.assertEqual(3, self.page.locator("#examples .card").count())
        self.page.click("#prefsGo")
        self.page.click("#homeGo")
        self.page.wait_for_selector("#home:not([hidden])")
        self.assertFalse(self.page.is_visible("#homeGo"))

    def test_what_a_private_repository_has_published(self):
        self.page.click("#goAsk")
        self.page.check("#deploy")
        self.page.fill("#address", "me/play")
        self.page.fill("#token", "good")
        self.page.click("#askGo")
        self.page.wait_for_url("**/app/*/site/index.html")
        self.assertEqual("Published", self.page.inner_text("h1"))

    def test_addresses(self):
        self.assertEqual(["me/play", "app", "a b/c"], self.page.evaluate("(() => { const c = Core.address('https://github.com/me/play/tree/app/a%20b/c'); return [c.repo, c.ref, c.path]; })()"))
        self.assertEqual(['https://me.github.io/play', 'me/play'], self.page.evaluate("[Core.address('me.github.io/play/').site, Core.address('github.com/me/play').repo]"))
        for bad in ("me", "http://example.com/a/b", "me/..", "me/play/tree/app/../../x"):
            self.assertEqual(400, self.page.evaluate("(a) => { try { Core.address(a); return 0; } catch (e) { return e.code; } }", bad), bad)


if __name__ == "__main__":
    sys.exit(unittest.main())

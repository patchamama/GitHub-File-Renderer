"""The simulated mouse and keyboard on a pretend phone: a page made only for a mouse, one for the keys, and one that needs neither.
python tests/pad.test.py"""
import http.server
import os
import sys
import threading
import unittest
from pathlib import Path

for name in ("DISPLAY", "WAYLAND_DISPLAY"):
    os.environ.pop(name, None)
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
MOUSE = """<style>body{margin:0;height:3000px}#a{position:absolute;left:40px;top:200px;width:60px;height:60px;background:red}#t{position:absolute;top:320px}#d,#z{position:absolute;top:420px;width:60px;height:60px;background:gold}#z{left:200px;background:#9cf}</style>
<div id=a></div><p id=t>Some words to select here</p><div id=d draggable=true>drag</div><div id=z>zone</div><button id=b style="position:absolute;top:120px;left:20px;width:100px;height:40px">press</button>
<script>const log = []; let g; const a = document.getElementById('a');
a.addEventListener('mousedown', (e) => { e.preventDefault(); g = [e.clientX - a.offsetLeft, e.clientY - a.offsetTop] }); window.addEventListener('mousemove', (e) => { if (g) { a.style.left = e.clientX - g[0] + 'px'; a.style.top = e.clientY - g[1] + 'px' } }); window.addEventListener('mouseup', () => { g = null });
b.onclick = () => log.push('click'); b.ondblclick = () => log.push('double'); b.oncontextmenu = () => log.push('right'); b.onmouseenter = () => log.push('enter');
d.addEventListener('dragstart', (e) => e.dataTransfer.setData('text', 'gold')); z.addEventListener('dragover', (e) => e.preventDefault()); z.addEventListener('drop', (e) => log.push('drop ' + e.dataTransfer.getData('text')));</script>"""
KEYS = """<canvas id=c></canvas><script>const log = []; document.onkeydown = (e) => { if (!e.repeat) log.push('+' + e.key + e.keyCode) }; document.onkeyup = (e) => log.push('-' + e.code)</script>"""
CALM = """<h1>Read</h1><button onclick="this.textContent = 'x'">b</button><script>document.addEventListener('pointerdown', () => {}); document.addEventListener('mousedown', () => {})</script>"""
PAGES = {"/mouse": MOUSE, "/keys": KEYS, "/calm": CALM}


class Site(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        path = self.path.split("?")[0]
        if path in PAGES:
            body, kind = ("<!doctype html><script src='pad.js'></script>" + PAGES[path]).encode(), "text/html"
        elif path.endswith((".js", ".css", ".html", ".svg")) and (ROOT / "examples/web" / path[1:]).is_file():
            f = ROOT / "examples/web" / path[1:]
            body, kind = f.read_bytes(), {".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml"}[f.suffix]
            if f.suffix == ".html":
                body = body.replace(b"<head>", b"<head><script src='/pad.js'></script>")
        else:
            body, kind = (ROOT / "desktop/web/pad.js").read_bytes(), "text/javascript"
        self.send_response(200)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


site = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Site)
threading.Thread(target=site.serve_forever, daemon=True).start()
HOME = "http://127.0.0.1:%d/" % site.server_port


class Pad(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()

    def setUp(self):
        self.context = self.browser.new_context(viewport={"width": 390, "height": 700}, has_touch=True, is_mobile=True, permissions=["geolocation"], geolocation={"latitude": 52.5, "longitude": 13.4})
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.cdp = self.context.new_cdp_session(self.page)

    def tearDown(self):
        self.context.close()
        self.assertEqual([], self.errors)

    def touch(self, kind, *points):
        self.cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(points)]})

    def slide(self, *path, hold=0):
        self.touch("touchStart", path[0])
        self.page.wait_for_timeout(hold)
        for a, b in zip(path, path[1:]):
            for n in range(1, 11):
                self.touch("touchMove", (a[0] + (b[0] - a[0]) * n / 10, a[1] + (b[1] - a[1]) * n / 10))
        self.touch("touchEnd")

    def layer(self, sel):
        return self.page.locator("#pad-layer").locator(sel)

    def finger(self):   # the finger is the mouse
        self.page.goto(HOME + "mouse")
        self.layer("#ask .yes").tap()
        self.layer("#bar button").nth(2).tap()
        self.assertEqual("true", self.layer("#bar button").nth(2).get_attribute("aria-pressed"))

    def test_a_page_for_a_mouse_is_noticed_and_dragged_with_the_finger(self):
        self.finger()
        self.slide((70, 230), (250, 500))
        self.assertEqual([220, 470], self.page.evaluate("[a.offsetLeft, a.offsetTop]"))
        self.page.reload()   # it was chosen for this page
        self.page.wait_for_function("Pad.state().mouse")

    def test_like_a_trackpad(self):
        self.page.goto(HOME + "mouse")
        self.layer("#ask .yes").tap()
        self.assertTrue(self.layer("#arrow").is_visible())
        go = "((x, y) => { const m = document.querySelector('#pad-layer').shadowRoot.getElementById('arrow').style.transform.match(/[\\d.]+/g).map(Number); return m.slice(0, 2) })()"
        for _ in range(12):   # to the button, wherever the pointer is
            x, y = self.page.evaluate(go)
            if abs(x - 70) < 12 and abs(y - 140) < 8:
                break
            self.slide((200, 600), (200 + (70 - x) * 0.45, 600 + (140 - y) * 0.45))
            self.page.wait_for_timeout(300)
        self.slide((200, 600))
        self.assertEqual(["enter", "click"], self.page.evaluate("log"))
        self.page.wait_for_timeout(600)
        self.touch("touchStart", (200, 600), (260, 600))
        self.touch("touchEnd")
        self.assertEqual("right", self.page.evaluate("log.at(-1)"))
        self.touch("touchStart", (200, 600), (260, 600))
        for n in range(8):
            self.touch("touchMove", (200, 600 - n * 20), (260, 600 - n * 20))
        self.touch("touchEnd")
        self.assertGreater(self.page.evaluate("scrollY"), 60)   # the wheel

    def test_double_click_selection_and_drag_and_drop(self):
        self.finger()
        for _ in range(2):
            self.slide((70, 140))
        self.assertEqual(["enter", "click", "click", "double"], self.page.evaluate("log"))
        self.page.wait_for_timeout(600)
        self.slide((4, 345), (120, 345))
        self.assertGreater(len(self.page.evaluate("String(getSelection())")), 5)
        self.page.wait_for_timeout(600)
        self.slide((30, 450), (230, 450))
        self.assertEqual("drop gold", self.page.evaluate("log.at(-1)"))

    def test_the_keys_of_a_game(self):
        self.page.goto(HOME + "keys")
        self.layer("#ask .yes").tap()
        self.layer("#cross button:text-is('▶')").tap()
        self.layer("#cross button:text-is('⇄')").tap()
        self.layer("#cross button:text-is('W')").tap()
        self.layer("#acts .wide").tap()
        self.layer("#acts button:text-is('ABC')").tap()
        self.layer("#all button:text-is('Q')").tap()
        self.assertEqual(["+ArrowRight39", "-ArrowRight", "+w87", "-KeyW", "+ 32", "-Space", "+q81", "-KeyQ"], self.page.evaluate("log"))
        self.page.keyboard.press("a")   # a real one
        self.assertFalse(self.page.evaluate("Pad.state().keys"))

    def test_a_page_for_fingers_is_left_alone(self):
        self.page.goto(HOME + "calm")
        self.page.wait_for_timeout(2600)
        self.assertEqual(0, self.page.locator("#pad-layer").count())
        self.page.evaluate("localStorage.setItem('look', JSON.stringify({ pad: 'off' }))")
        self.page.goto(HOME + "mouse")
        self.page.wait_for_timeout(2600)
        self.assertEqual(0, self.page.locator("#pad-layer").count())

    def test_the_page_of_devices(self):
        self.page.goto(HOME + "devices.html")
        self.layer("#ask .yes").tap()
        self.page.evaluate("Pad.keys(false)")
        self.page.evaluate("document.querySelector('#where').click()")
        self.page.wait_for_function("document.querySelector('#whereOut').textContent.startsWith('52.5')")
        self.assertEqual("Devices", self.page.title())
        self.assertIn("390 × 700", self.page.inner_text("#screenOut"))

    def test_bluetooth_always_says_what_happened(self):
        self.page.add_init_script("""Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { getAvailability: async () => window.on !== false, requestDevice: async () => { if (window.nobody) throw new DOMException('User cancelled', 'NotFoundError');
          const v = (...a) => new DataView(new Uint8Array(a).buffer), c = (uuid, value) => Object.assign(new EventTarget(), { uuid, properties: { read: true }, readValue: async () => value }), d = Object.assign(new EventTarget(), { id: '1', name: 'Belt' });
          d.gatt = { connected: false, connect: async () => { d.gatt.connected = true; return { getPrimaryServices: async () => [{ uuid: '0000180f-0000-1000-8000-00805f9b34fb', getCharacteristics: async () => [c('00002a19-0000-1000-8000-00805f9b34fb', v(87))] }] } } }; return d } } })""")
        self.page.goto(HOME + "devices.html")
        out = lambda: self.page.inner_text("#bluetoothOut")  # noqa: E731
        press = "document.querySelector('#bluetooth').click()"
        for state, word in (("window.on = false", "turned off"), ("window.on = true; window.nobody = true", "No device was chosen"), ("window.nobody = false", "Connected to Belt")):
            self.page.evaluate(state)
            self.page.evaluate(press)
            self.page.wait_for_function("(w) => document.querySelector('#bluetoothOut').textContent.includes(w)", arg=word)
        self.page.wait_for_function("document.querySelector('#found').textContent.includes('87 %')")
        self.assertIn("Battery", self.page.inner_text("#found"))
        self.assertIn("Belt", out())

    def test_an_iphone_is_told_where_bluetooth_works(self):
        phone = self.browser.new_context(user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15", viewport={"width": 390, "height": 700})
        page = phone.new_page()
        page.add_init_script("delete Navigator.prototype.bluetooth")
        page.goto(HOME + "devices.html")
        self.assertIn("Bluefy", page.inner_text("#bluetoothOut"))
        self.assertTrue(page.is_visible("#bluetoothHelp a"))
        self.assertFalse(page.is_visible("#bluetooth"))
        phone.close()


if __name__ == "__main__":
    sys.exit(unittest.main())

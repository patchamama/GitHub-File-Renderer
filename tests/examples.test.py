"""The examples: rules of the games, whole games against the computer, three languages, the manual in Markdown.   python tests/examples.test.py"""
import functools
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


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


site = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "examples/web")))
threading.Thread(target=site.serve_forever, daemon=True).start()
HOME = "http://127.0.0.1:%d/" % site.server_port
PERFT = """([rules, depth]) => { document.querySelector('#settings label:nth-child(2) select').value = rules; fresh(); const go = (c, w, d) => d ? moves(c, w).reduce((n, m) => n + go(make(c, m), foe(w), d - 1), 0) : 1; return go(cells, turn, depth) }"""


class Examples(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()

    def setUp(self):
        self.context = self.browser.new_context(locale="en-US", viewport={"width": 1000, "height": 800})
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))

    def tearDown(self):
        self.context.close()
        self.assertEqual([], self.errors)

    def test_draughts_has_the_known_number_of_moves(self):
        self.page.goto(HOME + "games/draughts.html")
        for rules, counts in (("english", [7, 49, 302, 1469, 7361]), ("international", [9, 81, 658, 4265, 27117])):
            for depth, n in enumerate(counts, 1):
                self.assertEqual(n, self.page.evaluate(PERFT, [rules, depth]), (rules, depth))

    def test_a_flying_king_takes_all_it_can(self):
        self.page.goto(HOME + "games/draughts.html")
        # a king in the corner, two men in its way with room behind: only the capture of both is allowed
        got = self.page.evaluate("""() => { fresh(); cells.fill(''); turn = 'w'; const at = (r, c) => r * N + c; cells[at(7, 0)] = 'W'; cells[at(5, 2)] = 'b'; cells[at(2, 3)] = 'b'; cells[at(7, 6)] = 'w'; return moves(cells, 'w').map((m) => m.taken.length) }""")
        self.assertTrue(got and set(got) == {2}, got)

    def test_draughts_is_played_to_the_end(self):
        self.page.goto(HOME + "games/draughts.html")
        self.page.evaluate("async () => { rival.value = 'easy'; fresh(); for (const t = Date.now(); !over && Date.now() - t < 50000;) { if (mine() && !thinking) await play(think(3, 100)); await new Promise((ok) => setTimeout(ok, 5)) } }")
        self.page.wait_for_function("over", timeout=60000)
        self.assertRegex(self.page.inner_text("#state"), "You win|The computer wins|It is a draw")
        self.assertNotEqual("Won 0 · Drawn 0 · Lost 0", self.page.inner_text("#score"))

    def test_the_hard_tic_tac_toe_never_loses(self):
        self.page.goto(HOME + "games/tictactoe.html")
        lost = self.page.evaluate("""() => { let lost = 0; const go = (c, p) => { const w = line(c); if (w) { if (c[w[0]] === 'X') lost++; return } if (!free(c).length) return; if (p === 'X') for (const i of free(c)) { const n = [...c]; n[i] = 'X'; go(n, 'O') } else { const n = [...c]; n[best([...c], 'O').move] = 'O'; go(n, 'X') } }; go(Array(9).fill(''), 'X'); return lost }""")
        self.assertEqual(0, lost)
        self.page.click("#board button >> nth=0")
        self.page.wait_for_function("cells.filter(Boolean).length === 2")

    def test_chess_against_stockfish(self):
        self.page.goto(HOME + "games/chess.html")
        self.page.click("[data-at=e2]")
        self.assertEqual(2, self.page.locator(".cell.to").count())
        self.page.click("[data-at=e4]")
        self.page.wait_for_function("game.history().length === 2", timeout=20000)
        self.assertTrue(self.page.evaluate("!!engine.worker"), "Stockfish is not running")
        self.page.click("#hint")
        self.page.wait_for_selector(".cell.tip", timeout=20000)
        self.page.click("#undo")
        self.assertEqual(0, self.page.evaluate("game.history().length"))
        # the strongest level finds a mate in one, and a pawn asks what it wants to be
        self.assertEqual("a1a8", self.page.evaluate("game.load('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1'); ask(20, 500)"))
        self.page.evaluate("game.load('7k/P7/8/8/8/8/8/K7 w - - 0 1'); draw()")
        self.page.click("[data-at=a7]")
        self.page.click("[data-at=a8]")
        self.page.click("#choices button >> nth=0")
        self.assertEqual("q", self.page.evaluate("game.get('a8').type"))
        for n in range(3):
            self.page.select_option("#settings label:nth-child(4) select", index=n)
            self.assertGreater(self.page.locator(".piece").count(), 2)

    def test_chess_without_workers(self):   # a page opened with a double click has none
        self.page.goto((ROOT / "examples/web/games/chess.html").as_uri())
        self.page.click("[data-at=e2]")
        self.page.click("[data-at=e4]")
        self.page.wait_for_function("game.history().length === 2", timeout=30000)

    def test_three_languages(self):
        for lang, words in (("es", ["Juegos", "Ajedrez"]), ("de", ["Spiele", "Schach"]), ("en", ["Games", "Chess"])):
            self.page.goto(HOME + "games.html")
            self.page.select_option("#lang", lang)
            self.assertEqual(words[0], self.page.inner_text("h1"))
            self.page.click("a[href='games/chess.html']")
            self.page.wait_for_selector("h1:text-is('%s')" % words[1])
            self.assertNotIn("undefined", self.page.inner_text("main"))
            self.assertEqual(0, self.page.evaluate("[...document.querySelectorAll('[data-t]')].filter((e) => !WORDS[lang][e.dataset.t]).length"))
        self.assertEqual(1, self.page.evaluate("new Set(Object.values(WORDS).map((w) => Object.keys(w).sort().join())).size"))


if __name__ == "__main__":
    sys.exit(unittest.main())

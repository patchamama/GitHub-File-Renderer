// Chess against Stockfish. The rules are those of chess.js; the engine runs in a worker, so the page never stops.
const $ = (id) => document.getElementById(id), board = $('board'), form = $('settings'), FILES = 'abcdefgh', GLYPH = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }
const LETTER = { en: 'PNBRQK', es: 'PCATDR', de: 'BSLTDK' }, VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
// skill of the engine, its time for a move, and how often it plays the first thing it sees
const LEVELS = [[0, 40, 0.55], [0, 60, 0.28], [2, 80, 0.12], [5, 150, 0.03], [9, 250, 0], [13, 500, 0], [17, 1000, 0], [20, 2000, 0]]
let game = new Chess(), me = 'w', from = '', turned = false, asked = 0, thinking = false, tip = null, counted = false, note = ''

/* ---------- the engine ---------- */
const engine = { worker: null, ready: null, waiting: null }
function wake() {
  return engine.ready ??= new Promise((ok) => {
    const no = () => { engine.worker?.terminate(); engine.worker = null; $('engine').dataset.t = 'simple'; $('engine').textContent = say('simple'); ok(false) }
    try {
      const w = engine.worker = new Worker('vendor/stockfish.js'), late = setTimeout(no, 20000)
      w.onerror = () => { clearTimeout(late); if (engine.waiting) { engine.waiting(null); engine.waiting = null } no() }
      w.onmessage = ({ data }) => { const s = String(data); if (s === 'uciok') { clearTimeout(late); ok(true) } const m = /^bestmove (\S+)/.exec(s); if (m && engine.waiting) { engine.waiting(m[1]); engine.waiting = null } }
      w.postMessage('uci')
    } catch { no() }
  })
}
async function ask(skill, time) {
  if (!await wake()) return simple(skill > 8 ? 3 : 2)
  engine.worker.postMessage('setoption name Skill Level value ' + skill)
  engine.worker.postMessage('position fen ' + game.fen())
  const answer = new Promise((ok) => { engine.waiting = ok })
  engine.worker.postMessage('go movetime ' + time)
  return (await answer) ?? simple(2)
}
/** A small player for places without workers, such as a page opened with a double click: material and center, a few moves ahead */
function simple(depth) {
  const g = new Chess(game.fen())
  const worth = () => g.board().flat().reduce((s, p) => (p ? s + (p.color === g.turn() ? 1 : -1) * (VALUE[p.type] + (3.5 - Math.abs(FILES.indexOf(p.square[0]) - 3.5)) * 3 + (3.5 - Math.abs(p.square[1] - 4.5)) * 3) : s), 0)
  const look = (d, a, b) => { if (g.isCheckmate()) return -1e5 - d; if (g.isDraw()) return 0; if (!d) return worth(); for (const m of g.moves({ verbose: true }).sort((x, y) => (VALUE[y.captured] || 0) - (VALUE[x.captured] || 0))) { g.move(m); const v = -look(d - 1, -b, -a); g.undo(); if (v >= b) return b; if (v > a) a = v } return a }
  let top = null, a = -Infinity
  for (const m of g.moves({ verbose: true })) { g.move(m); const v = -look(depth - 1, -Infinity, -a) + Math.random() * 6; g.undo(); if (v > a) { a = v; top = m } }
  return top.from + top.to + (top.promotion || '')
}

/* ---------- the board ---------- */
const squares = () => { const all = []; for (let r = 8; r > 0; r--) for (const f of FILES) all.push(f + r); return turned ? all.reverse() : all }
function piece(p) {
  const set = pieces.value, box = document.createElement(set === 'classic' ? 'img' : 'span')
  box.className = `piece ${set} ${p.color}`
  if (set === 'classic') { box.src = `pieces/${p.color}${p.type}.svg`; box.alt = '' } else box.textContent = set === 'glyph' ? GLYPH[p.type] + '︎' : LETTER[lang]['pnbrqk'.indexOf(p.type)]
  return box
}
function draw(focus) {
  const last = game.history({ verbose: true }).at(-1), can = from ? game.moves({ square: from, verbose: true }).map((m) => m.to) : [], check = game.isCheck() && game.findPiece({ type: 'k', color: game.turn() })[0]
  board.className = 'squares ' + theme.value
  board.replaceChildren(...squares().map((s, i) => {
    const b = document.createElement('button'), p = game.get(s)
    b.type = 'button'; b.dataset.at = s
    b.className = ['cell', (FILES.indexOf(s[0]) + +s[1]) % 2 ? 'light' : 'dark', s === from && 'from', hints.checked && can.includes(s) && (p ? 'take' : 'to'), last && (last.from === s || last.to === s) && 'last', s === check && 'check', tip && (tip.from === s || tip.to === s) && 'tip'].filter(Boolean).join(' ')
    b.setAttribute('aria-label', `${s}: ${p ? LETTER[lang]['pnbrqk'.indexOf(p.type)] + ' ' + say(p.color === 'w' ? 'white' : 'black') : say('empty')}`)
    if (p) b.append(piece(p))
    if (coords.checked) { if (i % 8 === 0) b.append(mark('rank', s[1])); if (i > 55) b.append(mark('file', s[0])) }
    b.addEventListener('click', () => press(s))
    return b
  }))
  if (focus) board.querySelector(`[data-at=${focus}]`).focus()
  const list = game.history().map((m) => m.replace(/[NBRQK]/g, (x) => LETTER[lang]['PNBRQK'.indexOf(x)]))
  $('moves').textContent = list.map((m, i) => (i % 2 ? m : `${i / 2 + 1}. ${m}`)).join('  ')
  $('state').textContent = note = words()
  $('score').textContent = result('chess')
  $('undo').disabled = thinking || game.history().length < (me === 'w' ? 1 : 2); $('hint').disabled = thinking || game.isGameOver() || game.turn() !== me
}
const mark = (c, t) => { const s = document.createElement('small'); s.className = c; s.textContent = t; s.setAttribute('aria-hidden', 'true'); return s }
function words() {
  if (game.isCheckmate()) return `${say('mate')}. ${say(game.turn() === me ? 'youLose' : 'youWin')}`
  if (game.isDraw()) return `${say('draw')}. ${say(game.isStalemate() ? 'stale' : game.isThreefoldRepetition() ? 'third' : game.isInsufficientMaterial() ? 'few' : 'fifty')}`
  return (game.isCheck() ? say('check') + '. ' : '') + say(game.turn() === me ? 'youTurn' : 'thinking')
}
function press(s) {
  if (thinking || game.isGameOver() || game.turn() !== me) return
  const moves = from ? game.moves({ square: from, verbose: true }).filter((m) => m.to === s) : []
  if (moves.length > 1) return become(moves)
  if (moves.length) return move(moves[0])
  const p = game.get(s)
  from = p?.color === me && s !== from ? s : ''
  draw(s)
}
function become(moves) {   // a pawn that arrives chooses what it is
  const d = $('promote')
  $('choices').replaceChildren(...['q', 'r', 'b', 'n'].map((k) => { const b = document.createElement('button'); b.type = 'button'; b.append(piece({ type: k, color: me })); b.setAttribute('aria-label', LETTER[lang]['pnbrqk'.indexOf(k)]); b.addEventListener('click', () => { d.close(); move(moves.find((m) => m.promotion === k)) }); return b }))
  d.showModal()
}
function move(m) {
  game.move(m); from = ''; tip = null
  if (game.isGameOver() && !counted) { counted = true; result('chess', game.isCheckmate() ? (game.turn() === me ? 2 : 0) : 1) }
  draw(m.to)
  if (!game.isGameOver() && game.turn() !== me) answer()
}
async function answer() {
  const now = ++asked, [skill, time, blind] = LEVELS[level.value]
  thinking = true; draw()
  const some = game.moves({ verbose: true })
  const m = Math.random() < blind ? some[Math.floor(Math.random() * some.length)] : await ask(skill, time)
  if (blind) await wait(350)
  if (now !== asked) return
  thinking = false
  move(typeof m === 'string' ? { from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] } : m)
}
function fresh() {
  asked++; engine.worker?.postMessage('stop'); game = new Chess(); from = ''; tip = null; thinking = false; counted = false
  me = side.value === 'random' ? 'wb'[Math.floor(Math.random() * 2)] : side.value; turned = me === 'b'
  draw()
  if (me === 'b') answer()
}
const level = setting(form, 'chess-level', 'level', () => WORDS[lang].levels.map((w, i) => [String(i), `${i + 1}. ${w}`]), '1', () => {})
const side = setting(form, 'chess-side', 'colour', () => [['w', say('white')], ['b', say('black')], ['random', say('random')]], 'w', fresh)
const theme = setting(form, 'chess-board', 'board', () => ['wood', 'green', 'blue', 'grey', 'contrast'].map((k) => [k, say(k)]), 'wood', () => draw())
const pieces = setting(form, 'chess-pieces', 'pieces', () => ['classic', 'glyph', 'letters'].map((k) => [k, say(k)]), 'classic', () => draw())
const coords = tick(form, 'chess-coords', 'coords', true, () => draw()), hints = tick(form, 'chess-hints', 'hints', true, () => draw())
$('again').addEventListener('click', fresh)
$('flip').addEventListener('click', () => { turned = !turned; draw() })
$('undo').addEventListener('click', () => { game.undo(); if (game.turn() !== me) game.undo(); from = ''; tip = null; counted = game.isGameOver(); draw() })
$('hint').addEventListener('click', async () => { const now = asked; thinking = true; draw(); const m = await ask(20, 600); if (now !== asked) return; thinking = false; tip = { from: m.slice(0, 2), to: m.slice(2, 4) }; draw() })
$('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(game.pgn()); $('copy').textContent = say('copied'); await wait(1500) } catch { /* not allowed here */ } $('copy').textContent = say('copy') })
spoken.push(() => draw())
fresh()
wake()

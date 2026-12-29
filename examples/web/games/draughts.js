// Draughts with three sets of rules. A move is the list of squares it goes through and the men it takes.
const $ = (id) => document.getElementById(id), board = $('board'), form = $('settings')
const RULES = { english: { size: 8, rows: 3, back: false, fly: false, most: false, corner: 1 }, spanish: { size: 8, rows: 3, back: false, fly: true, most: true, corner: 1 }, international: { size: 10, rows: 4, back: true, fly: true, most: true, corner: 1 } }
let R, N, cells, turn, me, path, over, past, game = 0, quiet, thinking = false   // w, b men; W, B kings; white starts at the bottom and moves up
const colour = (p) => (p ? p.toLowerCase() : ''), foe = (c) => (c === 'w' ? 'b' : 'w'), inside = (r, c) => r >= 0 && c >= 0 && r < N && c < N, ALL = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
const forward = (p) => (p === 'w' ? -1 : 1), far = (p) => (p === 'w' ? 0 : N - 1), row = (i) => Math.floor(i / N), kingOf = (p) => p.toUpperCase()

function takes(c, i, p) {   // every way of capturing with the piece at i
  const out = [], king = p !== p.toLowerCase(), own = colour(p)
  const go = (at, squares, taken) => {
    let more = false
    for (const [dr, dc] of ALL) {
      if (!king && !R.back && dr !== forward(p)) continue
      let r = row(at) + dr, k = (at % N) + dc
      if (king && R.fly) while (inside(r, k) && !c[r * N + k]) { r += dr; k += dc }
      const j = r * N + k
      if (!inside(r, k) || !c[j] || colour(c[j]) === own || taken.includes(j)) continue
      let r2 = r + dr, k2 = k + dc
      while (inside(r2, k2) && !c[r2 * N + k2]) { more = true; go(r2 * N + k2, [...squares, r2 * N + k2], [...taken, j]); if (!(king && R.fly)) break; r2 += dr; k2 += dc }
    }
    if (!more && taken.length) out.push({ squares, taken })
  }
  c[i] = ''   // it leaves its place while it goes round
  go(i, [i], [])
  c[i] = p
  return out
}
function moves(c, who) {
  let all = []
  for (let i = 0; i < c.length; i++) if (colour(c[i]) === who) all.push(...takes(c, i, c[i]))
  if (all.length) { if (R.most) { const n = Math.max(...all.map((m) => m.taken.length)); all = all.filter((m) => m.taken.length === n) } return all }
  for (let i = 0; i < c.length; i++) {
    const p = c[i], king = p !== p.toLowerCase()
    if (colour(p) !== who) continue
    for (const [dr, dc] of ALL) {
      if (!king && dr !== forward(p)) continue
      let r = row(i) + dr, k = (i % N) + dc
      while (inside(r, k) && !c[r * N + k]) { all.push({ squares: [i, r * N + k], taken: [] }); if (!(king && R.fly)) break; r += dr; k += dc }
    }
  }
  return all
}
function make(c, m) { const n = [...c], p = n[m.squares[0]], to = m.squares.at(-1); n[m.squares[0]] = ''; m.taken.forEach((j) => { n[j] = '' }); n[to] = p === p.toLowerCase() && row(to) === far(p) ? kingOf(p) : p; return n }
function worth(c, who) { let s = 0; for (let i = 0; i < c.length; i++) { const p = c[i]; if (!p) continue; const v = p === p.toLowerCase() ? 100 + (p === 'w' ? N - 1 - row(i) : row(i)) * 3 + (i % N > 1 && i % N < N - 2 ? 2 : 0) : R.fly ? 330 : 170; s += colour(p) === who ? v : -v } return s }
function search(c, who, depth, a, b, until) {
  if (performance.now() > until) throw 0
  const all = moves(c, who)
  if (!all.length) return -1e5 - depth
  if (depth <= 0 && !all[0].taken.length) return worth(c, who)   // an exchange is looked at to its end
  for (const m of all) { const v = -search(make(c, m), foe(who), depth - 1, -b, -a, until); if (v >= b) return b; if (v > a) a = v }
  return a
}
function think(depth, time) {
  let list = moves(cells, turn).map((m) => ({ m, v: Math.random() })).sort((x, y) => y.v - x.v)
  if (list.length === 1) return list[0].m
  const until = performance.now() + time
  try { for (let d = 1; d <= depth; d++) { let a = -Infinity; const now = []; for (const x of list) { const v = -search(make(cells, x.m), foe(turn), d - 1, -Infinity, -a + 1, until); now.push({ m: x.m, v }); a = Math.max(a, v) } list = now.sort((x, y) => y.v - x.v) } } catch (e) { if (e !== 0) throw e }
  return list[0].m
}

const mine = () => rival.value === 'two' || turn === me
function draw(focus) {
  const all = over ? [] : moves(cells, turn), open = all.filter((m) => path.every((s, i) => m.squares[i] === s)), next = path.length ? open.map((m) => m.squares[path.length]) : [], starts = mine() && !path.length && !thinking ? all.map((m) => m.squares[0]) : [], last = past.at(-1)?.move
  const shown = path.length > 1 ? preview() : cells, order = [...cells.keys()]
  if (me === 'b' && rival.value !== 'two') order.reverse()
  board.className = 'squares ' + theme.value; board.style.setProperty('--n', N)
  board.replaceChildren(...order.map((i) => {
    const dark = (row(i) + (i % N)) % 2 === 1, p = shown[i], b = document.createElement(dark ? 'button' : 'div')
    b.className = ['cell', dark ? 'dark' : 'light', hints.checked && starts.includes(i) && 'can', path.at(-1) === i && 'from', hints.checked && next.includes(i) && 'to', last && (last.squares[0] === i || last.squares.at(-1) === i) && 'last'].filter(Boolean).join(' ')
    if (!dark) return b
    b.type = 'button'; b.dataset.at = i; b.setAttribute('aria-label', `${say('cell', Math.floor(i / 2) + 1)}: ${p ? say(colour(p) === 'w' ? 'white' : 'black') + (p === p.toUpperCase() ? ' ♛' : '') : say('empty')}`)
    if (p) { const s = document.createElement('span'); s.className = `man ${colour(p)} ${pieces.value}`; s.textContent = p === p.toUpperCase() ? '♛︎' : ''; b.append(s) }
    b.addEventListener('click', () => press(i))
    return b
  }))
  if (focus !== undefined) board.querySelector(`[data-at="${focus}"]`)?.focus()
  const name = (c) => say(c === 'w' ? 'white' : 'black')
  $('state').textContent = over ? (over === 'draw' ? say('draw') : rival.value === 'two' ? say('wins', name(over)) : say(over === me ? 'youWin' : 'youLose')) : rival.value === 'two' ? say('turn', name(turn)) : !mine() ? say('thinking') : all[0]?.taken.length ? say('must') : say('youTurn')
  $('score').textContent = rival.value === 'two' ? '' : result('draughts'); $('undo').disabled = thinking || !past.length; $('rule').textContent = say({ english: 'rEnglish', spanish: 'rSpanish', international: 'rInternational' }[rules.value])
}
function preview() { const c = [...cells], p = c[path[0]]; c[path[0]] = ''; c[path.at(-1)] = p; return c }
function press(i) {
  if (over || thinking || !mine()) return
  const all = moves(cells, turn), open = all.filter((m) => path.every((s, k) => m.squares[k] === s) && m.squares[path.length] === i)
  if (path.length && open.length) { path.push(i); const done = open.find((m) => m.squares.length === path.length); return done ? play(done) : draw(i) }
  path = all.some((m) => m.squares[0] === i) && path[0] !== i ? [i] : []
  draw(i)
}
async function play(m) {
  past.push({ cells, turn, move: m, quiet }); const p = cells[m.squares[0]]
  quiet = m.taken.length || p === p.toLowerCase() ? 0 : quiet + 1
  cells = make(cells, m); turn = foe(turn); path = []
  over = !moves(cells, turn).length ? foe(turn) : quiet >= 50 ? 'draw' : ''
  if (over && rival.value !== 'two') result('draughts', over === 'draw' ? 1 : over === me ? 0 : 2)
  draw(m.squares.at(-1))
  if (!over && !mine()) answer()
}
async function answer() {
  const now = game; thinking = true; draw(); await wait(350)
  if (now !== game) return
  const [depth, time, blind] = { easy: [1, 200, 0.4], medium: [4, 500, 0], hard: [12, 1500, 0] }[rival.value], all = moves(cells, turn)
  const m = Math.random() < blind ? all[Math.floor(Math.random() * all.length)] : think(depth, time)
  thinking = false; play(m)
}
function fresh() {
  game++; R = RULES[rules.value]; N = R.size; cells = Array(N * N).fill(''); past = []; path = []; over = ''; quiet = 0; thinking = false; turn = rules.value === 'english' ? 'b' : 'w'; me = side.value
  for (let i = 0; i < N * N; i++) if ((row(i) + (i % N)) % 2) cells[i] = row(i) < R.rows ? 'b' : row(i) >= N - R.rows ? 'w' : ''
  side.disabled = rival.value === 'two'; draw(); if (!mine()) answer()
}
const rival = setting(form, 'draughts-rival', 'opponent', () => [['easy', say('easy')], ['medium', say('medium')], ['hard', say('hard')], ['two', say('two')]], 'medium', fresh)
const rules = setting(form, 'draughts-rules', 'rules', () => ['english', 'spanish', 'international'].map((k) => [k, say(k)]), 'spanish', fresh)
const side = setting(form, 'draughts-side', 'colour', () => [['w', say('white')], ['b', say('black')]], 'w', fresh)
const theme = setting(form, 'draughts-board', 'board', () => ['wood', 'green', 'blue', 'grey', 'contrast'].map((k) => [k, say(k)]), 'wood', () => draw())
const pieces = setting(form, 'draughts-pieces', 'pieces', () => ['crown', 'flat'].map((k) => [k, say(k)]), 'crown', () => draw())
const hints = tick(form, 'draughts-hints', 'hints', true, () => draw())
$('again').addEventListener('click', fresh)
$('undo').addEventListener('click', () => { do { const p = past.pop(); cells = p.cells; turn = p.turn; quiet = p.quiet } while (past.length && !mine()); over = ''; path = []; draw(); if (!mine()) answer() })
spoken.push(() => draw())
fresh()

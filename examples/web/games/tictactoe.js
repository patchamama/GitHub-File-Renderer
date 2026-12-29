// Tic-tac-toe. The hard level looks at every continuation, so it never loses.
const board = document.getElementById('board'), state = document.getElementById('state'), score = document.getElementById('score'), form = document.getElementById('settings')
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
let cells = [], turn = 'X', over = false, me = 'X', game = 0
const rival = setting(form, 'ttt-rival', 'opponent', () => [['easy', say('easy')], ['medium', say('medium')], ['hard', say('hard')], ['two', say('two')]], 'medium', fresh)
const side = setting(form, 'ttt-side', 'first', () => [['X', say('start') + ' (X)'], ['O', say('second') + ' (O)']], 'X', fresh)
const line = (c) => LINES.find(([a, b, d]) => c[a] && c[a] === c[b] && c[a] === c[d])
const free = (c) => c.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0)
const other = (p) => (p === 'X' ? 'O' : 'X')

function best(c, p) {   // what p can reach: 1 wins, 0 draws, -1 loses; sooner is better
  const w = line(c)
  if (w) return { value: -10 + (9 - free(c).length) * 0.1 }
  const f = free(c)
  if (!f.length) return { value: 0 }
  let top = { value: -Infinity }
  for (const i of f) { c[i] = p; const v = -best(c, other(p)).value; c[i] = ''; if (v > top.value || (v === top.value && Math.random() < 0.4)) top = { value: v, move: i } }
  return top
}
function draw(focus) {
  const w = line(cells)
  board.replaceChildren(...cells.map((v, i) => {
    const b = document.createElement('button')
    b.type = 'button'; b.textContent = v; b.className = v + (w?.includes(i) ? ' won' : ''); b.disabled = over || !!v || (rival.value !== 'two' && turn !== me)
    b.setAttribute('aria-label', `${say('cell', i + 1)}: ${v || say('empty')}`)
    b.addEventListener('click', () => play(i))
    return b
  }))
  if (focus !== undefined) (board.children[focus].disabled ? board.querySelector('button:enabled') : board.children[focus])?.focus()
  state.textContent = w ? (rival.value === 'two' ? say('wins', cells[w[0]]) : say(cells[w[0]] === me ? 'youWin' : 'youLose')) : over ? say('draw') : rival.value === 'two' ? say('turn', turn) : say(turn === me ? 'youTurn' : 'thinking')
  score.textContent = rival.value === 'two' ? '' : result('ttt')
}
async function play(i) {
  cells[i] = turn
  const w = line(cells)
  over = !!w || !free(cells).length
  if (over && rival.value !== 'two') result('ttt', w ? (turn === me ? 0 : 2) : 1)
  turn = other(turn)
  draw(i)
  if (!over && rival.value !== 'two' && turn !== me) await answer()
}
async function answer() {
  const now = game
  await wait(450)
  if (now !== game) return
  const f = free(cells), blind = { easy: 0.75, medium: 0.25, hard: 0 }[rival.value]
  play(Math.random() < blind ? f[Math.floor(Math.random() * f.length)] : best([...cells], turn).move)
}
function fresh() { game++; cells = Array(9).fill(''); turn = 'X'; over = false; me = side.value; side.disabled = rival.value === 'two'; draw(); if (rival.value !== 'two' && turn !== me) answer() }
document.getElementById('again').addEventListener('click', fresh)
spoken.push(() => draw())
fresh()

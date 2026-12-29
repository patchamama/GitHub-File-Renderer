const $ = (id) => document.getElementById(id)

let time = 'morning'
function view() {
  if (!$('view')) return
  $('view').src = `pictures/${time}.svg`
  $('caption').textContent = $('view').alt = say(time)
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === time)))
}
$('times')?.addEventListener('click', (e) => { if (e.target.dataset.view) { time = e.target.dataset.view; view() } })
spoken.push(view)

const note = $('note')
if (note) {
  note.value = localStorage.getItem('note') ?? ''
  note.addEventListener('input', () => { localStorage.setItem('note', note.value); $('saved').textContent = say('kept') })
}

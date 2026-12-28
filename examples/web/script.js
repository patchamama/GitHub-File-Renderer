const $ = (id) => document.getElementById(id)

$('menu').addEventListener('click', () => {
  $('menu').setAttribute('aria-expanded', String($('nav').classList.toggle('open')))
})

$('times')?.addEventListener('click', (e) => {
  const name = e.target.dataset.view
  if (!name) return
  $('view').src = `pictures/${name}.svg`
  $('view').alt = `Mountains: ${name}`
  $('caption').textContent = e.target.textContent
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b === e.target)))
})

const note = $('note')
if (note) {
  note.value = localStorage.getItem('note') ?? ''
  note.addEventListener('input', () => { localStorage.setItem('note', note.value); $('saved').textContent = 'Kept on this device.' })
}

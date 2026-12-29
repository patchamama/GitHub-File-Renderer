// What a device can give to a page. Nothing leaves this page.
const $ = (id) => document.getElementById(id)
const no = (id, e) => { $(id + 'Out').textContent = say(e?.name === 'NotAllowedError' || e?.code === 1 ? 'refused' : 'none') }

/* mouse: only its own events, as pages from before phones had it */
const pad = $('pad'), ball = $('ball'), at = { x: 30, y: 60, size: 44 }
let grip = null
const put = () => { ball.style.transform = `translate(${at.x}px, ${at.y}px)`; ball.style.width = ball.style.height = at.size + 'px' }
const inside = () => { const a = ball.getBoundingClientRect(), b = $('ring').getBoundingClientRect(); return Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2) < b.width / 2 }
ball.addEventListener('mousedown', (e) => { e.preventDefault(); grip = { x: e.clientX - at.x, y: e.clientY - at.y }; ball.className = 'held' })
window.addEventListener('mousemove', (e) => {
  if (grip) { at.x = Math.max(0, Math.min(pad.clientWidth - at.size, e.clientX - grip.x)); at.y = Math.max(0, Math.min(pad.clientHeight - at.size, e.clientY - grip.y)); put() }
  $('mouseOut').textContent = `${Math.round(e.clientX)}, ${Math.round(e.clientY)}` + (grip ? ' ●' : '')
})
window.addEventListener('mouseup', () => { if (!grip) return; grip = null; ball.className = ''; if (inside()) $('mouseOut').textContent = say('inRing') })
pad.addEventListener('wheel', (e) => { e.preventDefault(); at.size = Math.max(24, Math.min(90, at.size - Math.sign(e.deltaY) * 4)); put() }, { passive: false })
pad.addEventListener('contextmenu', (e) => { e.preventDefault(); ball.style.background = `hsl(${Math.random() * 360} 80% 55%)` })
put()

const held = new Set()
window.addEventListener('keydown', (e) => { held.add(e.code); $('keyOut').textContent = [...held].join(' + '); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault() })
window.addEventListener('keyup', (e) => { held.delete(e.code) })

/* movement and compass; an iPhone asks first */
const allow = async (C) => { if (!C) throw 0; if (C.requestPermission && (await C.requestPermission()) !== 'granted') throw { name: 'NotAllowedError' } }
$('motion').addEventListener('click', async () => {
  try { await allow(window.DeviceMotionEvent) } catch (e) { return no('motion', e) }
  let seen = false
  window.addEventListener('devicemotion', (e) => {
    const g = e.accelerationIncludingGravity
    if (g?.x == null) return
    seen = true
    $('level').firstElementChild.style.transform = `translate(${Math.max(-1, Math.min(1, -g.x / 9.8)) * 60}px, ${Math.max(-1, Math.min(1, g.y / 9.8)) * 60}px)`
    $('motionOut').textContent = [g.x, g.y, g.z].map((v) => v.toFixed(1)).join(' · ') + ' m/s²'
  })
  setTimeout(() => seen || no('motion'), 1500)
})
$('compass').addEventListener('click', async () => {
  try { await allow(window.DeviceOrientationEvent) } catch (e) { return no('compass', e) }
  let seen = false
  const turn = (e) => {
    const north = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null)
    if (north == null) return
    seen = true
    const a = (north + (screen.orientation?.angle ?? 0)) % 360
    $('needle').style.transform = `rotate(${-a}deg)`
    $('compassOut').textContent = say('north', Math.round((360 - a) % 360))
  }
  window.addEventListener('deviceorientationabsolute', turn)
  window.addEventListener('deviceorientation', turn)
  setTimeout(() => seen || no('compass'), 1500)
})

let watch = null
$('where').addEventListener('click', () => {
  if (!navigator.geolocation) return no('where')
  if (watch !== null) { navigator.geolocation.clearWatch(watch); watch = null; $('where').textContent = say('start'); return }
  watch = navigator.geolocation.watchPosition(({ coords: c }) => { $('whereOut').textContent = `${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)} (${say('within', Math.round(c.accuracy))})` }, (e) => no('where', e), { enableHighAccuracy: true })
  $('where').textContent = say('stop')
})
$('camera').addEventListener('click', async () => {
  const film = $('film')
  if (film.srcObject) { film.srcObject.getTracks().forEach((t) => t.stop()); film.srcObject = null; film.hidden = true; $('camera').textContent = say('start'); return }
  try { film.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); film.hidden = false; await film.play(); $('camera').textContent = say('stop') } catch (e) { no('camera', e) }
})
$('bluetooth').addEventListener('click', async () => {
  if (!navigator.bluetooth) return no('bluetooth')
  try {
    const d = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: ['battery_service', 0x180a].map((x) => (x === 'battery_service' ? 0x180f : x)) })
    $('bluetoothOut').textContent = d.name || d.id
    const gatt = await d.gatt.connect(), list = await gatt.getPrimaryServices()
    $('bluetoothOut').textContent = `${d.name || d.id}: ${list.map((s) => s.uuid.slice(4, 8)).join(', ')}`
    try { const level = await (await gatt.getPrimaryService(0x180f)).getCharacteristic(0x2a19); $('bluetoothOut').textContent += ` · 🔋 ${(await level.readValue()).getUint8(0)} %` } catch { /* it does not tell */ }
  } catch (e) { if (e.name !== 'NotFoundError') no('bluetooth', e) }
})
const size = () => { $('screenOut').textContent = `${innerWidth} × ${innerHeight} · ${devicePixelRatio.toFixed(2).replace(/\.?0+$/, '')}×` }
window.addEventListener('resize', size)
size()

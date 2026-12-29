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
/* Bluetooth: it always says what happened. Only devices with Bluetooth LE that announce themselves can be found */
const NAMES = { 0x1800: 'nameless', 0x1801: 'nameless', 0x180f: 'battery', 0x180a: 'about', 0x180d: 'heart', 0x181a: 'air', 0x1809: 'heat', 0x1816: 'cycling', 0x1818: 'cycling', 0x1812: 'keys', 0x1826: 'fitness' }, FULL = (n) => `0000${n.toString(16)}-0000-1000-8000-00805f9b34fb`
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), HERE = 'https://patchamama.github.io/GitHub-File-Renderer/examples/web/devices.html'
let near = null
const tell = (k, ...a) => { $('bluetoothOut').textContent = say(k, ...a) }
function noBluetooth() {   // why, and what can be done
  $('bluetooth').hidden = true
  spoken.push(() => tell(apple ? 'btApple' : 'btBrowser'))
  tell(apple ? 'btApple' : 'btBrowser')
  $('bluetoothHelp').hidden = !apple
}
$('copyHere').addEventListener('click', async () => { try { await navigator.clipboard.writeText(HERE); $('copyHere').textContent = say('copied') } catch { $('bluetoothOut').textContent = HERE } })
if (!navigator.bluetooth) noBluetooth()
$('bluetooth').addEventListener('click', async () => {
  if (near?.gatt.connected) { near.gatt.disconnect(); return }
  $('found').replaceChildren()
  if (navigator.bluetooth.getAvailability && !(await navigator.bluetooth.getAvailability().catch(() => true))) return tell('btOff')
  try { near = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: Object.keys(NAMES).map(Number) }) } catch (e) { return e.name === 'NotFoundError' ? tell(/adapter|turned off|no bluetooth/i.test(e.message) ? 'btOff' : 'btNobody') : e.name === 'NotAllowedError' ? tell('refused') : tell('btFail', e.message) }
  const name = near.name || near.id
  tell('btGoing', name)
  near.addEventListener('gattserverdisconnected', () => { $('bluetooth').textContent = say('pick'); tell('btGone', name) }, { once: true })
  try {
    const gatt = await near.gatt.connect()
    $('bluetooth').textContent = say('stop')
    const list = await gatt.getPrimaryServices().catch(() => [])
    tell(list.length ? 'btOpen' : 'btEmpty', name)
    for (const s of list) await show(s)
  } catch (e) { tell('btFail', e.message) }
})
const bytes = (v) => [...new Uint8Array(v.buffer, v.byteOffset, v.byteLength)]
/** A part of the device: what it can read is read, and what it announces is followed */
async function show(s) {
  const n = parseInt(s.uuid.slice(4, 8), 16), li = document.createElement('li'), b = document.createElement('b'), out = document.createElement('span')
  b.textContent = s.uuid === FULL(n) && NAMES[n] && NAMES[n] !== 'nameless' ? say(NAMES[n]) : s.uuid.slice(4, 8).toUpperCase()
  li.append(b, ' ', out); $('found').append(li)
  const write = (c, v) => { const a = bytes(v), k = c.uuid.slice(4, 8); out.textContent = k === '2a19' ? `${a[0]} %` : k === '2a37' ? `♥ ${a[0] & 1 ? a[1] + 256 * a[2] : a[1]}` : k === '2a6e' ? `${v.getInt16(0, true) / 100} °C` : a.length && a.every((x) => x > 31 && x < 127) ? String.fromCharCode(...a) : a.map((x) => x.toString(16).padStart(2, '0')).join(' ') }
  for (const c of await s.getCharacteristics().catch(() => [])) {
    if (c.properties.notify) { c.addEventListener('characteristicvaluechanged', () => write(c, c.value)); await c.startNotifications().catch(() => {}) }
    if (c.properties.read) await c.readValue().then((v) => write(c, v)).catch(() => {})
  }
}
const size = () => { $('screenOut').textContent = `${innerWidth} × ${innerHeight} · ${devicePixelRatio.toFixed(2).replace(/\.?0+$/, '')}×` }
window.addEventListener('resize', size)
size()

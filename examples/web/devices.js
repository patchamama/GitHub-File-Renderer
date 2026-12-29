// What a device can give to a page. Nothing leaves this page.
const $ = (id) => document.getElementById(id)
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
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
/* camera: the one behind, the one in front, or any other by its name */
const film = $('film')
let side = 'environment', asked = 0
const dark = () => { film.srcObject?.getTracks().forEach((t) => t.stop()); film.srcObject = null }
const shut = () => { asked++; dark(); film.hidden = $('lens').hidden = true; $('camera').textContent = say('start'); $('cameraOut').textContent = '' }
async function see(video) {
  const n = ++asked
  dark()   // many phones cannot have two cameras open at once
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video })
    if (n !== asked) return s.getTracks().forEach((t) => t.stop())
    film.srcObject = s; film.hidden = $('lens').hidden = false; await film.play()
    const track = s.getVideoTracks()[0], set = track.getSettings(), all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput')
    side = set.facingMode || side
    film.classList.toggle('mirror', side === 'user')
    $('eyes').replaceChildren(...all.map((d, k) => new Option(d.label || `${say('camera')} ${k + 1}`, d.deviceId, false, d.deviceId === set.deviceId)))
    $('eyes').hidden = all.length < 2
    $('torch').hidden = !track.getCapabilities?.().torch
    $('torch').onclick = () => { const on = $('torch').getAttribute('aria-pressed') !== 'true'; track.applyConstraints({ advanced: [{ torch: on }] }).then(() => $('torch').setAttribute('aria-pressed', String(on)), () => {}) }
    $('torch').setAttribute('aria-pressed', 'false')
    $('camera').textContent = say('stop')
    $('cameraOut').textContent = [say(side === 'user' ? 'front' : 'back'), `${film.videoWidth} × ${film.videoHeight}`, set.frameRate && `${Math.round(set.frameRate)} fps`].filter(Boolean).join(' · ')
  } catch (e) { if (n === asked) { shut(); no('camera', e) } }
}
$('camera').addEventListener('click', () => film.srcObject ? shut() : see({ facingMode: side }))
$('turn').addEventListener('click', () => { side = side === 'user' ? 'environment' : 'user'; see({ facingMode: side }) })
$('eyes').addEventListener('change', (e) => { side = ''; see({ deviceId: { exact: e.target.value } }) })

let ear = null
$('sound').addEventListener('click', async () => {
  if (ear) { ear.stream.getTracks().forEach((t) => t.stop()); ear.context.close(); ear = null; $('sound').textContent = say('start'); return }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), context = new AudioContext(), a = context.createAnalyser(), wave = new Float32Array(a.fftSize)
    context.createMediaStreamSource(stream).connect(a); context.resume(); ear = { stream, context }; $('sound').textContent = say('stop')
    const mine = ear, hear = () => { if (ear !== mine) return; a.getFloatTimeDomainData(wave); const db = 20 * Math.log10(Math.sqrt(wave.reduce((n, x) => n + x * x, 0) / wave.length) || 1e-5); $('loud').value = Math.max(0, 100 + db); $('soundOut').textContent = `${db.toFixed(0)} dBFS`; setTimeout(hear, 120) }
    hear()
  } catch (e) { no('sound', e) }
})

/* infrared: only some Android phones have a lamp for remote controls, and only the Android app reaches it */
const native = window.Phone?.sensors ? window.Phone : null
const infra = () => { const r = native ? native.infrared() : ''; $('infrared').hidden = !r; $('infraredOut').textContent = r ? say('irHas', r) : say(native ? 'irNone' : 'irWeb') }
spoken.push(infra); infra()
$('infrared').addEventListener('click', () => { $('infraredOut').textContent = say(native.flash() ? 'irSent' : 'irNone') })

/* every sensor: those a browser gives, and in the Android app all those of the phone */
const UNIT = { accelerometer: 'm/s²', linear: 'm/s²', gravity: 'm/s²', gyroscope: 'rad/s', magnetometer: 'µT', light: 'lx', pressure: 'hPa', temperature: '°C', batteryHeat: '°C', humidity: '%', proximity: 'cm', heart: '1/min', hinge: '°' }
let rows = new Map(), off = []
const number = (v) => typeof v === 'number' ? String(+v.toFixed(Math.abs(v) < 10 ? 3 : 1)) : String(v)
/** A line of the table: its name (a word of ours or the one of the phone), where it comes from, and its last values */
function line(key, name, about, values, unit) {
  let r = rows.get(key)
  if (!r) {
    const tr = document.createElement('tr'), th = document.createElement('th'), small = document.createElement('small'), td = document.createElement('td')
    th.scope = 'row'; small.textContent = about || ''; tr.append(th, td); $('table').tBodies[0].append(tr)
    r = { name: () => { th.replaceChildren(WORDS[lang][name] ? say(name) : name, small) }, td }
    r.name(); rows.set(key, r)
  }
  r.td.textContent = values ? values.map(number).join(' · ') + (unit ? ' ' + unit : '') : say('waiting')
}
spoken.push(() => rows.forEach((r) => r.name()))
const follow = (target, type, f) => { target.addEventListener(type, f); off.push(() => target.removeEventListener(type, f)) }
const xyz = (v) => [v.x, v.y, v.z]
async function browserSensors() {
  for (const [C, name, read] of [['Accelerometer', 'accelerometer', xyz], ['LinearAccelerationSensor', 'linear', xyz], ['GravitySensor', 'gravity', xyz], ['Gyroscope', 'gyroscope', xyz], ['Magnetometer', 'magnetometer', xyz], ['AmbientLightSensor', 'light', (s) => [s.illuminance]], ['AbsoluteOrientationSensor', 'turnNorth', (s) => s.quaternion], ['RelativeOrientationSensor', 'rotation', (s) => s.quaternion]]) {
    if (!window[C]) continue
    try {
      const s = new window[C]({ frequency: 5 }), key = 'web ' + C
      s.addEventListener('reading', () => line(key, name, C, read(s), UNIT[name]))
      s.addEventListener('error', () => { /* it is not in this device, or not allowed */ })
      s.start(); off.push(() => s.stop())
    } catch { /* the page may not use it */ }
  }
  follow(window, 'devicemotion', (e) => {
    const g = e.accelerationIncludingGravity, a = e.acceleration, r = e.rotationRate
    if (g?.x != null) line('motion', 'accelerometer', 'devicemotion', xyz(g), 'm/s²')
    if (a?.x != null) line('free', 'linear', 'devicemotion', xyz(a), 'm/s²')
    if (r?.alpha != null) line('rate', 'gyroscope', 'devicemotion', [r.alpha, r.beta, r.gamma], '°/s')
  })
  follow(window, 'deviceorientation', (e) => { if (e.alpha != null) line('turn', 'rotation', 'deviceorientation', [e.alpha, e.beta, e.gamma], '°'); if (e.webkitCompassHeading != null) line('north', 'compass', 'webkitCompassHeading', [e.webkitCompassHeading], '°') })
  const b = await navigator.getBattery?.().catch(() => null)
  if (b) { const put = () => line('battery', 'battery', 'getBattery', [Math.round(b.level * 100) + ' %', say(b.charging ? 'charging' : 'notCharging')]); put(); follow(b, 'levelchange', put); follow(b, 'chargingchange', put) }
}
function deviceFacts() {
  const touch = (e) => line('touch', 'touch', 'pointer', [e.pointerType, `${Math.round(e.clientX)}, ${Math.round(e.clientY)}`, `${say('force')} ${number(e.pressure)}`, `${say('tilt')} ${e.tiltX || 0}°, ${e.tiltY || 0}°`])
  follow(window, 'pointermove', touch); follow(window, 'pointerdown', touch)
  const turned = () => line('screen', 'screen', 'screen', [`${screen.width} × ${screen.height}`, `${screen.orientation?.angle ?? 0}°`]); turned(); follow(window, 'resize', turned)
  const c = navigator.connection, net = () => line('net', 'network', 'navigator.connection', [say(navigator.onLine ? 'online' : 'offline'), c?.type, c?.effectiveType, c?.downlink && `${c.downlink} Mbit/s`].filter(Boolean)); net(); if (c) follow(c, 'change', net); follow(window, 'online', net); follow(window, 'offline', net)
  line('chip', 'processor', 'navigator', [`${navigator.hardwareConcurrency || '?'} ${say('cores')}`, navigator.deviceMemory && `≥ ${navigator.deviceMemory} GB`].filter(Boolean))
}
/** What the program for Android tells: all the sensors at first, and then those that have changed */
window.__sensors = (l) => { if (!off.length) return; l.forEach((s) => line('phone ' + s.id, s.kind || s.name, s.kind ? s.name : s.vendor, s.lacks ? [say('refused')] : s.values, UNIT[s.kind])) }
const rest = () => { off.forEach((f) => f()); off = []; $('sensors').textContent = say('start') }
$('sensors').addEventListener('click', async () => {
  if (off.length) return rest()
  rows = new Map(); $('table').tBodies[0].replaceChildren(); $('table').hidden = false; $('sensors').textContent = say('stop')
  off.push(() => {})
  const ask = Promise.all([window.DeviceMotionEvent, window.DeviceOrientationEvent].map((C) => allow(C).catch(() => {})))   // an iPhone answers only right after the touch
  if (native) { native.sensors(true); off.push(() => native.sensors(false)) }
  $('sensorsOut').textContent = say(native ? 'fromPhone' : apple ? 'fromApple' : /Android/.test(navigator.userAgent) ? 'fromAndroid' : 'fromBrowser')
  deviceFacts()
  await ask
  if (off.length && !native) await browserSensors()
})
spoken.push(() => { if (off.length) $('sensors').textContent = say('stop') })
window.addEventListener('pagehide', () => { rest(); if (film.srcObject) shut() })
/* Bluetooth: it always says what happened. Only devices with Bluetooth LE that announce themselves can be found */
const NAMES = { 0x1800: 'nameless', 0x1801: 'nameless', 0x180f: 'battery', 0x180a: 'about', 0x180d: 'heart', 0x181a: 'air', 0x1809: 'heat', 0x1816: 'cycling', 0x1818: 'cycling', 0x1812: 'keys', 0x1826: 'fitness' }, FULL = (n) => `0000${n.toString(16)}-0000-1000-8000-00805f9b34fb`
const HERE = 'https://patchamama.github.io/GitHub-File-Renderer/examples/web/devices.html'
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

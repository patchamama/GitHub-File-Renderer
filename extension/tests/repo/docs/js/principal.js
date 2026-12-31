import { suma } from './sub/suma.js'
import * as d from "./sub/suma.js";
const r = window.r = { suma: suma(1, 2), veces: localStorage.length, meta: import.meta.url }
localStorage.setItem('n', String(+(localStorage.getItem('n') || 0) + 1)); r.n = localStorage.n
r.datos = await (await fetch('datos.json')).json(); r.no = (await fetch('no.json')).status
r.xhr = await new Promise((ok) => { const x = new XMLHttpRequest(); x.open('GET', '/docs/datos.json'); x.responseType = 'json'; x.onload = () => ok(x.response); x.send() })
r.din = (await import('./sub/suma.js')).suma(2, 2)
const i = new Image(); r.nueva = await new Promise((ok) => { i.onload = () => ok(i.naturalWidth); i.onerror = () => ok('mal'); i.src = 'img.png' }); r.src = i.src
document.body.insertAdjacentHTML('beforeend', '<img id="puesta" src="img.png" style="position:fixed;top:0">')
r.sesion = await fetch('https://github.com/').then((x) => x.text()).then(() => 'LEE GITHUB', () => 'no puede')
try { r.padre = String(parent.document) } catch { r.padre = 'aislada' }
r.fin = 1; r.css = getComputedStyle(document.querySelector('h1')).color; r.cdn = window.clasico; top.postMessage({ prueba: r }, '*')

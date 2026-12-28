/* The page that asks which app to open is one for all the hosts: desktop/web/connect.* is copied here to public/app/ (the web app). */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const from = new URL('../desktop/web/', import.meta.url), to = new URL('../public/app/', import.meta.url)
mkdirSync(to, { recursive: true })
const page = readFileSync(new URL('connect.html', from), 'utf8')
  .replace('<link rel="icon" href="data:,">', '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">\n<meta name="theme-color" content="#14171c"><meta name="apple-mobile-web-app-capable" content="yes">')
  .replace('<script src="connect.js"></script>', '<script src="core.js"></script><script src="host.js"></script><script src="connect.js"></script>')
writeFileSync(new URL('index.html', to), page)
for (const f of ['connect.js', 'qr-read.js', 'qr-write.js']) copyFileSync(new URL(f, from), new URL(f, to))
for (const f of ['marked.js', 'purify.js']) copyFileSync(new URL('vendor/' + f, from), new URL(f, to))

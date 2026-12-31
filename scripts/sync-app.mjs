/* The page of the apps and the Markdown reader are one for all the hosts: desktop/web/ is copied here to public/app/ (the web app). */
import { copyFileSync, cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const from = new URL('../desktop/web/', import.meta.url), to = new URL('../public/app/', import.meta.url)
mkdirSync(new URL('vendor/', to), { recursive: true })
const page = readFileSync(new URL('connect.html', from), 'utf8')
  .replace('<link rel="icon" href="icon.svg">', '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.svg"><link rel="apple-touch-icon" href="icon-192.png">\n<meta name="theme-color" content="#5046e5"><meta name="apple-mobile-web-app-capable" content="yes">')
  .replace('<script src="words.js"></script>', '<script src="core.js"></script><script src="host.js"></script><script src="words.js"></script>')
writeFileSync(new URL('index.html', to), page)
const had = (() => { try { return JSON.parse(readFileSync(new URL('version.json', to), 'utf8')) } catch { return {} } })()
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')), worker = new URL('sw.js', to)
// android: the last version that changed mobile/android, the only reason to ask for a new package
writeFileSync(new URL('version.json', to), JSON.stringify({ version, date: had.version === version && had.date ? had.date : new Date().toISOString().slice(0, 10), android: '2.7.0' }) + '\n')
writeFileSync(worker, readFileSync(worker, 'utf8').replace(/VERSION = '[^']*'/, `VERSION = '${version}'`))   // another version, another worker
for (const f of ['connect.js', 'connect.css', 'look.js', 'words.js', 'keys.js', 'pad.js', 'view.html', 'frame.html', 'view.js', 'papers.js', 'view.css', 'icon.svg', 'qr-read.js', 'qr-write.js', 'vendor/marked.js', 'vendor/purify.js', 'vendor/highlight.js', 'vendor/mermaid.js', 'vendor/jszip.js', 'vendor/docx.js', 'vendor/pdf.mjs', 'vendor/pdf.worker.mjs']) copyFileSync(new URL(f, from), new URL(f, to))
// The example website is also published as it is, for browsers that open pages by themselves
cpSync(new URL('../examples/web/', import.meta.url), new URL('../public/examples/web/', import.meta.url), { recursive: true })

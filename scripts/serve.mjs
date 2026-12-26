/** Loopback-only static server. No runtime dependencies or network access. */
import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  process.argv.includes('--test') ? '../.tmp/check' : '../dist',
)
const port = Number(process.env.ECNU_PORT || 5188)
const address = 'http://127.0.0.1:' + port + '/'
const mime = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.geojson': 'application/geo+json',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ktx2': 'image/ktx2',
  '.gz': 'application/gzip',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.woff2': 'font/woff2',
}
function show() {
  if (process.argv.includes('--open') && process.platform === 'win32')
    spawn('explorer.exe', [address], { detached: true, windowsHide: true, stdio: 'ignore' }).unref()
}
const server = createServer((req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method || '')) {
      res.writeHead(405)
      return res.end()
    }
    const route = decodeURIComponent(new URL(req.url, address).pathname)
    const file = path.resolve(root, '.' + (route.endsWith('/') ? route + 'index.html' : route))
    if (!file.startsWith(root + path.sep) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404)
      return res.end('Not found')
    }
    const size = statSync(file).size
    const headers = {
      'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
      'Content-Length': size,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    }
    res.writeHead(200, headers)
    if (req.method === 'HEAD') return res.end()
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  } catch {
    res.writeHead(400)
    res.end('Bad request')
  }
})
server.on('error', async e => {
  if (e.code === 'EADDRINUSE') {
    try {
      const r = await fetch(address)
      if ((await r.text()).includes('ECNU Virtual Campus')) {
        console.log('Already running at ' + address)
        show()
        return
      }
    } catch {}
  }
  console.error(e.message)
  process.exitCode = 1
})
if (!existsSync(path.join(root, 'index.html'))) throw Error('Missing dist/index.html. Build first.')
server.listen(port, '127.0.0.1', () => {
  console.log('ECNU Virtual Campus  ' + address + '  [Ctrl+C to stop]')
  show()
})

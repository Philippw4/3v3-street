// Strict subpath mount: a bad asset URL must get 404, never an SPA fallback.
import process from 'node:process'
import { URL } from 'node:url'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
const types = {
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.md': 'text/plain',
  '.txt': 'text/plain',
}
createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://127.0.0.1')
  const path = pathname.replace(/^\/3v3-street\//, '') || 'index.html'
  if (/^([\w-]+\/)*[\w.-]+$/.test(path) && types[extname(path)]) {
    const body = await readFile((process.env.E2E_DIST ?? 'dist') + '/' + path).catch(() => null)
    if (body) {
      res.writeHead(200, { 'Content-Type': types[extname(path)] })
      res.end(body)
      return
    }
  }
  res.writeHead(404)
  res.end()
}).listen(4175, '127.0.0.1')

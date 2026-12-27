import { media } from './local-media.js'
import express from 'express'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { api } from './api.js'
import { openPostgres } from './postgres.js'

if (existsSync('.env')) process.loadEnvFile()
const dev = process.argv.includes('--dev')
if (!dev && !(process.env.ADMIN_API_KEY?.length >= 32))
  throw Error('Set ADMIN_API_KEY with npm run setup or a secret manager first.')
const db = await openPostgres(process.env.DATABASE_URL)
const app = express()
app.disable('x-powered-by')
if (Number(process.env.TRUST_PROXY_HOPS) > 0)
  app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS))
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff')
  res.set('Referrer-Policy', 'same-origin')
  if (!dev)
    res.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    )
  next()
})
app.use('/api', async (req, res) => {
  const input = new Request('http://localhost' + req.originalUrl, {
    method: req.method,
    headers: req.headers,
    ...(['GET', 'HEAD'].includes(req.method)
      ? {}
      : { body: req, duplex: 'half' }),
  })
  const response = await api(input, {
    db,
    ip: req.ip,
    media,
    adminKey: process.env.ADMIN_API_KEY,
  })
  res
    .status(response.status)
    .set(Object.fromEntries(response.headers))
    .send(Buffer.from(await response.arrayBuffer()))
})
if (dev) {
  const { createServer } = await import('vite')
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'spa',
  })
  app.use(vite.middlewares)
} else {
  app.use(express.static('dist/client', { index: false }))
  app.get('/{*path}', (req, res) =>
    res.sendFile('index.html', { root: path.resolve('dist/client') }),
  )
}
app.use((err, req, res, next) => {
  console.error('Request failed', err.code || err.name)
  res.status(500).json({ error: 'Unable to save right now. Please try again.' })
})
const arg = (key, fallback) =>
  process.argv.includes(key)
    ? process.argv[process.argv.indexOf(key) + 1]
    : fallback
const port = Number(arg('--port', process.env.PORT || 3000))
const server = app.listen(
  port,
  arg('--host', dev ? '127.0.0.1' : '0.0.0.0'),
  () => console.log('Visual Syndicate on port ' + port),
)
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () =>
    server.close(async () => {
      await db.close()
      process.exit(0)
    }),
  )

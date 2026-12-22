import express from 'express'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import app from './api/leads.js'

const http = createServer(app)
const env = process.env
if (process.argv.includes('--dev')) {
  const { createServer: createVite } = await import('vite')
  const vite = await createVite({ server: { middlewareMode: true, hmr: { server: http } } })
  app.use(vite.middlewares)
} else {
  app.use(express.static(fileURLToPath(new URL('./dist/', import.meta.url))))
}
http.listen(Number(env.PORT || 3000), () => console.log('http://localhost:' + http.address().port))

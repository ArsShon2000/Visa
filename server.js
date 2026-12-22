import 'dotenv/config'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import nodemailer from 'nodemailer'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'

const app = express()
const http = createServer(app)
const env = process.env
app.disable('x-powered-by')
if (env.TRUST_PROXY_HOPS) app.set('trust proxy', Number(env.TRUST_PROXY_HOPS))
const port = Number(env.SMTP_PORT || 465)
const mail = env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.MAIL_TO
  ? nodemailer.createTransport({
      host: env.SMTP_HOST, port, secure: port === 465, requireTLS: true,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000
    })
  : null
if (!mail) console.warn('SMTP не настроен. Заполните .env для получения заявок.')

app.post('/api/leads',
  rateLimit({ windowMs: 15 * 60000, limit: 8, standardHeaders: true, legacyHeaders: false }),
  express.json({ limit: '8kb' }),
  async (req, res) => {
    const { phone, name = '', topic, details = '', consent, website } = req.body ?? {}
    if (website || consent !== true ||
        typeof phone !== 'string' || !/^\+?[\d ()-]{7,30}$/.test(phone) ||
        !/^\d{7,15}$/.test(phone.replace(/\D/g, '')) ||
        typeof topic !== 'string' || !topic.trim() || topic.length > 130 || /[\r\n]/.test(topic) ||
        typeof name !== 'string' || name.length > 80 || /[\r\n]/.test(name) ||
        typeof details !== 'string' || details.length > 1500) return res.sendStatus(400)
    if (!mail) return res.sendStatus(503)
    try {
      const result = await mail.sendMail({
        from: env.MAIL_FROM || env.SMTP_USER,
        to: env.MAIL_TO,
        subject: 'OPEN VISA — ' + topic,
        text: ['Тема: ' + topic, 'Телефон: ' + phone, 'Имя: ' + (name.trim() || '—'), details].join('\n')
      })
      res.sendStatus(result.accepted.length ? 200 : 502)
    } catch (error) {
      console.error('SMTP:', error.code, error.responseCode)
      res.sendStatus(502)
    }
  })
app.use('/api', (_req, res) => res.sendStatus(404))
if (process.argv.includes('--dev')) {
  const { createServer: createVite } = await import('vite')
  const vite = await createVite({ server: { middlewareMode: true, hmr: { server: http } } })
  app.use(vite.middlewares)
} else {
  app.use(express.static(fileURLToPath(new URL('./dist/', import.meta.url))))
}
http.listen(Number(env.PORT || 3000), () => console.log('http://localhost:' + http.address().port))

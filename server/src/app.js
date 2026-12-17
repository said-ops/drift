import express from 'express'
import { fileURLToPath } from 'node:url'
import { health } from './routes/health.js'

export const app = express()
app.get('/api/health', health)
app.use(express.static(fileURLToPath(new URL('../../client/dist/', import.meta.url))))

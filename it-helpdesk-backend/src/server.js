/**
 * server.js — ServiceHub IT Help Desk API
 *
 * Stack: Express 4 · sql.js (SQLite) · JWT · bcrypt
 *
 * Base URL: http://localhost:4000/api
 */
import 'dotenv/config'
import express        from 'express'
import cors           from 'cors'
import helmet         from 'helmet'
import morgan         from 'morgan'

import { initDB }           from './db/database.js'
import authRoutes           from './routes/auth.js'
import ticketRoutes         from './routes/tickets.js'
import userRoutes           from './routes/users.js'
import analyticsRoutes      from './routes/analytics.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'

const app  = express()
const PORT = process.env.PORT || 4000

/* ── Middleware ─────────────────────────────────────────────── */
app.use(helmet())
app.use(cors({
  origin:  process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}))
app.use(express.json())
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))

/* ── Health check ───────────────────────────────────────────── */
app.get('/health', (_req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' })
)

/* ── Routes ─────────────────────────────────────────────────── */
app.use('/api/auth',      authRoutes)
app.use('/api/tickets',   ticketRoutes)
app.use('/api/users',     userRoutes)
app.use('/api/analytics', analyticsRoutes)

/* ── 404 + error handler ────────────────────────────────────── */
app.use(notFound)
app.use(errorHandler)

/* ── Boot ───────────────────────────────────────────────────── */
async function start() {
  try {
    await initDB()

    app.listen(PORT, () => {
      console.log(`
┌─────────────────────────────────────────────────┐
│           ServiceHub API  ·  v1.0.0             │
├─────────────────────────────────────────────────┤
│  🚀  Listening on  http://localhost:${PORT}         │
│  🗄   Database     data/servicehub.db            │
│  🌍  Frontend      ${process.env.FRONTEND_URL}  │
├─────────────────────────────────────────────────┤
│  Endpoints                                      │
│   POST  /api/auth/login                         │
│   GET   /api/auth/me                            │
│   GET   /api/tickets                            │
│   POST  /api/tickets                            │
│   GET   /api/tickets/:id                        │
│   PATCH /api/tickets/:id                        │
│   PATCH /api/tickets/:id/assign                 │
│   PATCH /api/tickets/:id/status                 │
│   GET   /api/tickets/:id/comments               │
│   POST  /api/tickets/:id/comments               │
│   GET   /api/users/engineers                    │
│   GET   /api/analytics/kpis                     │
│   GET   /api/analytics/board                    │
└─────────────────────────────────────────────────┘
`)
    })
  } catch (err) {
    console.error('❌ Failed to start server:', err)
    process.exit(1)
  }
}

start()

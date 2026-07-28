/**
 * routes/auth.js
 * POST /api/auth/login
 * GET  /api/auth/me
 */
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { body, validationResult } from 'express-validator'
import { get } from '../db/database.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

/* ── POST /api/auth/login ──────────────────────────────────── */
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
    body('workspace').notEmpty(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }

      const { email, password, workspace } = req.body

      const user = get(
        'SELECT * FROM users WHERE email = ? AND workspace = ?',
        [email, workspace]
      )

      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' })
      }

      const match = await bcrypt.compare(password, user.password)
      if (!match) {
        return res.status(401).json({ error: 'Invalid credentials' })
      }

      const payload = {
        id:        user.id,
        email:     user.email,
        name:      user.name,
        role:      user.role,
        workspace: user.workspace,
        dept:      user.department,
      }

      const token = jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '24h',
      })

      res.json({
        token,
        user: payload,
      })
    } catch (err) {
      next(err)
    }
  }
)

/* ── GET /api/auth/me ──────────────────────────────────────── */
router.get('/me', authenticate, (req, res) => {
  const user = get(
    'SELECT id, name, email, role, department, workspace, created_at FROM users WHERE id = ?',
    [req.user.id]
  )
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json({ user })
})

/* ── GET /api/auth/engineers  (admin use — list IT staff) ──── */
router.get('/engineers', authenticate, (req, res) => {
  const engineers = get === undefined ? [] : (() => {
    const { all } = require('../db/database.js')
    return all(
      `SELECT id, name, email, department FROM users WHERE role = 'admin' AND workspace = ?`,
      [req.user.workspace]
    )
  })()
  res.json({ engineers })
})

export default router

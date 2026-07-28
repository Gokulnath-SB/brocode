/**
 * routes/users.js
 *
 * GET  /api/users/engineers   list IT engineers (admin use)
 * GET  /api/users/:id         get user profile
 */
import { Router } from 'express'
import { get, all } from '../db/database.js'
import { authenticate, requireAdmin } from '../middleware/auth.js'

const router = Router()

/* ── GET /api/users/engineers ──────────────────────────────── */
router.get('/engineers', authenticate, requireAdmin, (req, res) => {
  const engineers = all(
    `SELECT u.id, u.name, u.email, u.department,
       COUNT(t.id) as active_tickets
     FROM users u
     LEFT JOIN tickets t ON t.assignee_id = u.id AND t.status != 'Closed'
     WHERE u.role = 'admin' AND u.workspace = ?
     GROUP BY u.id
     ORDER BY u.name`,
    [req.user.workspace]
  )
  res.json({ engineers })
})

/* ── GET /api/users/:id ────────────────────────────────────── */
router.get('/:id', authenticate, (req, res) => {
  // employees can only fetch their own profile
  if (req.user.role === 'employee' && req.params.id !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const user = get(
    'SELECT id, name, email, role, department, workspace, created_at FROM users WHERE id = ?',
    [req.params.id]
  )
  if (!user) return res.status(404).json({ error: 'User not found' })

  // attach ticket stats
  const stats = {
    total:    0,
    open:     0,
    resolved: 0,
  }

  const tickets = all(
    'SELECT status FROM tickets WHERE created_by = ?',
    [req.params.id]
  )
  stats.total    = tickets.length
  stats.open     = tickets.filter(t => t.status !== 'Closed').length
  stats.resolved = tickets.filter(t => t.status === 'Closed').length

  res.json({ user, stats })
})

export default router

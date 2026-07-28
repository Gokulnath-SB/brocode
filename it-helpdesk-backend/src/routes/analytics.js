/**
 * routes/analytics.js
 * GET /api/analytics/kpis      — dashboard KPI numbers
 * GET /api/analytics/board     — kanban column counts
 */
import { Router } from 'express'
import { all, get } from '../db/database.js'
import { authenticate, requireAdmin } from '../middleware/auth.js'

const router = Router()

router.get('/kpis', authenticate, requireAdmin, (req, res) => {
  const ws = req.user.workspace

  const tickets     = all('SELECT * FROM tickets WHERE workspace = ?', [ws])
  const open        = tickets.filter(t => t.status !== 'Closed')
  const closed      = tickets.filter(t => t.status === 'Closed' && t.closed_at)

  // avg resolution time in hours
  let avgResolution = null
  if (closed.length) {
    const totalMs = closed.reduce((sum, t) => {
      const start = new Date(t.created_at + 'Z').getTime()
      const end   = new Date(t.closed_at  + 'Z').getTime()
      return sum + (end - start)
    }, 0)
    avgResolution = Math.round((totalMs / closed.length) / 36000) / 100
  }

  // SLA breach count
  const nowMs     = Date.now()
  const slaBreaches = open.filter(t => {
    const deadline = new Date(t.created_at + 'Z').getTime() + t.sla_hours * 3600000
    return deadline < nowMs
  }).length

  const slaRisk = open.filter(t => {
    const deadline = new Date(t.created_at + 'Z').getTime() + t.sla_hours * 3600000
    const remaining = deadline - nowMs
    return remaining > 0 && remaining < 2 * 3600000  // within 2h
  }).length

  // active engineers
  const activeEngineers = all(
    `SELECT COUNT(DISTINCT assignee_id) as cnt FROM tickets WHERE workspace = ? AND status != 'Closed' AND assignee_id IS NOT NULL`,
    [ws]
  )[0]?.cnt ?? 0

  res.json({
    kpis: {
      open_tickets:      open.length,
      total_tickets:     tickets.length,
      sla_breaches:      slaBreaches,
      sla_risk:          slaRisk,
      avg_resolution_h:  avgResolution,
      active_engineers:  activeEngineers,
      resolved_today:    tickets.filter(t => {
        if (!t.closed_at) return false
        const d = new Date(t.closed_at + 'Z')
        const n = new Date()
        return d.toDateString() === n.toDateString()
      }).length,
    }
  })
})

router.get('/board', authenticate, requireAdmin, (req, res) => {
  const columns = all(
    `SELECT status, COUNT(*) as count FROM tickets WHERE workspace = ? GROUP BY status`,
    [req.user.workspace]
  )
  res.json({ board: Object.fromEntries(columns.map(c => [c.status, c.count])) })
})

export default router

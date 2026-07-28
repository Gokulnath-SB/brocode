/**
 * routes/tickets.js
 *
 * GET    /api/tickets            list (with filters)
 * POST   /api/tickets            create
 * GET    /api/tickets/:id        single ticket
 * PATCH  /api/tickets/:id        update (status, priority, assignee …)
 * DELETE /api/tickets/:id        delete (admin only)
 *
 * PATCH  /api/tickets/:id/assign      assign engineer
 * PATCH  /api/tickets/:id/status      move kanban column
 * GET    /api/tickets/:id/comments    list comments
 * POST   /api/tickets/:id/comments    add comment
 */
import { Router } from 'express'
import { body, query, validationResult } from 'express-validator'
import { v4 as uuid } from 'uuid'
import { run, get, all } from '../db/database.js'
import { authenticate, requireAdmin } from '../middleware/auth.js'

const router = Router()

/* helpers */
const VALID_STATUSES   = ['Backlog', 'Assigned', 'In Review', 'Closed']
const VALID_PRIORITIES = ['High', 'Medium', 'Low']
const VALID_CATEGORIES = ['Network', 'Hardware', 'Software', 'Security', 'Setup', 'Other']

function enrich(ticket) {
  if (!ticket) return null
  const creator  = get('SELECT id, name, email, department FROM users WHERE id = ?', [ticket.created_by])
  const assignee = ticket.assignee_id
    ? get('SELECT id, name, email, department FROM users WHERE id = ?', [ticket.assignee_id])
    : null

  // compute SLA deadline and remaining
  const createdMs  = new Date(ticket.created_at + 'Z').getTime()
  const deadlineMs = createdMs + ticket.sla_hours * 3600 * 1000
  const nowMs      = Date.now()
  const remainMs   = deadlineMs - nowMs
  const remainHrs  = Math.round(remainMs / 36000) / 100   // 1 decimal

  return {
    ...ticket,
    creator,
    assignee,
    sla: ticket.status === 'Closed'
      ? 'Resolved'
      : remainHrs <= 0
        ? 'Breached'
        : `${remainHrs}h left`,
    sla_breached: ticket.status !== 'Closed' && remainMs < 0,
  }
}

function logActivity(ticketId, actorId, action, meta = {}) {
  run(
    `INSERT INTO activity_log (id, ticket_id, actor_id, action, meta)
     VALUES (?, ?, ?, ?, ?)`,
    [uuid(), ticketId, actorId, action, JSON.stringify(meta)]
  )
}

/* ── GET /api/tickets ──────────────────────────────────────── */
router.get('/', authenticate, (req, res) => {
  const { status, priority, category, search, assignee } = req.query

  let sql    = `SELECT * FROM tickets WHERE workspace = ?`
  const params = [req.user.workspace]

  // employees only see their own tickets
  if (req.user.role === 'employee') {
    sql += ` AND created_by = ?`
    params.push(req.user.id)
  }

  if (status)   { sql += ` AND status = ?`;   params.push(status) }
  if (priority) { sql += ` AND priority = ?`; params.push(priority) }
  if (category) { sql += ` AND category = ?`; params.push(category) }
  if (assignee) { sql += ` AND assignee_id = ?`; params.push(assignee) }
  if (search)   {
    sql += ` AND (id LIKE ? OR title LIKE ?)`
    params.push(`%${search}%`, `%${search}%`)
  }

  sql += ` ORDER BY
    CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END,
    created_at DESC`

  const tickets = all(sql, params).map(enrich)

  // summary counts for dashboard
  const allForWs = req.user.role === 'admin'
    ? all('SELECT status, priority FROM tickets WHERE workspace = ?', [req.user.workspace])
    : tickets

  const summary = {
    total:      allForWs.length,
    open:       allForWs.filter(t => t.status !== 'Closed').length,
    high:       allForWs.filter(t => t.priority === 'High').length,
    by_status:  Object.fromEntries(
      VALID_STATUSES.map(s => [s, allForWs.filter(t => t.status === s).length])
    ),
  }

  res.json({ tickets, summary })
})

/* ── POST /api/tickets ─────────────────────────────────────── */
router.post(
  '/',
  authenticate,
  [
    body('title').trim().notEmpty().isLength({ max: 200 }),
    body('description').trim().notEmpty(),
    body('category').isIn(VALID_CATEGORIES),
    body('priority').isIn(VALID_PRIORITIES),
  ],
  (req, res) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })

    const { title, description, category, priority, sla_hours = 24 } = req.body

    // auto-increment friendly ID
    const existing = all('SELECT id FROM tickets WHERE id LIKE ? ORDER BY id DESC LIMIT 1', ['TK-%'])
    const num = existing.length
      ? parseInt(existing[0].id.replace('TK-', '')) + 1
      : 1
    const id = `TK-${String(num).padStart(3, '0')}`

    run(
      `INSERT INTO tickets (id, title, description, category, priority, status, sla_hours, created_by, workspace)
       VALUES (?, ?, ?, ?, ?, 'Backlog', ?, ?, ?)`,
      [id, title, description, category, priority, sla_hours, req.user.id, req.user.workspace]
    )

    logActivity(id, req.user.id, 'created')

    const ticket = enrich(get('SELECT * FROM tickets WHERE id = ?', [id]))
    res.status(201).json({ ticket })
  }
)

/* ── GET /api/tickets/:id ──────────────────────────────────── */
router.get('/:id', authenticate, (req, res) => {
  const ticket = get(
    'SELECT * FROM tickets WHERE id = ? AND workspace = ?',
    [req.params.id, req.user.workspace]
  )
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' })

  // employees can only see own tickets
  if (req.user.role === 'employee' && ticket.created_by !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  res.json({ ticket: enrich(ticket) })
})

/* ── PATCH /api/tickets/:id ────────────────────────────────── */
router.patch('/:id', authenticate, (req, res) => {
  const ticket = get(
    'SELECT * FROM tickets WHERE id = ? AND workspace = ?',
    [req.params.id, req.user.workspace]
  )
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' })

  const { title, description, category, priority, status, assignee_id } = req.body
  const changes = []
  const params  = []

  if (title)       { changes.push('title = ?');       params.push(title) }
  if (description) { changes.push('description = ?'); params.push(description) }
  if (category && VALID_CATEGORIES.includes(category)) { changes.push('category = ?'); params.push(category) }
  if (priority && VALID_PRIORITIES.includes(priority)) { changes.push('priority = ?'); params.push(priority) }
  if (status   && VALID_STATUSES.includes(status))    {
    changes.push('status = ?')
    params.push(status)
    if (status === 'Closed') { changes.push("closed_at = datetime('now')"); }
  }
  if (assignee_id !== undefined) { changes.push('assignee_id = ?'); params.push(assignee_id || null) }

  if (changes.length === 0) return res.status(400).json({ error: 'No valid fields to update' })

  changes.push("updated_at = datetime('now')")
  params.push(req.params.id, req.user.workspace)

  run(
    `UPDATE tickets SET ${changes.join(', ')} WHERE id = ? AND workspace = ?`,
    params
  )

  logActivity(req.params.id, req.user.id, 'updated', { fields: Object.keys(req.body) })

  res.json({ ticket: enrich(get('SELECT * FROM tickets WHERE id = ?', [req.params.id])) })
})

/* ── PATCH /api/tickets/:id/assign ────────────────────────── */
router.patch('/:id/assign', authenticate, requireAdmin, (req, res) => {
  const { assignee_id } = req.body
  const ticket = get('SELECT * FROM tickets WHERE id = ? AND workspace = ?', [req.params.id, req.user.workspace])
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' })

  const newStatus = ticket.status === 'Backlog' ? 'Assigned' : ticket.status

  run(
    `UPDATE tickets SET assignee_id = ?, status = ?, updated_at = datetime('now') WHERE id = ?`,
    [assignee_id || null, newStatus, req.params.id]
  )

  logActivity(req.params.id, req.user.id, 'assigned', { assignee_id })

  res.json({ ticket: enrich(get('SELECT * FROM tickets WHERE id = ?', [req.params.id])) })
})

/* ── PATCH /api/tickets/:id/status ────────────────────────── */
router.patch('/:id/status', authenticate, requireAdmin, (req, res) => {
  const { status } = req.body
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(', ')}` })
  }

  const ticket = get('SELECT * FROM tickets WHERE id = ? AND workspace = ?', [req.params.id, req.user.workspace])
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' })

  const closedAt = status === 'Closed' ? "datetime('now')" : 'NULL'
  run(
    `UPDATE tickets SET status = ?, closed_at = ${closedAt}, updated_at = datetime('now') WHERE id = ?`,
    [status, req.params.id]
  )

  logActivity(req.params.id, req.user.id, 'status_changed', { from: ticket.status, to: status })

  res.json({ ticket: enrich(get('SELECT * FROM tickets WHERE id = ?', [req.params.id])) })
})

/* ── DELETE /api/tickets/:id ───────────────────────────────── */
router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  const ticket = get('SELECT id FROM tickets WHERE id = ? AND workspace = ?', [req.params.id, req.user.workspace])
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' })

  run('DELETE FROM tickets WHERE id = ?', [req.params.id])
  run('DELETE FROM comments WHERE ticket_id = ?', [req.params.id])
  res.json({ message: `Ticket ${req.params.id} deleted` })
})

/* ── GET /api/tickets/:id/comments ────────────────────────── */
router.get('/:id/comments', authenticate, (req, res) => {
  const ticket = get('SELECT id FROM tickets WHERE id = ? AND workspace = ?', [req.params.id, req.user.workspace])
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' })

  const comments = all(
    `SELECT c.*, u.name as author_name, u.email as author_email, u.role as author_role
     FROM comments c JOIN users u ON c.author_id = u.id
     WHERE c.ticket_id = ? ORDER BY c.created_at ASC`,
    [req.params.id]
  )
  res.json({ comments })
})

/* ── POST /api/tickets/:id/comments ───────────────────────── */
router.post(
  '/:id/comments',
  authenticate,
  [body('body').trim().notEmpty()],
  (req, res) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })

    const ticket = get('SELECT id FROM tickets WHERE id = ? AND workspace = ?', [req.params.id, req.user.workspace])
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' })

    const id = uuid()
    run(
      'INSERT INTO comments (id, ticket_id, author_id, body) VALUES (?, ?, ?, ?)',
      [id, req.params.id, req.user.id, req.body.body]
    )

    const comment = get(
      `SELECT c.*, u.name as author_name, u.role as author_role
       FROM comments c JOIN users u ON c.author_id = u.id WHERE c.id = ?`,
      [id]
    )
    res.status(201).json({ comment })
  }
)

export default router

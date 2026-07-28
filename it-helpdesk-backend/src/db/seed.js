/**
 * db/seed.js
 * Populates the database with demo users and tickets.
 * Run: node src/db/seed.js
 */
import bcrypt from 'bcryptjs'
import { v4 as uuid } from 'uuid'
import { initDB, run, get } from './database.js'

const WORKSPACE = 'acme.servicehub.com'

const USERS = [
  // Employees
  { name: 'Maya Chen',    email: 'maya.chen@acme.com',    role: 'employee', dept: 'Engineering' },
  { name: 'James Park',   email: 'james.park@acme.com',   role: 'employee', dept: 'Product' },
  { name: 'Priya Nair',   email: 'priya.nair@acme.com',   role: 'employee', dept: 'Design' },
  { name: 'Tom Rivera',   email: 'tom.rivera@acme.com',   role: 'employee', dept: 'Sales' },
  { name: 'Aisha Obi',    email: 'aisha.obi@acme.com',    role: 'employee', dept: 'Marketing' },
  { name: 'David Kim',    email: 'david.kim@acme.com',    role: 'employee', dept: 'Finance' },
  { name: 'Laura Wu',     email: 'laura.wu@acme.com',     role: 'employee', dept: 'HR' },
  // IT Engineers (admin)
  { name: 'Alex Torres',  email: 'alex@acme.com',         role: 'admin',    dept: 'IT - Network' },
  { name: 'Sarah Mills',  email: 'sarah@acme.com',        role: 'admin',    dept: 'IT - Hardware' },
  { name: 'Marcus Lee',   email: 'marcus@acme.com',       role: 'admin',    dept: 'IT - Security' },
  { name: 'Priya IT',     email: 'priya.it@acme.com',     role: 'admin',    dept: 'IT - Software' },
  { name: 'Chen Systems', email: 'chen@acme.com',         role: 'admin',    dept: 'IT - Systems' },
]

const DEMO_PASSWORD = 'demo1234'

async function seed() {
  await initDB()
  console.log('\n🌱 Seeding database…\n')

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)
  const userIds = {}

  /* ── Users ───────────────────────────────────── */
  for (const u of USERS) {
    const existing = get('SELECT id FROM users WHERE email = ?', [u.email])
    if (existing) {
      userIds[u.email] = existing.id
      console.log(`  ⏭  User already exists: ${u.email}`)
      continue
    }
    const id = uuid()
    run(
      `INSERT INTO users (id, name, email, password, role, department, workspace)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, u.name, u.email, passwordHash, u.role, u.dept, WORKSPACE]
    )
    userIds[u.email] = id
    console.log(`  ✅ Created ${u.role.padEnd(8)} → ${u.email}`)
  }

  /* ── Tickets ─────────────────────────────────── */
  const maya   = userIds['maya.chen@acme.com']
  const james  = userIds['james.park@acme.com']
  const priya  = userIds['priya.nair@acme.com']
  const tom    = userIds['tom.rivera@acme.com']
  const aisha  = userIds['aisha.obi@acme.com']
  const david  = userIds['david.kim@acme.com']
  const laura  = userIds['laura.wu@acme.com']
  const alex   = userIds['alex@acme.com']
  const sarah  = userIds['sarah@acme.com']

  const TICKETS = []

  console.log()
  for (const t of TICKETS) {
    const existing = get('SELECT id FROM tickets WHERE id = ?', [t.id])
    if (existing) {
      console.log(`  ⏭  Ticket already exists: ${t.id}`)
      continue
    }
    run(
      `INSERT INTO tickets (id, title, description, category, priority, status, sla_hours, created_by, assignee_id, workspace)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [t.id, t.title, t.description, t.category, t.priority, t.status, t.sla_hours, t.created_by, t.assignee_id ?? null, WORKSPACE]
    )
    console.log(`  🎫 ${t.id} [${t.priority.padEnd(6)}] ${t.title.slice(0, 45)}`)
  }

  console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Seed complete!

Demo login credentials (password: ${DEMO_PASSWORD})
─────────────────────────────────────────────
Employee  →  maya.chen@acme.com
Admin     →  alex@acme.com
Workspace →  acme.servicehub.com
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`)
  process.exit(0)
}

seed().catch((e) => { console.error(e); process.exit(1) })

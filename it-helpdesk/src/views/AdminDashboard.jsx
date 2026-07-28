import { useState, useEffect, useCallback } from 'react'
import {
  TicketCheck, Search, X, CheckCircle2,
  AlertTriangle, Clock, UserCheck, Inbox, GripVertical,
  User, LayoutGrid, RefreshCw, Building2, ChevronDown,
} from 'lucide-react'
import {
  GlassCard, AmbientBackground, Avatar, PriorityBadge, Spinner,
} from '../components/ui'
import { supabase } from '../supabaseClient'

const KANBAN_COLUMNS = ['Open', 'In Progress', 'Resolved']
const COLUMN_COLORS = {
  Open:          '#6366f1',
  'In Progress': '#f59e0b',
  Resolved:      '#10b981',
}
const PRIORITY_COLORS = {
  Low:    { text: '#4ade80', bg: 'rgba(74,222,128,0.12)' },
  Medium: { text: '#fb923c', bg: 'rgba(251,146,60,0.12)' },
  High:   { text: '#f87171', bg: 'rgba(248,113,113,0.12)' },
}
const PRIORITIES = ['Low', 'Medium', 'High']

/* ── KPI card ─────────────────────────────────────────────────── */
function KpiCard({ label, value, icon: Icon, color, trend }) {
  return (
    <GlassCard style={{ padding: '18px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={15} color={color} />
        </div>
      </div>
      <div style={{ fontSize: 30, fontWeight: 700, color, letterSpacing: '-0.02em', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 11, color: '#475569', marginTop: 8 }}>{trend}</div>
    </GlassCard>
  )
}

/* ── Ticket kanban card ───────────────────────────────────────── */
function TicketCard({ ticket, isSelected, isDragging, onDragStart, onDragEnd, onClick, engineers }) {
  const displayName = ticket.created_by_name || ticket.created_by_email || (ticket.created_by ? String(ticket.created_by).slice(0, 12) : 'Unknown')
  const assignedEng = engineers.find((e) => e.id === ticket.assigned_to)

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
      style={{
        background: isDragging ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.04)',
        border: `1px solid ${isSelected ? 'rgba(99,102,241,0.45)' : 'rgba(255,255,255,0.07)'}`,
        borderLeft: `3px solid ${PRIORITY_COLORS[ticket.priority]?.text || '#475569'}`,
        borderRadius: 10, padding: '12px', marginBottom: 8,
        cursor: 'pointer', transition: 'all 0.15s',
        opacity: isDragging ? 0.45 : 1,
        userSelect: 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <GripVertical size={11} color="#334155" />
          <span style={{ fontSize: 9, fontWeight: 700, color: '#334155', fontFamily: 'monospace', maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            #{String(ticket.id).slice(0, 8)}
          </span>
        </div>
        <PriorityBadge priority={ticket.priority} />
      </div>

      <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.4, marginBottom: 8, color: '#e2e8f0' }}>
        {ticket.title}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#475569' }}>
        <User size={10} />
        <span style={{ maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{displayName}</span>
        {assignedEng && (
          <span
            style={{ marginLeft: 'auto', fontSize: 10, padding: '1px 6px', borderRadius: 10, background: 'rgba(99,102,241,0.15)', color: '#818cf8', whiteSpace: 'nowrap', maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis' }}
            title={`Assigned to: ${assignedEng.name}`}
          >
            → {assignedEng.name.split(' ')[0]}
          </span>
        )}
        {ticket.created_at && !assignedEng && (
          <span style={{ marginLeft: 'auto', whiteSpace: 'nowrap' }}>· {new Date(ticket.created_at).toLocaleDateString()}</span>
        )}
      </div>
    </div>
  )
}

/* ── Ticket detail / assign drawer ───────────────────────────── */
function TicketDrawer({ ticket, onClose, onMove, onAssign, engineers, assignLoading }) {
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const displayReporter = ticket.created_by_name || ticket.created_by_email || (ticket.created_by ? String(ticket.created_by).slice(0, 16) : 'Unknown')
  const assignedEng     = engineers.find((e) => e.id === ticket.assigned_to)

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', zIndex: 200 }} />
      <div className="drawer-panel animate-slide-in-right" style={{ width: 400, padding: 28 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22 }}>
          <div style={{ flex: 1, paddingRight: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#334155', fontFamily: 'monospace', marginBottom: 5, letterSpacing: '0.05em' }}>
              #{String(ticket.id).slice(0, 12)}
            </div>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, letterSpacing: '-0.02em', lineHeight: 1.35, color: '#e2e8f0' }}>
              {ticket.title}
            </h3>
          </div>
          <button onClick={onClose} className="btn-ghost" style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, padding: 0, borderRadius: 7 }}>
            <X size={14} />
          </button>
        </div>

        {/* Badges */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
          <PriorityBadge priority={ticket.priority} />
          <span style={{ fontSize: 12, padding: '3px 10px', borderRadius: 20, background: (COLUMN_COLORS[ticket.status] || '#475569') + '18', color: COLUMN_COLORS[ticket.status] || '#94a3b8', fontWeight: 600 }}>
            {ticket.status}
          </span>
        </div>

        {/* Description */}
        <GlassCard style={{ padding: 14, marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Description</div>
          <p style={{ fontSize: 13, color: '#94a3b8', margin: 0, lineHeight: 1.65 }}>{ticket.description || '—'}</p>
        </GlassCard>

        {/* Details */}
        <GlassCard style={{ padding: 14, marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10 }}>Details</div>
          {[
            { l: 'Raised by', v: displayReporter },
            { l: 'Workspace', v: ticket.company_domain || '—' },
            { l: 'Created',   v: ticket.created_at ? new Date(ticket.created_at).toLocaleString() : '—' },
            { l: 'Assigned',  v: assignedEng ? assignedEng.name : 'Unassigned' },
          ].map((d) => (
            <div key={d.l} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 9, fontSize: 13 }}>
              <span style={{ color: '#475569' }}>{d.l}</span>
              <span style={{ color: d.l === 'Assigned' && !assignedEng ? '#334155' : '#cbd5e1', fontWeight: 500, maxWidth: 200, textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {d.v}
              </span>
            </div>
          ))}
        </GlassCard>

        {/* ── Assign to engineer ───────────────────────────────── */}
        <GlassCard style={{ padding: 14, marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <UserCheck size={12} color="#6366f1" />
            Assign to engineer
          </div>

          {engineers.length === 0 ? (
            <div style={{ fontSize: 12, color: '#334155', fontStyle: 'italic' }}>
              No IT Admins found in workspace "{ticket.company_domain}". Have engineers sign up with the same domain.
            </div>
          ) : (
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setDropdownOpen((o) => !o)}
                disabled={assignLoading}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '9px 12px', borderRadius: 9, cursor: 'pointer',
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
                  color: assignedEng ? '#e2e8f0' : '#64748b', fontSize: 13,
                  transition: 'all 0.15s',
                  opacity: assignLoading ? 0.6 : 1,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {assignLoading
                    ? <Spinner size={13} />
                    : <User size={13} color={assignedEng ? '#818cf8' : '#64748b'} />
                  }
                  <span>{assignLoading ? 'Assigning…' : (assignedEng ? assignedEng.name : 'Select an engineer…')}</span>
                </div>
                <ChevronDown size={13} color="#475569" style={{ transform: dropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
              </button>

              {dropdownOpen && (
                <div style={{
                  position: 'absolute', top: '110%', left: 0, right: 0, zIndex: 50,
                  background: '#0d1117', border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 9, overflow: 'hidden',
                  boxShadow: '0 12px 32px rgba(0,0,0,0.6)',
                }}>
                  {/* Unassign option */}
                  <button
                    onClick={() => { onAssign(null); setDropdownOpen(false) }}
                    style={{
                      width: '100%', textAlign: 'left', padding: '10px 14px',
                      background: !ticket.assigned_to ? 'rgba(99,102,241,0.1)' : 'transparent',
                      border: 'none', borderBottom: '1px solid rgba(255,255,255,0.06)',
                      color: '#475569', fontSize: 13, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: 8,
                    }}
                  >
                    <User size={12} /> Unassigned
                  </button>

                  {engineers.map((eng) => (
                    <button
                      key={eng.id}
                      onClick={() => { onAssign(eng.id); setDropdownOpen(false) }}
                      style={{
                        width: '100%', textAlign: 'left', padding: '10px 14px',
                        background: ticket.assigned_to === eng.id ? 'rgba(99,102,241,0.1)' : 'transparent',
                        border: 'none', borderBottom: '1px solid rgba(255,255,255,0.04)',
                        color: ticket.assigned_to === eng.id ? '#a5b4fc' : '#cbd5e1',
                        fontSize: 13, cursor: 'pointer', transition: 'background 0.1s',
                        display: 'flex', alignItems: 'center', gap: 8,
                      }}
                    >
                      <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: '#818cf8', flexShrink: 0 }}>
                        {eng.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 500 }}>{eng.name}</div>
                        <div style={{ fontSize: 11, color: '#475569' }}>{eng.email}</div>
                      </div>
                      {ticket.assigned_to === eng.id && (
                        <CheckCircle2 size={13} color="#6366f1" style={{ marginLeft: 'auto' }} />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </GlassCard>

        {/* Update status */}
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={14} color="#6366f1" />
            Update status
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {KANBAN_COLUMNS.map((col) => (
              <button
                key={col}
                onClick={() => onMove(col)}
                style={{
                  fontSize: 12, fontWeight: 500, padding: '7px 13px', borderRadius: 8,
                  background: ticket.status === col ? (COLUMN_COLORS[col] + '18') : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${ticket.status === col ? COLUMN_COLORS[col] + '55' : 'rgba(255,255,255,0.08)'}`,
                  color: ticket.status === col ? COLUMN_COLORS[col] : '#64748b',
                  cursor: 'pointer', transition: 'all 0.15s',
                }}
              >
                {col}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

/* ── Main component ───────────────────────────────────────────── */
export default function AdminDashboard({
  currentUser,
  tickets,
  loading,
  error,
  onUpdateStatus,
  onRefresh,
  onLogout,
}) {
  const [searchQuery, setSearchQuery]       = useState('')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [dragging, setDragging]             = useState(null)
  const [dragOver, setDragOver]             = useState(null)
  const [refreshing, setRefreshing]         = useState(false)

  // Engineers in the same workspace
  const [engineers, setEngineers]       = useState([])
  const [engLoading, setEngLoading]     = useState(false)
  const [assignLoading, setAssignLoading] = useState(false)

  // ── Fetch all IT Admins in this workspace for the assign dropdown ────────
  const fetchEngineers = useCallback(async () => {
    if (!currentUser?.company_domain) return
    setEngLoading(true)
    try {
      const { data, error: engErr } = await supabase
        .from('users')
        .select('id, name, email, role')
        .eq('company_domain', currentUser.company_domain)
        .eq('role', 'admin')
        .order('name')

      if (engErr) throw engErr
      setEngineers(data || [])
    } catch (e) {
      console.warn('Could not fetch engineers:', e.message)
    } finally {
      setEngLoading(false)
    }
  }, [currentUser?.company_domain])

  useEffect(() => {
    fetchEngineers()
  }, [fetchEngineers])

  // ── Assign ticket to an engineer ────────────────────────────────────────
  const handleAssign = async (engineerId) => {
    if (!selectedTicket) return
    setAssignLoading(true)

    // Optimistic update
    const updated = { ...selectedTicket, assigned_to: engineerId }
    setSelectedTicket(updated)

    try {
      const { error: assignErr } = await supabase
        .from('tickets')
        .update({ assigned_to: engineerId })
        .eq('id', selectedTicket.id)

      if (assignErr) throw assignErr
    } catch (e) {
      console.warn('Could not assign ticket in DB:', e.message)
      // Roll back
      setSelectedTicket(selectedTicket)
    } finally {
      setAssignLoading(false)
      // Trigger a refresh so the kanban card updates too
      if (onRefresh) onRefresh()
    }
  }

  /* Filtering */
  const filtered = tickets.filter((t) => {
    const q = searchQuery.toLowerCase()
    const matchSearch =
      !q ||
      String(t.id).toLowerCase().includes(q) ||
      t.title.toLowerCase().includes(q) ||
      (t.created_by_name  || '').toLowerCase().includes(q) ||
      (t.created_by_email || '').toLowerCase().includes(q)
    const matchPriority = priorityFilter === 'All' || t.priority === priorityFilter
    return matchSearch && matchPriority
  })

  const handleRefresh = async () => {
    setRefreshing(true)
    if (onRefresh) await onRefresh()
    await fetchEngineers()
    setRefreshing(false)
  }

  const moveTicket = (id, newStatus) => {
    onUpdateStatus(id, newStatus)
    setSelectedTicket((prev) =>
      prev && String(prev.id) === String(id) ? { ...prev, status: newStatus } : prev
    )
  }

  const handleDragStart = (e, ticket) => { setDragging(ticket); e.dataTransfer.effectAllowed = 'move' }
  const handleDragEnd   = () => { setDragging(null); setDragOver(null) }
  const handleDrop      = (e, col) => {
    e.preventDefault()
    if (dragging) moveTicket(dragging.id, col)
    setDragging(null); setDragOver(null)
  }

  /* KPI data */
  const kpis = [
    { label: 'Open',         value: tickets.filter((t) => t.status === 'Open').length,         icon: Inbox,         color: '#6366f1', trend: 'Awaiting triage' },
    { label: 'High priority',value: tickets.filter((t) => t.priority === 'High' && t.status !== 'Resolved').length, icon: AlertTriangle, color: '#f87171', trend: 'Needs attention' },
    { label: 'In Progress',  value: tickets.filter((t) => t.status === 'In Progress').length,  icon: Clock,         color: '#f59e0b', trend: 'Currently active' },
    { label: 'Resolved',     value: tickets.filter((t) => t.status === 'Resolved').length,     icon: CheckCircle2,  color: '#10b981', trend: 'All time' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#080c14', color: '#e2e8f0', display: 'flex', flexDirection: 'column' }}>
      <AmbientBackground variant="admin" />

      {/* ── Nav ─────────────────────────────────────────────── */}
      <nav className="nav-sticky" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 24px', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div style={{ width: 28, height: 28, borderRadius: 7, background: 'linear-gradient(135deg, #6366f1, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TicketCheck size={14} color="white" />
          </div>
          <span style={{ fontWeight: 700, fontSize: 15 }}>ServiceHub</span>
          <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 4, background: 'rgba(139,92,246,0.18)', color: '#a78bfa', fontWeight: 700, letterSpacing: '0.07em' }}>ADMIN</span>
          {currentUser?.company_domain && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#475569', padding: '2px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <Building2 size={10} />
              {currentUser.company_domain}
            </span>
          )}
        </div>

        {/* Search */}
        <div style={{ position: 'relative', flex: 1, maxWidth: 260 }}>
          <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#334155' }} />
          <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search tickets…" style={{ width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '7px 12px 7px 30px', color: '#e2e8f0', fontSize: 13, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }} />
        </div>

        {/* Priority filters */}
        <div style={{ display: 'flex', gap: 5, flexShrink: 0, flexWrap: 'wrap' }}>
          {['All', ...PRIORITIES].map((p) => (
            <button key={p} onClick={() => setPriorityFilter(p)} style={{ fontSize: 12, fontWeight: 500, padding: '5px 10px', borderRadius: 7, border: `1px solid ${priorityFilter === p ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.07)'}`, background: priorityFilter === p ? 'rgba(99,102,241,0.15)' : 'transparent', color: priorityFilter === p ? '#818cf8' : '#475569', cursor: 'pointer', transition: 'all 0.15s' }}>
              {p}
            </button>
          ))}
        </div>

        {/* Refresh + user + logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          {/* Engineers badge */}
          {engLoading
            ? <Spinner size={13} />
            : (
              <span style={{ fontSize: 11, color: '#475569', padding: '3px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <UserCheck size={10} />
                {engineers.length} engineer{engineers.length !== 1 ? 's' : ''}
              </span>
            )
          }

          <button onClick={handleRefresh} disabled={refreshing || loading} title="Refresh tickets" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#64748b', padding: '6px 10px', borderRadius: 7, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, opacity: refreshing || loading ? 0.6 : 1, transition: 'all 0.15s' }}>
            <RefreshCw size={13} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
            Refresh
          </button>
          <Avatar initials={(currentUser?.name || 'IT').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()} size={30} color="#8b5cf6" />
          <span style={{ fontSize: 13, color: '#64748b' }}>{currentUser?.name || 'IT Admin'}</span>
          <button onClick={onLogout} style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.18)', color: '#f87171', fontSize: 12, padding: '6px 12px', borderRadius: 7, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
            <UserCheck size={12} /> Logout
          </button>
        </div>
      </nav>

      {/* ── Body ────────────────────────────────────────────── */}
      <div style={{ flex: 1, padding: '24px 24px 32px', position: 'relative', zIndex: 1, overflowX: 'auto' }}>
        {error && (
          <div style={{ marginBottom: 20, padding: '12px 16px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.22)', borderRadius: 10, color: '#f87171', fontSize: 13 }}>
            {error}
          </div>
        )}

        {/* KPIs */}
        <div className="kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 28 }}>
          {kpis.map((k) => <KpiCard key={k.label} {...k} />)}
        </div>

        {/* Board header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
          <LayoutGrid size={14} color="#334155" />
          <span style={{ fontSize: 14, fontWeight: 600, color: '#475569' }}>Ticket board</span>
          <span style={{ fontSize: 12, color: '#334155', marginLeft: 2 }}>
            {filtered.length} ticket{filtered.length !== 1 ? 's' : ''} visible
          </span>
          <span style={{ fontSize: 12, color: '#1e293b' }}>· drag to move · click to assign</span>
          {!loading && tickets.length === 0 && (
            <span style={{ marginLeft: 'auto', fontSize: 12, color: '#f59e0b', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)', padding: '4px 10px', borderRadius: 8 }}>
              ⚠️ No tickets yet — employees in "{currentUser?.company_domain}" need to raise tickets
            </span>
          )}
        </div>

        {loading ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#334155' }}>
            <Spinner size={22} />
            <div style={{ fontSize: 13, marginTop: 10 }}>Loading workspace tickets…</div>
          </div>
        ) : (
          <div className="kanban-grid" style={{ display: 'grid', gridTemplateColumns: `repeat(${KANBAN_COLUMNS.length}, 1fr)`, gap: 14, minWidth: 700 }}>
            {KANBAN_COLUMNS.map((col) => {
              const colTickets = filtered.filter((t) => t.status === col)
              const isOver = dragOver === col
              return (
                <div key={col} onDragOver={(e) => { e.preventDefault(); setDragOver(col) }} onDrop={(e) => handleDrop(e, col)} style={{ minHeight: 420 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLUMN_COLORS[col], flexShrink: 0 }} />
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{col}</span>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: '1px 7px', borderRadius: 10, background: COLUMN_COLORS[col] + '18', color: COLUMN_COLORS[col] }}>
                      {colTickets.length}
                    </span>
                  </div>
                  <div style={{ minHeight: 300, padding: 6, borderRadius: 12, background: isOver ? 'rgba(99,102,241,0.06)' : 'rgba(255,255,255,0.01)', border: `1.5px dashed ${isOver ? 'rgba(99,102,241,0.4)' : 'transparent'}`, transition: 'all 0.2s' }}>
                    {colTickets.map((ticket) => (
                      <TicketCard
                        key={ticket.id}
                        ticket={ticket}
                        engineers={engineers}
                        isSelected={String(selectedTicket?.id) === String(ticket.id)}
                        isDragging={String(dragging?.id) === String(ticket.id)}
                        onDragStart={(e) => handleDragStart(e, ticket)}
                        onDragEnd={handleDragEnd}
                        onClick={() => setSelectedTicket(ticket)}
                      />
                    ))}
                    {colTickets.length === 0 && (
                      <div style={{ padding: '28px 12px', textAlign: 'center', color: '#1e293b', fontSize: 12 }}>
                        Drop tickets here
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Ticket drawer ──────────────────────────────────── */}
      {selectedTicket && (
        <TicketDrawer
          ticket={selectedTicket}
          engineers={engineers}
          assignLoading={assignLoading}
          onClose={() => setSelectedTicket(null)}
          onMove={(col) => moveTicket(selectedTicket.id, col)}
          onAssign={handleAssign}
        />
      )}
    </div>
  )
}

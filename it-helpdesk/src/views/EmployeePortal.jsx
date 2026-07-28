import { useState } from 'react'
import {
  TicketCheck, Bell, LogOut, Plus, X, Send, Paperclip,
  CheckCircle2, Calendar, Tag, Inbox, Building2,
} from 'lucide-react'
import {
  GlassCard, AmbientBackground, Avatar, PriorityBadge, StatusPill, Spinner,
} from '../components/ui'

// DB doesn't have a `category` column, so this list is UI-only (kept for the
// filter/icon treatment); PRIORITIES maps 1:1 to the `priority` column.
const PRIORITIES = ['Low', 'Medium', 'High']

export default function EmployeePortal({
  currentUser,
  tickets,
  loading,
  error,
  onCreateTicket,
  onLogout,
}) {
  const [showModal, setShowModal] = useState(false)
  const [activeTab, setActiveTab] = useState('all')
  const [successMsg, setSuccessMsg] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)
  const [showBellNotice, setShowBellNotice] = useState(false)
  const [form, setForm] = useState({
    title: '', priority: 'Medium', desc: '',
  })

  const updateForm = (key, val) => setForm((f) => ({ ...f, [key]: val }))

  const submit = async () => {
    if (!form.title.trim() || !form.desc.trim()) return
    setSubmitting(true)
    setFormError(null)

    const result = await onCreateTicket({
      title: form.title,
      description: form.desc,
      priority: form.priority,
    })

    setSubmitting(false)

    if (result?.error) {
      setFormError(result.error)
      return
    }

    setForm({ title: '', priority: 'Medium', desc: '' })
    setShowModal(false)
    setSuccessMsg(true)
    setTimeout(() => setSuccessMsg(false), 3500)
  }

  const tabs = [
    { key: 'all',         label: 'All' },
    { key: 'open',        label: 'Open' },
    { key: 'in-progress', label: 'In progress' },
    { key: 'resolved',    label: 'Resolved' },
  ]

  const filtered =
    activeTab === 'all'
      ? tickets
      : tickets.filter(
          (t) => t.status.toLowerCase().replace(' ', '-') === activeTab,
        )

  const counts = {
    open:       tickets.filter((t) => t.status === 'Open').length,
    inProgress: tickets.filter((t) => t.status === 'In Progress').length,
    resolved:   tickets.filter((t) => t.status === 'Resolved').length,
  }

  const inputStyle = {
    width: '100%',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 9,
    padding: '10px 13px',
    color: '#e2e8f0',
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    transition: 'border-color 0.2s',
  }

  const selectStyle = {
    ...inputStyle,
    background: '#0d1117',
  }

  return (
    <div style={{ minHeight: '100vh', background: '#080c14', color: '#e2e8f0' }}>
      <AmbientBackground variant="employee" />

      {/* Nav */}
      <nav className="nav-sticky" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 7, background: 'linear-gradient(135deg, #6366f1, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TicketCheck size={14} color="white" />
          </div>
          <span style={{ fontWeight: 700, fontSize: 15 }}>ServiceHub</span>
          <span style={{ color: '#1e293b', margin: '0 4px' }}>›</span>
          <span style={{ fontSize: 13, color: '#475569' }}>Employee Portal</span>
          {currentUser?.company_domain && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#475569', padding: '2px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <Building2 size={10} />
              {currentUser.company_domain}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative' }}>
          <button
            onClick={() => setShowBellNotice(!showBellNotice)}
            style={{
              background: showBellNotice ? 'rgba(99,102,241,0.15)' : 'none',
              border: 'none', color: showBellNotice ? '#818cf8' : '#64748b',
              cursor: 'pointer', padding: 6, borderRadius: 6, display: 'flex',
              transition: 'all 0.15s',
            }}
            title="Notifications"
          >
            <Bell size={17} />
          </button>

          {showBellNotice && (
            <div
              style={{
                position: 'absolute', top: 40, right: 100, width: 260,
                background: '#0d1117', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 10, padding: 14, boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
                zIndex: 110, fontSize: 13,
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 6, color: '#e2e8f0' }}>Notifications</div>
              <div style={{ color: '#64748b', fontSize: 12 }}>You are all caught up! No unread notifications.</div>
            </div>
          )}
          <Avatar
            initials={(currentUser?.name || 'U').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
            size={30}
            color="#6366f1"
          />
          <button
            onClick={onLogout}
            style={{
              background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.18)',
              color: '#f87171', fontSize: 13, padding: '6px 12px',
              borderRadius: 7, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <LogOut size={13} /> Logout
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '36px 24px', position: 'relative', zIndex: 1 }}>
        {/* Welcome banner */}
        <GlassCard
          style={{
            padding: '26px 30px', marginBottom: 24,
            borderColor: 'rgba(99,102,241,0.2)',
            background: 'linear-gradient(135deg, rgba(99,102,241,0.07), rgba(6,182,212,0.03))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Avatar
                initials={(currentUser?.name || 'U').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                size={52}
                color="#6366f1"
              />
              <div>
                <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
                  Welcome, {currentUser?.name || 'there'} 👋
                </div>
                <div style={{ fontSize: 13, color: '#475569', marginTop: 3 }}>
                  {currentUser?.company_domain} · {currentUser?.email}
                </div>
                <div style={{ display: 'flex', gap: 16, marginTop: 10 }}>
                  {[
                    { v: counts.open,       l: 'Open' },
                    { v: counts.inProgress, l: 'In progress' },
                    { v: counts.resolved,   l: 'Resolved' },
                  ].map((s) => (
                    <span key={s.l} style={{ fontSize: 12, color: '#475569' }}>
                      <span style={{ fontWeight: 600, color: '#cbd5e1' }}>{s.v}</span>
                      {' '}{s.l}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="btn-primary"
              style={{ fontSize: 14, fontWeight: 600, padding: '11px 20px', borderRadius: 10, boxShadow: '0 0 20px rgba(99,102,241,0.3)', whiteSpace: 'nowrap' }}
            >
              <Plus size={15} />
              Raise ticket
            </button>
          </div>
        </GlassCard>

        {/* Success toast */}
        {successMsg && (
          <div
            className="animate-slide-in-up"
            style={{
              marginBottom: 16, padding: '12px 16px',
              background: 'rgba(16,185,129,0.1)',
              border: '1px solid rgba(16,185,129,0.3)',
              borderRadius: 10,
              display: 'flex', alignItems: 'center', gap: 10,
              color: '#34d399', fontSize: 13, fontWeight: 500,
            }}
          >
            <CheckCircle2 size={15} />
            Ticket submitted! We'll notify you via email when an engineer picks it up.
          </div>
        )}

        {/* Error banner */}
        {error && (
          <div
            style={{
              marginBottom: 16, padding: '12px 16px',
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.22)',
              borderRadius: 10, color: '#f87171', fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        {/* Ticket list card */}
        <GlassCard style={{ padding: 0, overflow: 'hidden' }}>
          {/* Header + tabs */}
          <div style={{ padding: '20px 24px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>My Tickets</h2>
              <span style={{ fontSize: 12, color: '#475569' }}>
                {tickets.length === 0 ? 'No tickets yet' : `${tickets.length} ticket${tickets.length !== 1 ? 's' : ''}`}
              </span>
            </div>
            <div style={{ display: 'flex' }}>
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    background: 'none', border: 'none',
                    color: activeTab === tab.key ? '#818cf8' : '#475569',
                    fontSize: 13,
                    fontWeight: activeTab === tab.key ? 600 : 400,
                    padding: '8px 16px', cursor: 'pointer',
                    borderBottom: `2px solid ${activeTab === tab.key ? '#6366f1' : 'transparent'}`,
                    transition: 'all 0.15s',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ticket rows */}
          {loading ? (
            <div style={{ padding: '56px 24px', textAlign: 'center', color: '#334155' }}>
              <Spinner size={22} />
              <div style={{ fontSize: 13, marginTop: 10 }}>Loading your tickets…</div>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '56px 24px', textAlign: 'center', color: '#1e293b' }}>
              <Inbox size={30} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.4 }} />
              <div style={{ fontSize: 14 }}>No tickets here yet</div>
            </div>
          ) : (
            filtered.map((t, i) => (
              <div
                key={t.id}
                style={{
                  padding: '18px 24px',
                  borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                  display: 'flex', alignItems: 'flex-start', gap: 14,
                  transition: 'background 0.15s',
                }}
              >
                <div
                  style={{
                    width: 36, height: 36, borderRadius: 9, flexShrink: 0, marginTop: 2,
                    background: 'rgba(99,102,241,0.1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <Tag size={16} color="#6366f1" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#334155', fontFamily: 'monospace' }}>
                      {String(t.id).slice(0, 8)}
                    </span>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{t.title}</span>
                  </div>
                  <div style={{ fontSize: 13, color: '#64748b', marginBottom: 8, lineHeight: 1.5 }}>{t.description}</div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <StatusPill status={t.status} />
                    <PriorityBadge priority={t.priority} />
                    <span style={{ fontSize: 12, color: '#334155', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={10} />
                      {t.created_at ? new Date(t.created_at).toLocaleString() : ''}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </GlassCard>
      </div>

      {/* ── New Ticket Modal ───────────────────────────────── */}
      {showModal && (
        <div className="modal-overlay">
          <GlassCard
            className="animate-scale-in"
            style={{ width: '100%', maxWidth: 520, padding: 32, borderColor: 'rgba(99,102,241,0.22)' }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 4px', letterSpacing: '-0.02em' }}>Raise a new ticket</h3>
                <p style={{ fontSize: 13, color: '#475569', margin: 0 }}>Tell us what's going on — we'll get right on it.</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="btn-ghost"
                style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, padding: 0 }}
              >
                <X size={15} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, color: '#64748b', display: 'block', marginBottom: 6 }}>Issue title *</label>
                <input
                  value={form.title}
                  onChange={(e) => updateForm('title', e.target.value)}
                  placeholder="Brief summary of the problem"
                  style={inputStyle}
                />
              </div>

              <div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 500, color: '#64748b', display: 'block', marginBottom: 6 }}>Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => updateForm('priority', e.target.value)}
                    style={selectStyle}
                  >
                    {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 500, color: '#64748b', display: 'block', marginBottom: 6 }}>Description *</label>
                <textarea
                  value={form.desc}
                  onChange={(e) => updateForm('desc', e.target.value)}
                  placeholder="Steps to reproduce, what you expected, what happened instead…"
                  style={{
                    ...inputStyle,
                    minHeight: 90,
                    resize: 'vertical',
                    lineHeight: 1.6,
                  }}
                />
              </div>

              <div
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '10px 14px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px dashed rgba(255,255,255,0.09)',
                  borderRadius: 9, cursor: 'pointer',
                }}
              >
                <Paperclip size={14} color="#334155" />
                <span style={{ fontSize: 13, color: '#334155' }}>Attach a screenshot or file (optional)</span>
              </div>

              {formError && (
                <div
                  style={{
                    padding: '10px 14px',
                    background: 'rgba(239,68,68,0.08)',
                    border: '1px solid rgba(239,68,68,0.22)',
                    borderRadius: 9, color: '#f87171', fontSize: 12.5,
                  }}
                >
                  {formError}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
              <button
                onClick={() => setShowModal(false)}
                className="btn-ghost"
                style={{ flex: 1, fontSize: 14, padding: '11px', borderRadius: 9 }}
              >
                Cancel
              </button>
              <button
                onClick={submit}
                disabled={submitting || !form.title.trim() || !form.desc.trim()}
                className="btn-primary"
                style={{
                  flex: 2, fontSize: 14, fontWeight: 600, padding: '11px', borderRadius: 9,
                  opacity: (!form.title.trim() || !form.desc.trim()) ? 0.45 : 1,
                }}
              >
                {submitting ? <Spinner size={14} /> : <Send size={14} />}
                {submitting ? 'Submitting…' : 'Submit ticket'}
              </button>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  )
}
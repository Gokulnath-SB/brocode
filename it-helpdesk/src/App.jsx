import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabaseClient'
import LandingPage    from './views/LandingPage'
import LoginPage      from './views/LoginPage'
import EmployeePortal from './views/EmployeePortal'
import AdminDashboard from './views/AdminDashboard'

// ── LocalStorage helpers (keyed by normalized company_domain) ──────────────
function getLocalTickets(domain) {
  if (!domain) return []
  try {
    const raw = localStorage.getItem(`servicehub_tickets_${domain}`)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function saveLocalTickets(domain, tickets) {
  if (!domain) return
  try {
    localStorage.setItem(`servicehub_tickets_${domain}`, JSON.stringify(tickets))
    window.dispatchEvent(new StorageEvent('storage', {
      key: `servicehub_tickets_${domain}`,
      newValue: JSON.stringify(tickets),
    }))
  } catch (e) {
    console.error('Failed to save to localStorage:', e)
  }
}

function genTicketId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16)
  })
}

// ── Main App ──────────────────────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState('landing')
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('servicehub_user')
      return saved ? JSON.parse(saved) : null
    } catch { return null }
  })
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)

  // Restore view from persisted user on first render
  useEffect(() => {
    if (currentUser) {
      setView(currentUser.role === 'admin' ? 'admin' : 'employee')
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Fetch tickets (DB + LocalStorage merge) ────────────────────────────
  const fetchTickets = useCallback(async (user) => {
    if (!user?.company_domain) return
    setLoading(true)
    setError(null)

    const domain = user.company_domain

    // 1. Always load from LocalStorage first for instant display
    const localTickets = getLocalTickets(domain)

    let dbTickets = []
    try {
      const { data, error: fetchErr } = await supabase
        .from('tickets')
        .select('*')
        .eq('company_domain', domain)           // strict domain scoping
        .order('created_at', { ascending: false })

      if (!fetchErr && Array.isArray(data)) {
        dbTickets = data
      } else if (fetchErr) {
        console.warn('Supabase fetch warning:', fetchErr.message)
        setError('Could not refresh tickets from server — showing cached data.')
      }
    } catch (err) {
      console.warn('Supabase offline, using localStorage only:', err.message)
    }

    // 2. Merge: DB rows take precedence over locally-created rows
    const ticketMap = new Map()
    localTickets.forEach((t) => ticketMap.set(String(t.id), t))
    dbTickets.forEach((t) => ticketMap.set(String(t.id), t))

    const allWorkspaceTickets = Array.from(ticketMap.values()).sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    )

    // 3. Save merged list back to localStorage
    saveLocalTickets(domain, allWorkspaceTickets)

    // 4. RBAC: Admins see all; Employees see only their own
    const visible = user.role === 'admin'
      ? allWorkspaceTickets
      : allWorkspaceTickets.filter(
          (t) =>
            String(t.created_by) === String(user.id) ||
            (t.created_by_email && t.created_by_email === user.email)
        )

    setTickets(visible)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (currentUser) fetchTickets(currentUser)
  }, [currentUser, fetchTickets])

  // ── Cross-tab sync via storage events ─────────────────────────────────
  useEffect(() => {
    if (!currentUser) return
    const domain = currentUser.company_domain

    const onStorage = (e) => {
      if (e.key === `servicehub_tickets_${domain}`) {
        try {
          const allTickets = JSON.parse(e.newValue || '[]')
          const visible = currentUser.role === 'admin'
            ? allTickets
            : allTickets.filter(
                (t) =>
                  String(t.created_by) === String(currentUser.id) ||
                  (t.created_by_email && t.created_by_email === currentUser.email)
              )
          setTickets(visible)
        } catch {}
      }
    }

    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [currentUser])

  // ── Supabase Realtime subscription ─────────────────────────────────────
  // FIX: Filter at the channel level by company_domain so we only receive
  //      events for this workspace, not all tickets across all tenants.
  useEffect(() => {
    if (!currentUser?.company_domain) return

    const domain = currentUser.company_domain

    const channel = supabase
      .channel(`tickets-${domain}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tickets',
          filter: `company_domain=eq.${domain}`,  // server-side filter
        },
        (payload) => {
          const { eventType, new: newRow, old: oldRow } = payload

          setTickets((prev) => {
            let updated = [...prev]

            if (eventType === 'INSERT') {
              const isVisible = currentUser.role === 'admin'
                || String(newRow.created_by) === String(currentUser.id)
                || newRow.created_by_email === currentUser.email

              if (isVisible && !prev.some((t) => String(t.id) === String(newRow.id))) {
                updated = [newRow, ...prev]
              }
            } else if (eventType === 'UPDATE') {
              updated = prev.map((t) => String(t.id) === String(newRow.id) ? newRow : t)
            } else if (eventType === 'DELETE') {
              updated = prev.filter((t) => String(t.id) !== String(oldRow.id))
            }

            // Sync localStorage
            const allLocal = getLocalTickets(domain)
            const localMap = new Map(allLocal.map((t) => [String(t.id), t]))
            updated.forEach((t) => localMap.set(String(t.id), t))
            saveLocalTickets(domain, Array.from(localMap.values()))

            return updated
          })
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [currentUser])

  // ── Create ticket ──────────────────────────────────────────────────────
  const createTicket = async ({ title, description, priority }) => {
    if (!currentUser) return { error: 'Not logged in' }

    const domain   = currentUser.company_domain
    const ticketId = genTicketId()

    const newTicket = {
      id:               ticketId,
      title,
      description,
      priority:         priority || 'Medium',
      status:           'Open',
      company_domain:   domain,                  // always from the logged-in user's profile
      created_by:       currentUser.id,
      created_by_email: currentUser.email,
      created_by_name:  currentUser.name,
      assigned_to:      null,
      created_at:       new Date().toISOString(),
    }

    // 1. Instant UI update
    setTickets((prev) => [newTicket, ...prev])

    // 2. Save to localStorage
    const existingLocal = getLocalTickets(domain)
    saveLocalTickets(domain, [newTicket, ...existingLocal.filter((t) => String(t.id) !== ticketId)])

    // 3. Background sync to Supabase
    try {
      const { data, error: insertErr } = await supabase
        .from('tickets')
        .insert([newTicket])
        .select()

      if (!insertErr && data?.[0]) {
        const confirmed = data[0]
        setTickets((prev) => prev.map((t) => String(t.id) === ticketId ? confirmed : t))
        const refreshedLocal = getLocalTickets(domain).map((t) =>
          String(t.id) === ticketId ? confirmed : t
        )
        saveLocalTickets(domain, refreshedLocal)
      } else if (insertErr) {
        console.warn('Supabase insert warning (ticket saved locally):', insertErr.message)
      }
    } catch (err) {
      console.warn('Supabase offline, ticket saved locally:', err.message)
    }

    return { data: [newTicket] }
  }

  // ── Update ticket status (Admin) ───────────────────────────────────────
  const updateTicketStatus = async (ticketId, newStatus) => {
    if (!currentUser) return { error: 'Not logged in' }
    const domain = currentUser.company_domain

    // 1. Optimistic state update
    setTickets((prev) =>
      prev.map((t) => String(t.id) === String(ticketId) ? { ...t, status: newStatus } : t)
    )

    // 2. Update localStorage
    const local = getLocalTickets(domain)
    saveLocalTickets(domain, local.map((t) =>
      String(t.id) === String(ticketId) ? { ...t, status: newStatus } : t
    ))

    // 3. Sync to Supabase
    try {
      const { error: updateErr } = await supabase
        .from('tickets')
        .update({ status: newStatus })
        .eq('id', ticketId)
        .eq('company_domain', domain)   // extra safety: only update own-domain rows

      if (updateErr) {
        console.warn('Supabase update warning (status saved locally):', updateErr.message)
      }
    } catch (err) {
      console.warn('Supabase offline, status saved locally:', err.message)
    }

    return { success: true }
  }

  // ── Auth handlers ──────────────────────────────────────────────────────
  const handleLoginEmployee = (user) => {
    setCurrentUser(user)
    try { localStorage.setItem('servicehub_user', JSON.stringify(user)) } catch {}
    setView('employee')
  }

  const handleLoginAdmin = (user) => {
    setCurrentUser(user)
    try { localStorage.setItem('servicehub_user', JSON.stringify(user)) } catch {}
    setView('admin')
  }

  const handleLogout = async () => {
    try { await supabase.auth.signOut() } catch {}
    setCurrentUser(null)
    try { localStorage.removeItem('servicehub_user') } catch {}
    setTickets([])
    setError(null)
    setView('landing')
  }

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <>
      {view === 'landing' && <LandingPage onLogin={() => setView('login')} />}

      {view === 'login' && (
        <LoginPage
          onLoginEmployee={handleLoginEmployee}
          onLoginAdmin={handleLoginAdmin}
          onBack={() => setView('landing')}
        />
      )}

      {view === 'employee' && (
        <EmployeePortal
          currentUser={currentUser}
          tickets={tickets}
          loading={loading}
          error={error}
          onCreateTicket={createTicket}
          onLogout={handleLogout}
        />
      )}

      {view === 'admin' && (
        <AdminDashboard
          currentUser={currentUser}
          tickets={tickets}
          loading={loading}
          error={error}
          onUpdateStatus={updateTicketStatus}
          onRefresh={() => fetchTickets(currentUser)}
          onLogout={handleLogout}
        />
      )}
    </>
  )
}

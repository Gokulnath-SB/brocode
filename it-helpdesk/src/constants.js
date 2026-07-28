export const PRIORITY_COLORS = {
  Low:    { text: '#4ade80', bg: 'rgba(74,222,128,0.15)', border: 'rgba(74,222,128,0.3)' },
  Medium: { text: '#fb923c', bg: 'rgba(251,146,60,0.15)', border: 'rgba(251,146,60,0.3)' },
  High:   { text: '#f87171', bg: 'rgba(248,113,113,0.15)', border: 'rgba(248,113,113,0.3)' },
}

export const STATUS_COLORS = {
  Open:          { text: '#818cf8', bg: 'rgba(99,102,241,0.15)', border: 'rgba(99,102,241,0.3)' },
  'In Progress': { text: '#fbbf24', bg: 'rgba(245,158,11,0.15)', border: 'rgba(245,158,11,0.3)' },
  Resolved:      { text: '#34d399', bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.3)' },
}

export const KANBAN_COLUMNS = ['Open', 'In Progress', 'Resolved']

export const INITIAL_TICKETS = [
  {
    id: 'TICK-101',
    title: 'VPN connection dropping intermittently on macOS Sonoma',
    description: 'User reports VPN disconnects every 15-20 minutes when connected to US-West gateway.',
    priority: 'High',
    status: 'In Progress',
    created_at: new Date().toISOString(),
  },
  {
    id: 'TICK-102',
    title: 'Request for Okta SSO integration on Figma enterprise',
    description: 'Design team needs SSO login configured for new contractors.',
    priority: 'Medium',
    status: 'Open',
    created_at: new Date().toISOString(),
  },
  {
    id: 'TICK-103',
    title: 'MacBook Pro M3 battery draining rapidly post update',
    description: 'Battery drops from 100% to 20% in 2 hours. Diagnostics pending.',
    priority: 'Low',
    status: 'Resolved',
    created_at: new Date().toISOString(),
  },
]

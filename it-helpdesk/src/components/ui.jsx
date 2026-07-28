import { Circle, Activity, CheckCircle2 } from 'lucide-react'
import { PRIORITY_COLORS, STATUS_COLORS } from '../constants'

/* ── Glass card wrapper ──────────────────────────────────────── */
export function GlassCard({ children, style = {}, className = '', onClick }) {
  return (
    <div
      className={`glass-card ${className}`}
      style={style}
      onClick={onClick}
    >
      {children}
    </div>
  )
}

/* ── Avatar circle ───────────────────────────────────────────── */
export function Avatar({ initials, size = 36, color = '#6366f1' }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: color + '33',
        border: `1.5px solid ${color}55`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.35,
        fontWeight: 600,
        color,
        flexShrink: 0,
        letterSpacing: '0.02em',
      }}
    >
      {initials}
    </div>
  )
}

/* ── Priority badge ──────────────────────────────────────────── */
export function PriorityBadge({ priority }) {
  const c = PRIORITY_COLORS[priority] || PRIORITY_COLORS.Low
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: 20,
        background: c.bg,
        color: c.text,
        border: `1px solid ${c.border}`,
        letterSpacing: '0.04em',
        whiteSpace: 'nowrap',
      }}
    >
      {priority}
    </span>
  )
}

/* ── Status pill ─────────────────────────────────────────────── */
export function StatusPill({ status }) {
  const c = STATUS_COLORS[status] || { bg: 'rgba(148,163,184,0.15)', text: '#94a3b8' }
  const icons = { Open: Circle, 'In Progress': Activity, Resolved: CheckCircle2 }
  const Icon = icons[status] || Circle
  return (
    <span
      style={{
        fontSize: 12,
        fontWeight: 500,
        padding: '3px 10px',
        borderRadius: 20,
        background: c.bg,
        color: c.text,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        whiteSpace: 'nowrap',
      }}
    >
      <Icon size={11} />
      {status}
    </span>
  )
}

/* ── Spinner ─────────────────────────────────────────────────── */
export function Spinner({ size = 14 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className="animate-spin-custom"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  )
}

/* ── Logo mark ───────────────────────────────────────────────── */
export function LogoMark({ size = 28 }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.25,
        background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg
        width={size * 0.56}
        height={size * 0.56}
        viewBox="0 0 16 16"
        fill="none"
        stroke="white"
        strokeWidth={1.6}
        strokeLinecap="round"
      >
        <rect x="2" y="2" width="12" height="12" rx="2" />
        <path d="M5 6h4M5 9h6M5 12h3" />
      </svg>
    </div>
  )
}

/* ── Section divider ─────────────────────────────────────────── */
export function Divider() {
  return (
    <div
      style={{
        height: 1,
        background: 'rgba(255,255,255,0.05)',
        margin: '0',
      }}
    />
  )
}

/* ── Ambient blobs (background decoration) ───────────────────── */
export function AmbientBackground({ variant = 'default' }) {
  const configs = {
    default: [
      { top: '-20%', left: '-10%', size: 600, color: 'rgba(99,102,241,0.12)' },
      { top: '10%',  right: '-15%', size: 500, color: 'rgba(6,182,212,0.08)' },
      { bottom: '10%', left: '20%', size: 400, color: 'rgba(139,92,246,0.06)' },
    ],
    auth: [
      { top: '20%',    left: '15%',  size: 400, color: 'rgba(99,102,241,0.1)' },
      { bottom: '20%', right: '10%', size: 300, color: 'rgba(6,182,212,0.08)' },
    ],
    employee: [
      { top: 0, right: 0, size: 500, color: 'rgba(6,182,212,0.06)' },
    ],
    admin: [
      { top: 0,    left: 0,  size: 600, color: 'rgba(99,102,241,0.07)' },
      { bottom: 0, right: 0, size: 400, color: 'rgba(139,92,246,0.05)' },
    ],
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
      {(configs[variant] || configs.default).map((b, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: b.top,
            left: b.left,
            right: b.right,
            bottom: b.bottom,
            width: b.size,
            height: b.size,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${b.color} 0%, transparent 70%)`,
          }}
        />
      ))}
    </div>
  )
}

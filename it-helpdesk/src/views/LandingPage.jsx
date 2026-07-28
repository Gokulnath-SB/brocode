import { useState } from 'react'
import {
  TicketCheck, Star, LayoutGrid, Users, ArrowRight,
  Sparkles, TrendingUp, Zap, Shield, BarChart3,
  Globe, Lock, Award, Menu, X, Check, FileText,
  Building2, HelpCircle, Search, Mail, CheckCircle2,
} from 'lucide-react'
import { GlassCard, AmbientBackground } from '../components/ui'
import { INITIAL_TICKETS, KANBAN_COLUMNS, PRIORITY_COLORS } from '../constants'

const FEATURES = [
  { icon: Sparkles,   title: 'AI Ticket Triage',      color: '#6366f1', desc: 'Auto-classify and route tickets to the right team with 97% accuracy.' },
  { icon: TrendingUp, title: 'SLA Tracking',           color: '#06b6d4', desc: 'Real-time breach alerts and escalation workflows built in.' },
  { icon: Zap,        title: 'Instant Resolution',     color: '#8b5cf6', desc: 'Knowledge base surfaced at point of contact, not after 3 emails.' },
  { icon: Shield,     title: 'Enterprise Security',    color: '#10b981', desc: 'SOC 2 Type II, SSO, and per-tenant data isolation.' },
  { icon: BarChart3,  title: 'Live Analytics',         color: '#f59e0b', desc: 'Resolution rates, engineer load, and SLA health on one screen.' },
  { icon: Users,      title: 'Team Coordination',      color: '#ec4899', desc: 'Kanban boards, engineer assignment, and workload balancing.' },
]

const TRUST_BADGES = [
  { icon: Shield, label: 'SOC 2 Type II Certified' },
  { icon: Globe,  label: 'GDPR Compliant' },
  { icon: Award,  label: '99.9% Uptime SLA' },
  { icon: Lock,   label: 'End-to-End Encrypted' },
]

const KPI_PREVIEW = [
  { label: 'Open tickets',      value: '47',   color: '#6366f1' },
  { label: 'Avg resolution',    value: '2.4h', color: '#06b6d4' },
  { label: 'SLA compliance',    value: '94%',  color: '#10b981' },
  { label: 'Engineers on duty', value: '8',    color: '#8b5cf6' },
]

const DOC_ARTICLES = [
  {
    id: 'quickstart',
    category: 'getting-started',
    title: 'ServiceHub Quickstart Guide',
    desc: 'Get your IT workspace set up, invite engineers, and start handling tickets in under 5 minutes.',
    content: `### 1. Account Setup & Workspaces
ServiceHub separates your support organization into tenant workspaces based on company domains. When employees log in with your email domain (e.g., @acme.com), they are automatically grouped into your workspace.

### 2. Employee Portal vs Admin Dashboard
- **Employee Portal**: Simplified interface for employees to submit tickets, track live status, and access knowledge base articles.
- **Admin Dashboard**: Full IT command center featuring a real-time Kanban board, priority badges, and SLA indicators.

### 3. Realtime Updates
ServiceHub uses Supabase realtime PostgreSQL changes. Any ticket created by an employee immediately appears on the Admin Kanban board without requiring a page refresh.`,
  },
  {
    id: 'ai-triage',
    category: 'triage',
    title: 'AI Ticket Classification & SLA Rules',
    desc: 'Learn how automated priority scoring and SLA breach alerts prioritize urgent tickets.',
    content: `### Priority Scoring Rules
ServiceHub evaluates ticket titles and descriptions to assign Low, Medium, or High priority:
- **High Priority**: Server outages, hardware failures, blocking security issues.
- **Medium Priority**: Software access requests, printer setup, VPN connectivity.
- **Low Priority**: General inquiries, feature requests, routine equipment replacement.

### SLA Timeframes
- **High**: 2-hour response target.
- **Medium**: 8-hour response target.
- **Low**: 24-hour response target.`,
  },
  {
    id: 'supabase-sync',
    category: 'supabase',
    title: 'Supabase Data Model & Realtime Architecture',
    desc: 'Detailed overview of the database schemas, Row-Level Security, and subscription channels.',
    content: `### Schema Overview
The central \`tickets\` table contains:
- \`id\`: UUID / auto-increment identifier
- \`title\`: Short description of issue
- \`description\`: Detailed text body
- \`priority\`: Low | Medium | High
- \`status\`: Open | In Progress | Resolved
- \`company_domain\`: Tenant isolation identifier
- \`created_by\`: User ID reference
- \`created_at\`: Timestamp

### Multi-Tenant Isolation
All queries strictly filter by \`company_domain = user.company_domain\` to ensure zero data leakage across different companies.`,
  },
]

export default function LandingPage({ onLogin }) {
  const [hovered, setHovered]           = useState(null)
  const [activeModal, setActiveModal]   = useState(null) // 'docs' | 'enterprise'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [annualBilling, setAnnualBilling] = useState(true)
  const [docsSearch, setDocsSearch]     = useState('')
  const [selectedDocId, setSelectedDocId] = useState('quickstart')
  const [demoForm, setDemoForm]         = useState({ name: '', email: '', company: '', submitted: false })

  const scrollToSection = (id) => {
    setMobileMenuOpen(false)
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleNavAction = (item) => {
    if (item === 'Product') {
      scrollToSection('product')
    } else if (item === 'Pricing') {
      scrollToSection('pricing')
    } else if (item === 'Docs') {
      setActiveModal('docs')
    } else if (item === 'Enterprise') {
      scrollToSection('enterprise')
    }
    setMobileMenuOpen(false)
  }

  const handleDemoSubmit = (e) => {
    e.preventDefault()
    if (!demoForm.name || !demoForm.email) return
    setDemoForm((prev) => ({ ...prev, submitted: true }))
  }

  const activeDoc = DOC_ARTICLES.find((d) => d.id === selectedDocId) || DOC_ARTICLES[0]

  const filteredDocs = DOC_ARTICLES.filter(
    (d) =>
      d.title.toLowerCase().includes(docsSearch.toLowerCase()) ||
      d.desc.toLowerCase().includes(docsSearch.toLowerCase())
  )

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#080c14',
        color: '#e2e8f0',
        overflowX: 'hidden',
      }}
    >
      <AmbientBackground variant="default" />

      {/* ── Sticky Nav ─────────────────────────────────────────────── */}
      <nav
        className="nav-sticky"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 48px',
          background: 'rgba(8, 12, 20, 0.9)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <div
          onClick={() => scrollToSection('hero')}
          style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
        >
          <div
            style={{
              width: 32, height: 32, borderRadius: 8,
              background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <TicketCheck size={18} color="white" />
          </div>
          <span style={{ fontWeight: 700, fontSize: 18, letterSpacing: '-0.02em' }}>
            ServiceHub
          </span>
          <span
            style={{
              fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4,
              background: 'rgba(99,102,241,0.2)', color: '#818cf8',
              letterSpacing: '0.06em', marginLeft: 4,
            }}
          >
            PRO
          </span>
        </div>

        {/* Desktop Nav Links */}
        <div
          className="nav-desktop-links"
          style={{ display: 'flex', gap: 6, alignItems: 'center' }}
        >
          {['Product', 'Pricing', 'Docs', 'Enterprise'].map((item) => (
            <button
              key={item}
              onClick={() => handleNavAction(item)}
              style={{
                background: 'none', border: 'none', color: '#94a3b8',
                fontSize: 14, fontWeight: 500, padding: '8px 16px',
                cursor: 'pointer', borderRadius: 8,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = '#f8fafc'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
              onMouseLeave={(e) => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.background = 'none' }}
            >
              {item}
            </button>
          ))}
          <button
            onClick={onLogin}
            style={{
              marginLeft: 12,
              background: 'rgba(99,102,241,0.15)',
              border: '1px solid rgba(99,102,241,0.4)',
              color: '#818cf8', fontSize: 14, fontWeight: 600,
              padding: '8px 20px', borderRadius: 8, cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(99,102,241,0.25)' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(99,102,241,0.15)' }}
          >
            Login
          </button>
        </div>

        {/* Mobile Nav Toggle */}
        <button
          className="nav-mobile-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
          style={{
            display: 'none',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.12)',
            color: '#e2e8f0',
            padding: '8px',
            borderRadius: 8,
            cursor: 'pointer',
          }}
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          style={{
            position: 'fixed', top: 65, left: 0, right: 0, zIndex: 99,
            background: '#0d1117', borderBottom: '1px solid rgba(255,255,255,0.1)',
            padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12,
            boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
          }}
        >
          {['Product', 'Pricing', 'Docs', 'Enterprise'].map((item) => (
            <button
              key={item}
              onClick={() => handleNavAction(item)}
              style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.06)',
                color: '#e2e8f0', fontSize: 15, fontWeight: 500,
                padding: '12px 16px', borderRadius: 8, cursor: 'pointer',
                textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}
            >
              {item}
              <ArrowRight size={16} color="#64748b" />
            </button>
          ))}
          <button
            onClick={() => { setMobileMenuOpen(false); onLogin(); }}
            className="btn-primary"
            style={{ fontSize: 15, fontWeight: 600, padding: '12px 20px', marginTop: 8 }}
          >
            Login to Workspace
          </button>
        </div>
      )}

      {/* ── Hero ────────────────────────────────────────────── */}
      <div
        id="hero"
        style={{
          position: 'relative', zIndex: 1,
          maxWidth: 1100, margin: '0 auto',
          padding: '80px 48px 60px',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '6px 14px', borderRadius: 20,
              background: 'rgba(99,102,241,0.1)',
              border: '1px solid rgba(99,102,241,0.2)',
              marginBottom: 28, fontSize: 13, color: '#818cf8', fontWeight: 500,
            }}
          >
            <Star size={12} fill="#818cf8" />
            New: AI-powered first-contact resolution
          </div>

          <h1
            style={{
              fontSize: 'clamp(40px, 6vw, 72px)',
              fontWeight: 800, lineHeight: 1.08,
              letterSpacing: '-0.04em', margin: '0 0 20px',
            }}
          >
            IT support that moves
            <br />
            <span
              style={{
                background: 'linear-gradient(90deg, #6366f1, #06b6d4, #8b5cf6)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              at the speed of work
            </span>
          </h1>

          <p
            style={{
              fontSize: 19, color: '#64748b',
              maxWidth: 560, margin: '0 auto 44px',
              lineHeight: 1.6, fontWeight: 400,
            }}
          >
            From ticket raised to ticket closed — ServiceHub gives IT teams and
            employees one shared workspace that actually resolves issues.
          </p>

          <div
            className="hero-cta-row"
            style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}
          >
            <button
              onClick={onLogin}
              className="btn-primary"
              style={{ fontSize: 15, fontWeight: 600, padding: '13px 28px', borderRadius: 10, boxShadow: '0 0 32px rgba(99,102,241,0.35)' }}
            >
              <LayoutGrid size={16} />
              Launch Workspace
              <ArrowRight size={15} />
            </button>
            <button
              onClick={onLogin}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#cbd5e1', fontSize: 15, fontWeight: 500,
                padding: '13px 28px', borderRadius: 10, cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              <Users size={16} />
              Employee Portal
            </button>
          </div>
        </div>

        {/* Product / Dashboard preview graphic */}
        <div id="product" style={{ marginTop: 72, position: 'relative' }}>
          <div
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: 16, padding: 24,
              boxShadow: '0 40px 80px rgba(0,0,0,0.5)',
            }}
          >
            {/* KPI row */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
              {KPI_PREVIEW.map((m) => (
                <GlassCard key={m.label} style={{ flex: 1, padding: '14px 16px' }}>
                  <div
                    style={{
                      fontSize: 10, color: '#475569', fontWeight: 600,
                      marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em',
                    }}
                  >
                    {m.label}
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: m.color }}>{m.value}</div>
                </GlassCard>
              ))}
            </div>

            {/* Mini Kanban */}
            <div style={{ display: 'flex', gap: 10 }}>
              {KANBAN_COLUMNS.map((col) => (
                <div
                  key={col}
                  style={{
                    flex: 1,
                    background: 'rgba(255,255,255,0.02)',
                    borderRadius: 10, padding: '10px 8px',
                  }}
                >
                  <div
                    style={{
                      fontSize: 10, fontWeight: 700, color: '#334155',
                      marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.07em',
                    }}
                  >
                    {col}
                  </div>
                  {INITIAL_TICKETS.filter((t) => t.status === col)
                    .slice(0, 2)
                    .map((t) => (
                      <div
                        key={t.id}
                        style={{
                          background: 'rgba(255,255,255,0.04)',
                          borderRadius: 7, padding: '7px 9px', marginBottom: 5,
                          borderLeft: `2px solid ${PRIORITY_COLORS[t.priority]?.text || '#475569'}`,
                        }}
                      >
                        <div style={{ fontSize: 9, fontWeight: 700, color: '#334155', fontFamily: 'monospace' }}>{t.id}</div>
                        <div style={{ fontSize: 11, color: '#e2e8f0', marginTop: 2, lineHeight: 1.3 }}>{t.title}</div>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          </div>
          <div
            style={{
              position: 'absolute', bottom: -1, left: 0, right: 0, height: 80,
              background: 'linear-gradient(transparent, #080c14)',
              borderRadius: '0 0 16px 16px',
            }}
          />
        </div>

        {/* Features grid */}
        <div style={{ marginTop: 100, textAlign: 'center' }}>
          <p
            style={{
              fontSize: 12, fontWeight: 700, color: '#334155',
              letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 12,
            }}
          >
            Everything your IT org needs
          </p>
          <h2
            style={{
              fontSize: 'clamp(28px, 4vw, 38px)',
              fontWeight: 700, letterSpacing: '-0.03em', marginBottom: 50,
            }}
          >
            Built for how IT teams actually work
          </h2>

          <div
            className="feature-grid"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}
          >
            {FEATURES.map((f, i) => {
              const Icon = f.icon
              return (
                <GlassCard
                  key={i}
                  style={{
                    padding: 24,
                    textAlign: 'left',
                    cursor: 'default',
                    transition: 'all 0.2s',
                    transform: hovered === i ? 'translateY(-4px)' : 'none',
                    borderColor: hovered === i ? `${f.color}44` : 'rgba(255,255,255,0.08)',
                  }}
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <div
                    style={{
                      width: 40, height: 40, borderRadius: 10,
                      background: f.color + '22',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <Icon size={20} color={f.color} />
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>{f.title}</div>
                  <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.6 }}>{f.desc}</div>
                </GlassCard>
              )
            })}
          </div>
        </div>

        {/* ── Pricing Section ─────────────────────────────────── */}
        <div id="pricing" style={{ marginTop: 120, textAlign: 'center', paddingTop: 20 }}>
          <p
            style={{
              fontSize: 12, fontWeight: 700, color: '#06b6d4',
              letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 12,
            }}
          >
            Simple, Transparent Pricing
          </p>
          <h2
            style={{
              fontSize: 'clamp(28px, 4vw, 38px)',
              fontWeight: 700, letterSpacing: '-0.03em', marginBottom: 16,
            }}
          >
            Scale your IT desk with zero hidden fees
          </h2>
          <p style={{ fontSize: 16, color: '#64748b', maxWidth: 540, margin: '0 auto 36px' }}>
            Choose the plan that fits your IT team size. Upgrade or cancel anytime.
          </p>

          {/* Toggle */}
          <div
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 12,
              padding: '6px 12px', borderRadius: 30,
              background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
              marginBottom: 48,
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 500, color: !annualBilling ? '#e2e8f0' : '#64748b' }}>
              Monthly
            </span>
            <button
              onClick={() => setAnnualBilling(!annualBilling)}
              style={{
                width: 44, height: 24, borderRadius: 12,
                background: annualBilling ? '#6366f1' : 'rgba(255,255,255,0.15)',
                border: 'none', position: 'relative', cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              <div
                style={{
                  width: 18, height: 18, borderRadius: '50%', background: 'white',
                  position: 'absolute', top: 3,
                  left: annualBilling ? 23 : 3,
                  transition: 'all 0.2s ease',
                }}
              />
            </button>
            <span style={{ fontSize: 13, fontWeight: 500, color: annualBilling ? '#e2e8f0' : '#64748b', display: 'flex', alignItems: 'center', gap: 6 }}>
              Annual
              <span style={{ fontSize: 11, background: 'rgba(16,185,129,0.15)', color: '#34d399', padding: '2px 8px', borderRadius: 10, fontWeight: 600 }}>
                Save 20%
              </span>
            </span>
          </div>

          {/* Pricing Grid */}
          <div
            style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 24, textAlign: 'left',
            }}
          >
            {/* Starter Plan */}
            <GlassCard style={{ padding: 32, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: '#e2e8f0' }}>Starter</div>
                <div style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>For small teams starting out with IT support</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: '#e2e8f0', marginBottom: 24 }}>
                  $0 <span style={{ fontSize: 14, fontWeight: 500, color: '#64748b' }}>/ forever free</span>
                </div>
                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 32px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {['Up to 3 IT Engineers', '50 active tickets / month', 'Standard Kanban board', 'Self-service Employee Portal', 'Community Support'].map((item) => (
                    <li key={item} style={{ fontSize: 13, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Check size={16} color="#06b6d4" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={onLogin}
                className="btn-ghost"
                style={{ width: '100%', padding: '12px', fontWeight: 600, fontSize: 14 }}
              >
                Get Started Free
              </button>
            </GlassCard>

            {/* Pro Plan (Featured) */}
            <GlassCard
              style={{
                padding: 32,
                display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                border: '2px solid rgba(99,102,241,0.5)',
                boxShadow: '0 0 32px rgba(99,102,241,0.2)',
                position: 'relative',
              }}
            >
              <div
                style={{
                  position: 'absolute', top: -13, right: 24,
                  background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
                  color: 'white', fontSize: 11, fontWeight: 700,
                  padding: '3px 12px', borderRadius: 12, letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                }}
              >
                Most Popular
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: '#818cf8' }}>Pro</div>
                <div style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>Full automation for growing IT departments</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: '#e2e8f0', marginBottom: 24 }}>
                  ${annualBilling ? '23' : '29'} <span style={{ fontSize: 14, fontWeight: 500, color: '#64748b' }}>/ agent / mo</span>
                </div>
                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 32px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {['Unlimited IT Engineers', 'Unlimited active tickets', 'AI Auto-Triage & Routing', 'Live SLA Breach Alerts', 'Supabase Realtime Sync', 'Priority 24/7 Support'].map((item) => (
                    <li key={item} style={{ fontSize: 13, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Check size={16} color="#818cf8" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={onLogin}
                className="btn-primary"
                style={{ width: '100%', padding: '12px', fontWeight: 600, fontSize: 14 }}
              >
                Launch Workspace
              </button>
            </GlassCard>

            {/* Enterprise Plan */}
            <GlassCard style={{ padding: 32, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: '#e2e8f0' }}>Enterprise</div>
                <div style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>Dedicated security & custom workflows for scale</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: '#e2e8f0', marginBottom: 24 }}>
                  ${annualBilling ? '63' : '79'} <span style={{ fontSize: 14, fontWeight: 500, color: '#64748b' }}>/ agent / mo</span>
                </div>
                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 32px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {['Everything in Pro', 'SOC 2 Type II & GDPR Compliant', 'Okta / SAML Single Sign-On', '99.9% Uptime SLA Agreement', 'Dedicated Account Manager', 'Custom API Access'].map((item) => (
                    <li key={item} style={{ fontSize: 13, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Check size={16} color="#10b981" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => setActiveModal('enterprise')}
                className="btn-ghost"
                style={{ width: '100%', padding: '12px', fontWeight: 600, fontSize: 14 }}
              >
                Contact Enterprise Team
              </button>
            </GlassCard>
          </div>
        </div>

        {/* ── Enterprise & Security Section ───────────────────── */}
        <div id="enterprise" style={{ marginTop: 120 }}>
          <GlassCard
            style={{
              padding: '48px 40px', textAlign: 'center',
              background: 'linear-gradient(180deg, rgba(99,102,241,0.06) 0%, rgba(8,12,20,0.4) 100%)',
              border: '1px solid rgba(99,102,241,0.2)',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 14px', borderRadius: 20, background: 'rgba(16,185,129,0.1)', color: '#34d399', fontSize: 12, fontWeight: 600, marginBottom: 16 }}>
              <Shield size={14} /> Enterprise Ready Security
            </div>
            <h2 style={{ fontSize: 'clamp(26px, 3.5vw, 36px)', fontWeight: 700, marginBottom: 16 }}>
              Built for strict compliance & enterprise peace of mind
            </h2>
            <p style={{ fontSize: 15, color: '#64748b', maxWidth: 620, margin: '0 auto 40px', lineHeight: 1.6 }}>
              Per-tenant database isolation, SOC 2 compliance, and zero shared data models keep your company data secure.
            </p>

            <div
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                gap: 40, flexWrap: 'wrap', marginBottom: 40,
              }}
            >
              {TRUST_BADGES.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: '#cbd5e1', fontWeight: 500 }}
                >
                  <Icon size={16} color="#818cf8" />
                  {label}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button
                onClick={() => setActiveModal('enterprise')}
                className="btn-primary"
                style={{ padding: '12px 24px', fontSize: 14 }}
              >
                <Building2 size={16} /> Request Enterprise Demo
              </button>
              <button
                onClick={() => setActiveModal('docs')}
                className="btn-ghost"
                style={{ padding: '12px 24px', fontSize: 14 }}
              >
                <FileText size={16} /> View Security Specs
              </button>
            </div>
          </GlassCard>
        </div>
      </div>

      {/* ── Docs Modal ──────────────────────────────────────────────── */}
      {activeModal === 'docs' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div
            className="animate-scale-in"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '90%', maxWidth: 840, maxHeight: '85vh',
              background: '#0d1117', border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column',
              boxShadow: '0 30px 60px rgba(0,0,0,0.8)',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: 'rgba(255,255,255,0.02)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <FileText size={20} color="#818cf8" />
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>ServiceHub Documentation</h3>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="btn-ghost"
                style={{ padding: 6, borderRadius: 6, display: 'flex', alignItems: 'center' }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Content Area */}
            <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
              {/* Sidebar */}
              <div
                style={{
                  width: 240, borderRight: '1px solid rgba(255,255,255,0.08)',
                  padding: 16, background: 'rgba(0,0,0,0.2)', overflowY: 'auto',
                }}
              >
                <div style={{ position: 'relative', marginBottom: 16 }}>
                  <Search size={14} color="#64748b" style={{ position: 'absolute', left: 10, top: 10 }} />
                  <input
                    type="text"
                    placeholder="Search docs..."
                    value={docsSearch}
                    onChange={(e) => setDocsSearch(e.target.value)}
                    style={{
                      width: '100%', background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8,
                      padding: '6px 10px 6px 30px', color: '#e2e8f0', fontSize: 12,
                      outline: 'none',
                    }}
                  />
                </div>

                <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                  Articles
                </div>

                {filteredDocs.map((doc) => (
                  <button
                    key={doc.id}
                    onClick={() => setSelectedDocId(doc.id)}
                    style={{
                      width: '100%', textAlign: 'left', padding: '9px 12px',
                      borderRadius: 8, border: 'none', marginBottom: 4, cursor: 'pointer',
                      fontSize: 13, fontWeight: selectedDocId === doc.id ? 600 : 400,
                      background: selectedDocId === doc.id ? 'rgba(99,102,241,0.18)' : 'transparent',
                      color: selectedDocId === doc.id ? '#818cf8' : '#94a3b8',
                      transition: 'all 0.15s',
                    }}
                  >
                    {doc.title}
                  </button>
                ))}
              </div>

              {/* Viewer */}
              <div style={{ flex: 1, padding: 28, overflowY: 'auto' }}>
                <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8, color: '#f8fafc' }}>
                  {activeDoc.title}
                </h2>
                <p style={{ fontSize: 14, color: '#64748b', marginBottom: 24, lineHeight: 1.5 }}>
                  {activeDoc.desc}
                </p>
                <div
                  style={{
                    fontSize: 13, color: '#cbd5e1', lineHeight: 1.7,
                    whiteSpace: 'pre-line', background: 'rgba(255,255,255,0.02)',
                    padding: 20, borderRadius: 10, border: '1px solid rgba(255,255,255,0.05)',
                  }}
                >
                  {activeDoc.content}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Enterprise Demo Modal ────────────────────────────────────── */}
      {activeModal === 'enterprise' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div
            className="animate-scale-in"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '90%', maxWidth: 520, background: '#0d1117',
              border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16,
              padding: 32, boxShadow: '0 30px 60px rgba(0,0,0,0.8)',
              position: 'relative',
            }}
          >
            <button
              onClick={() => setActiveModal(null)}
              className="btn-ghost"
              style={{ position: 'absolute', top: 20, right: 20, padding: 6, borderRadius: 6 }}
            >
              <X size={16} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(99,102,241,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Building2 size={18} color="#818cf8" />
              </div>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Request Enterprise Demo</h3>
            </div>

            <p style={{ fontSize: 14, color: '#64748b', marginBottom: 24, lineHeight: 1.5 }}>
              Talk with an IT Solutions Architect to discuss custom SLA enforcement, SOC2 compliance reports, and SAML SSO integration.
            </p>

            {demoForm.submitted ? (
              <div
                style={{
                  background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)',
                  borderRadius: 12, padding: 24, textAlign: 'center',
                }}
              >
                <CheckCircle2 size={36} color="#10b981" style={{ marginBottom: 12 }} />
                <h4 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700, color: '#34d399' }}>
                  Demo Request Submitted!
                </h4>
                <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>
                  Thank you {demoForm.name}. Our Enterprise Architect will reach out to <strong>{demoForm.email}</strong> within 2 business hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleDemoSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 6 }}>
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Jane Doe"
                    value={demoForm.name}
                    onChange={(e) => setDemoForm({ ...demoForm, name: e.target.value })}
                    className="field-input"
                    style={{ padding: '10px 14px', fontSize: 14 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 6 }}>
                    Work Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="jane@company.com"
                    value={demoForm.email}
                    onChange={(e) => setDemoForm({ ...demoForm, email: e.target.value })}
                    className="field-input"
                    style={{ padding: '10px 14px', fontSize: 14 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 6 }}>
                    Company / IT Team Size
                  </label>
                  <input
                    type="text"
                    placeholder="Acme Corp (50-200 employees)"
                    value={demoForm.company}
                    onChange={(e) => setDemoForm({ ...demoForm, company: e.target.value })}
                    className="field-input"
                    style={{ padding: '10px 14px', fontSize: 14 }}
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primary"
                  style={{ padding: '12px', fontSize: 14, fontWeight: 600, marginTop: 8 }}
                >
                  <Mail size={16} /> Submit Demo Request
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

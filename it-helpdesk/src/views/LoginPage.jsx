import { useState } from 'react'
import {
  TicketCheck, Building2, Mail, Lock, Eye, EyeOff,
  ArrowRight, User, Terminal, UserPlus,
} from 'lucide-react'
import { GlassCard, AmbientBackground, Spinner } from '../components/ui'
import { supabase } from '../supabaseClient'

// ── Normalise workspace input into a clean domain ─────────────────────────
// Strips protocol, www, trailing slashes, and whitespace ONLY.
// Does NOT strip the domain itself (e.g. "company.nexo.in" stays as-is).
export function normalizeCompanyDomain(workspaceInput) {
  let domain = (workspaceInput || '').trim().toLowerCase()
  domain = domain
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '')  // strip any path
    .trim()
  return domain || ''
}

export default function LoginPage({ onLoginEmployee, onLoginAdmin, onBack }) {
  const [mode, setMode]           = useState('login') // 'login' | 'signup'
  const [workspace, setWorkspace] = useState('')
  const [name, setName]           = useState('')
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [role, setRole]           = useState('employee') // 'employee' | 'admin'
  const [loadingRole, setLoadingRole] = useState(null)
  const [showPass, setShowPass]   = useState(false)
  const [focused, setFocused]     = useState(null)
  const [authError, setAuthError] = useState(null)

  const routeUser = (profile) => {
    if (profile.role === 'admin') onLoginAdmin(profile)
    else onLoginEmployee(profile)
  }

  // ── Sign In ──────────────────────────────────────────────────────────────
  const signInWithEmail = async () => {
    setAuthError(null)
    if (!workspace.trim()) {
      setAuthError('Enter your company workspace domain (e.g. company.nexo.in).')
      return
    }
    if (!email.trim() || !password) {
      setAuthError('Enter your work email and password to sign in.')
      return
    }
    setLoadingRole('form')

    // 1. Authenticate with Supabase
    let authData = null
    let authErr  = null
    try {
      const res = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })
      authData = res.data
      authErr  = res.error
    } catch (err) {
      console.warn('Supabase auth network error:', err)
      setLoadingRole(null)
      setAuthError('Network error — please check your connection and try again.')
      return
    }

    if (authErr) {
      setLoadingRole(null)
      setAuthError(authErr.message || 'Invalid email or password.')
      return
    }

    // 2. Fetch the canonical profile from the users table
    //    This is where the correct company_domain lives — never derive it from email.
    let profile = null
    try {
      const { data, error: profileErr } = await supabase
        .from('users')
        .select('*')
        .eq('id', authData.user.id)
        .single()

      if (profileErr) throw profileErr
      profile = data
    } catch (e) {
      console.warn('Could not fetch user profile:', e)
      setLoadingRole(null)
      setAuthError('Account found but profile is missing. Please contact your IT Admin.')
      return
    }

    // 3. Validate that the workspace the user typed matches their stored domain
    const enteredDomain = normalizeCompanyDomain(workspace)
    if (profile.company_domain && enteredDomain &&
        profile.company_domain !== enteredDomain) {
      setLoadingRole(null)
      setAuthError(
        `Workspace mismatch. Your account belongs to "${profile.company_domain}".`
      )
      return
    }

    setLoadingRole(null)
    routeUser({
      id:             profile.id,
      name:           profile.name,
      email:          profile.email,
      role:           profile.role,        // use DB role, not UI toggle
      company_domain: profile.company_domain, // use exact DB value
    })
  }

  // ── Sign Up ──────────────────────────────────────────────────────────────
  const signUpWithEmail = async () => {
    setAuthError(null)
    if (!workspace.trim()) {
      setAuthError('Enter your company workspace domain (e.g. company.nexo.in).')
      return
    }
    if (!name.trim() || !email.trim() || !password) {
      setAuthError('Fill in your name, work email, and a password.')
      return
    }
    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters.')
      return
    }

    const companyDomain = normalizeCompanyDomain(workspace)
    if (!companyDomain) {
      setAuthError('Enter a valid workspace domain (e.g. company.nexo.in).')
      return
    }

    setLoadingRole('form')

    // 1. Create auth user
    let authData = null
    let authErr  = null
    try {
      const res = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
      })
      authData = res.data
      authErr  = res.error
    } catch (err) {
      console.warn('Supabase signup network error:', err)
      setLoadingRole(null)
      setAuthError('Network error — please check your connection and try again.')
      return
    }

    if (authErr) {
      setLoadingRole(null)
      setAuthError(authErr.message || 'Could not create account. Please try again.')
      return
    }

    const userId = authData?.user?.id
    if (!userId) {
      setLoadingRole(null)
      setAuthError('Signup succeeded but no user ID was returned. Please try again.')
      return
    }

    // 2. Insert profile with the EXACT company_domain the user entered
    const newProfile = {
      id:             userId,
      name:           name.trim(),
      email:          email.trim().toLowerCase(),
      role,           // 'employee' | 'admin' from the UI toggle
      company_domain: companyDomain, // exact domain, never derived from email
    }

    try {
      const { error: insertErr } = await supabase
        .from('users')
        .insert(newProfile)

      if (insertErr) {
        // If it's a duplicate (user re-signed up) just fetch the existing row
        if (insertErr.code === '23505') {
          const { data: existingProfile } = await supabase
            .from('users')
            .select('*')
            .eq('id', userId)
            .single()
          if (existingProfile) {
            setLoadingRole(null)
            routeUser(existingProfile)
            return
          }
        }
        throw insertErr
      }
    } catch (e) {
      console.warn('Could not save user profile to DB:', e)
      setLoadingRole(null)
      setAuthError('Account created but profile save failed. Please try signing in.')
      return
    }

    setLoadingRole(null)
    routeUser(newProfile)
  }

  const handleSubmit = () => (mode === 'login' ? signInWithEmail() : signUpWithEmail())

  const fieldStyle = (fieldName) => ({
    width: '100%',
    background: 'rgba(255,255,255,0.05)',
    border: `1px solid ${focused === fieldName ? 'rgba(99,102,241,0.6)' : 'rgba(255,255,255,0.1)'}`,
    borderRadius: 10,
    padding: '11px 14px',
    color: '#e2e8f0',
    fontSize: 14,
    outline: 'none',
    transition: 'all 0.2s',
    boxSizing: 'border-box',
    boxShadow: focused === fieldName ? '0 0 0 3px rgba(99,102,241,0.1)' : 'none',
    fontFamily: 'inherit',
  })

  return (
    <div style={{ minHeight: '100vh', background: '#080c14', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#e2e8f0', padding: 24 }}>
      <AmbientBackground variant="auth" />

      <div style={{ width: '100%', maxWidth: 420, position: 'relative', zIndex: 1 }}>
        <button
          onClick={onBack}
          style={{ background: 'none', border: 'none', color: '#64748b', fontSize: 13, cursor: 'pointer', marginBottom: 28, display: 'flex', alignItems: 'center', gap: 6, padding: 0, transition: 'color 0.15s' }}
        >
          ← Back to ServiceHub
        </button>

        <GlassCard style={{ padding: 36 }}>
          {/* Logo + brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
            <div style={{ width: 36, height: 36, borderRadius: 9, background: 'linear-gradient(135deg, #6366f1, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TicketCheck size={18} color="white" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' }}>ServiceHub</div>
              <div style={{ fontSize: 11, color: '#64748b' }}>Workspace {mode === 'login' ? 'sign-in' : 'sign-up'}</div>
            </div>
          </div>

          {/* Mode toggle */}
          <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: 4, border: '1px solid rgba(255,255,255,0.06)' }}>
            {['login', 'signup'].map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setAuthError(null) }}
                style={{ flex: 1, padding: '8px 0', borderRadius: 7, border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer', background: mode === m ? 'rgba(99,102,241,0.18)' : 'transparent', color: mode === m ? '#a5b4fc' : '#475569', transition: 'all 0.15s' }}
              >
                {m === 'login' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 4 }}>
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p style={{ fontSize: 14, color: '#64748b', marginBottom: 28 }}>
            {mode === 'login' ? 'Sign in to your company workspace' : 'Set up access to your company workspace'}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Name (signup only) */}
            {mode === 'signup' && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, color: '#64748b', display: 'block', marginBottom: 6 }}>Full name</label>
                <div style={{ position: 'relative' }}>
                  <User size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                  <input value={name} onChange={(e) => setName(e.target.value)} onFocus={() => setFocused('name')} onBlur={() => setFocused(null)} style={{ ...fieldStyle('name'), paddingLeft: 36 }} placeholder="Jane Doe" />
                </div>
              </div>
            )}

            {/* Workspace domain — ALWAYS shown, always exact */}
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: '#64748b', display: 'block', marginBottom: 6 }}>
                Company workspace domain
              </label>
              <div style={{ position: 'relative' }}>
                <Building2 size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input
                  value={workspace}
                  onChange={(e) => setWorkspace(e.target.value)}
                  onFocus={() => setFocused('workspace')}
                  onBlur={() => setFocused(null)}
                  style={{ ...fieldStyle('workspace'), paddingLeft: 36, fontFamily: 'monospace' }}
                  placeholder="company.nexo.in"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
              <div style={{ fontSize: 11, color: '#334155', marginTop: 5 }}>
                All teammates must use the exact same domain to share tickets.
              </div>
            </div>

            {/* Email */}
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: '#64748b', display: 'block', marginBottom: 6 }}>Work email</label>
              <div style={{ position: 'relative' }}>
                <Mail size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} onFocus={() => setFocused('email')} onBlur={() => setFocused(null)} style={{ ...fieldStyle('email'), paddingLeft: 36 }} placeholder="you@company.nexo.in" />
              </div>
            </div>

            {/* Role (signup only) */}
            {mode === 'signup' && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, color: '#64748b', display: 'block', marginBottom: 6 }}>Role</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[
                    { key: 'employee', label: 'Employee', Icon: User,     color: '#06b6d4' },
                    { key: 'admin',    label: 'IT Admin',  Icon: Terminal, color: '#8b5cf6' },
                  ].map(({ key, label, Icon, color }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setRole(key)}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '10px 0', borderRadius: 9, cursor: 'pointer', border: `1px solid ${role === key ? color + '55' : 'rgba(255,255,255,0.08)'}`, background: role === key ? color + '14' : 'rgba(255,255,255,0.03)', color: role === key ? color : '#64748b', fontSize: 13, fontWeight: 500, transition: 'all 0.15s' }}
                    >
                      <Icon size={13} /> {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Password */}
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: '#64748b', display: 'block', marginBottom: 6 }}>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                <input type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} onFocus={() => setFocused('password')} onBlur={() => setFocused(null)} style={{ ...fieldStyle('password'), paddingLeft: 36, paddingRight: 42 }} placeholder="••••••••" />
                <button type="button" onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 2 }}>
                  {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
          </div>

          {authError && (
            <div style={{ marginTop: 14, padding: '10px 14px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.22)', borderRadius: 9, color: '#f87171', fontSize: 12.5 }}>
              {authError}
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={!!loadingRole}
            className="btn-primary"
            style={{ width: '100%', marginTop: 20, fontSize: 14, fontWeight: 600, padding: '12px', borderRadius: 10, opacity: loadingRole ? 0.7 : 1 }}
          >
            {loadingRole === 'form' ? <Spinner size={14} /> : mode === 'login' ? <ArrowRight size={15} /> : <UserPlus size={15} />}
            {loadingRole === 'form'
              ? (mode === 'login' ? 'Signing in…' : 'Creating account…')
              : (mode === 'login' ? 'Sign in' : 'Create account')}
          </button>

          <p style={{ textAlign: 'center', marginTop: 16, fontSize: 12.5, color: '#64748b' }}>
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setAuthError(null) }} style={{ background: 'none', border: 'none', color: '#818cf8', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', padding: 0 }}>
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </GlassCard>
      </div>
    </div>
  )
}

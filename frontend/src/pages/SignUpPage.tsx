import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Dna, Mail, Lock, Eye, EyeOff, Loader2, AlertCircle,
  User, ArrowRight, Stethoscope, UserCheck, Microscope
} from 'lucide-react'
import { useAuth, type User as UserType } from '../context/AuthContext'
import { clsx } from 'clsx'

const ROLES: { id: UserType['role']; label: string; desc: string; icon: React.ReactNode; active: string; inactive: string }[] = [
  {
    id: 'clinician',
    label: 'Clinician',
    desc: 'Physician, pharmacist, or other healthcare professional',
    icon: <Stethoscope className="w-5 h-5" />,
    active: 'border-brand-400 bg-brand-100 text-brand-700',
    inactive: 'border-surface-border bg-white text-ink-muted hover:border-brand-200',
  },
  {
    id: 'patient',
    label: 'Patient',
    desc: 'Individual looking to understand their genetic profile',
    icon: <UserCheck className="w-5 h-5" />,
    active: 'border-brand-400 bg-brand-100 text-brand-700',
    inactive: 'border-surface-border bg-white text-ink-muted hover:border-brand-200',
  },
  {
    id: 'researcher',
    label: 'Researcher',
    desc: 'Academic or industry researcher',
    icon: <Microscope className="w-5 h-5" />,
    active: 'border-brand-400 bg-brand-100 text-brand-700',
    inactive: 'border-surface-border bg-white text-ink-muted hover:border-brand-200',
  },
]

export default function SignUpPage() {
  const { signUp } = useAuth()
  const navigate = useNavigate()

  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [role, setRole]         = useState<UserType['role']>('patient')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  const passwordStrength = password.length === 0 ? 0 : password.length < 6 ? 1 : password.length < 10 ? 2 : 3
  const strengthLabel = ['', 'Weak', 'Fair', 'Strong']
  const strengthColor = ['', 'bg-red-400', 'bg-amber-400', 'bg-brand-400']
  const strengthText  = ['', 'text-red-500', 'text-amber-500', 'text-brand-600']

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return }
    setLoading(true)
    try {
      await signUp(name, email, password, role)
      navigate('/app', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-surface">
      {/* decorative rings */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full border border-surface-border opacity-50" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[380px] h-[380px] rounded-full border border-surface-border-light opacity-35" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-lg relative"
      >
        <div className="bg-white border border-surface-border rounded-2xl p-8 shadow-sm shadow-ink/5">

          {/* Header */}
          <div className="text-center mb-7">
            <div className="w-12 h-12 rounded-[14px] bg-brand-400 flex items-center justify-center mx-auto mb-4 shadow-sm">
              <Dna className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-[22px] font-medium text-ink tracking-tight">Create your account</h1>
            <p className="text-ink-muted text-[14px] mt-1.5">Start your personalised genomic analysis</p>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-5 text-[13px] text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Role selector */}
            <div>
              <label className="label">I am a…</label>
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map(r => (
                  <button
                    key={r.id} type="button" onClick={() => setRole(r.id)}
                    className={clsx(
                      'flex flex-col items-center gap-2 p-3 rounded-xl border text-center transition-all',
                      role === r.id ? r.active : r.inactive
                    )}
                  >
                    {r.icon}
                    <span className="text-[12px] font-medium">{r.label}</span>
                  </button>
                ))}
              </div>
              <p className="text-[12px] text-ink-muted mt-1.5">{ROLES.find(r => r.id === role)?.desc}</p>
            </div>

            {/* Full name */}
            <div>
              <label className="label">Full name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-subtle" />
                <input
                  type="text" required autoComplete="name"
                  placeholder={role === 'clinician' ? 'Dr. Jane Smith' : 'Jane Smith'}
                  value={name} onChange={e => setName(e.target.value)}
                  className="input pl-10"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="label">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-subtle" />
                <input
                  type="email" required autoComplete="email"
                  placeholder="you@example.com"
                  value={email} onChange={e => setEmail(e.target.value)}
                  className="input pl-10"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-subtle" />
                <input
                  type={showPw ? 'text' : 'password'} required autoComplete="new-password"
                  placeholder="At least 6 characters"
                  value={password} onChange={e => setPassword(e.target.value)}
                  className="input pl-10 pr-10"
                />
                <button
                  type="button" onClick={() => setShowPw(o => !o)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink transition-colors"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password.length > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex gap-1 flex-1">
                    {[1, 2, 3].map(n => (
                      <div key={n} className={clsx(
                        'h-1 flex-1 rounded-full transition-colors',
                        n <= passwordStrength ? strengthColor[passwordStrength] : 'bg-surface-border'
                      )} />
                    ))}
                  </div>
                  <span className={clsx('text-[12px] font-medium', strengthText[passwordStrength])}>
                    {strengthLabel[passwordStrength]}
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit" disabled={loading}
              className={clsx(
                'w-full flex items-center justify-center gap-2.5 py-3 rounded-full font-medium text-[14px] transition-all',
                loading
                  ? 'bg-brand-200 text-brand-400 cursor-not-allowed'
                  : 'bg-brand-400 hover:bg-brand-600 text-white shadow-sm'
              )}
            >
              {loading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating account…</>
                : <>Create Account <ArrowRight className="w-4 h-4" /></>}
            </button>

            <p className="text-[11px] text-ink-subtle text-center">
              By creating an account you agree that this is a decision-support tool only and not a substitute for clinical advice.
            </p>
          </form>

          <p className="text-center text-[13px] text-ink-muted mt-5">
            Already have an account?{' '}
            <Link to="/signin" className="text-brand-400 hover:text-brand-600 font-medium transition-colors">Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}

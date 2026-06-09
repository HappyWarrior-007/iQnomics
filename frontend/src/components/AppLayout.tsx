import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Dna, FlaskConical, FileText, BookOpen,
  LogOut, ChevronDown, Menu, X, Shield,
  User, Settings, Sparkles, Clock, ChevronRight
} from 'lucide-react'
import { clsx } from 'clsx'
import { useAuth } from '../context/AuthContext'
import { useReports } from '../hooks/useReports'

const MAIN_NAV = [
  {
    path: '/app/analyze',
    label: 'New Analysis',
    icon: FlaskConical,
    activeBg: 'bg-brand-100 border-brand-200 text-brand-700',
    hoverBg: 'hover:bg-surface hover:text-ink',
    badge: 'New',
  },
  {
    path: '/app/reports',
    label: 'My Reports',
    icon: FileText,
    activeBg: 'bg-brand-100 border-brand-200 text-brand-700',
    hoverBg: 'hover:bg-surface hover:text-ink',
    badge: null,
  },
]

const ROLE_COLORS: Record<string, string> = {
  clinician:  'bg-brand-100 text-brand-700 border-brand-200',
  patient:    'bg-brand-100 text-brand-700 border-brand-200',
  researcher: 'bg-brand-100 text-brand-700 border-brand-200',
}

const SIDEBAR_W = 'w-60'

function Sidebar({ onClose }: { onClose?: () => void }) {
  const { user, signOut } = useAuth()
  const { reports } = useReports()
  const location = useLocation()
  const navigate = useNavigate()
  const [userOpen, setUserOpen] = useState(false)

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/')
  const handleSignOut = () => { signOut(); navigate('/') }
  const recentReports = reports.slice(0, 5)

  return (
    <aside className="flex flex-col h-full bg-white border-r border-surface-border select-none">

      {/* Logo */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-surface-border shrink-0">
        <Link to="/app/analyze" onClick={onClose} className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-brand-400 flex items-center justify-center shadow-sm">
            <Dna className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-medium text-ink text-[15px] leading-none tracking-tight">
              i<span className="text-brand-400">Q</span>nomics
            </p>
            <p className="text-[11px] text-ink-subtle leading-none mt-0.5">Genomic Intelligence</p>
          </div>
        </Link>
        {onClose && (
          <button onClick={onClose} className="p-1.5 rounded-lg text-ink-subtle hover:text-ink hover:bg-surface transition-colors">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Main nav */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <p className="text-[11px] font-medium text-ink-subtle uppercase tracking-wider px-2 mb-2">Workspace</p>

        <div className="space-y-0.5">
          {MAIN_NAV.map(({ path, label, icon: Icon, activeBg, hoverBg, badge }) => {
            const active = isActive(path)
            return (
              <Link
                key={path}
                to={path}
                onClick={onClose}
                className={clsx(
                  'flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium border transition-all',
                  active
                    ? activeBg
                    : 'border-transparent text-ink-muted ' + hoverBg
                )}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </div>
                {badge && (
                  <span className="text-[10px] bg-brand-400 text-white px-1.5 py-0.5 rounded-full font-semibold">
                    {badge}
                  </span>
                )}
              </Link>
            )
          })}
        </div>

        {/* Recent Reports */}
        {recentReports.length > 0 && (
          <div className="pt-5">
            <div className="flex items-center justify-between px-2 mb-2">
              <p className="text-[11px] font-medium text-ink-subtle uppercase tracking-wider">Recent Reports</p>
              {reports.length > 5 && (
                <Link to="/app/reports" onClick={onClose}
                  className="text-[11px] text-brand-400 hover:text-brand-600 transition-colors"
                >
                  View all
                </Link>
              )}
            </div>
            <div className="space-y-0.5">
              {recentReports.map(r => {
                const isReportActive = location.search.includes(r.id)
                return (
                  <Link
                    key={r.id}
                    to={`/app/reports?id=${r.id}`}
                    onClick={onClose}
                    className={clsx(
                      'flex items-center gap-2 px-3 py-2 rounded-xl text-[12px] border transition-all group',
                      isReportActive
                        ? 'bg-brand-100 border-brand-200 text-brand-700'
                        : 'border-transparent text-ink-muted hover:bg-surface hover:text-ink'
                    )}
                  >
                    <Clock className="w-3 h-3 shrink-0 text-ink-subtle group-hover:text-brand-400" />
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-medium leading-tight">{r.result.patient_name}</p>
                      <p className="text-ink-subtle leading-tight mt-0.5 text-[11px]">
                        {new Date(r.savedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                        {' · '}{r.result.drug_recommendations.length}d / {r.result.nutrition_recommendations.length}n
                      </p>
                    </div>
                    <ChevronRight className="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </nav>

      {/* App Guide */}
      <div className="px-3 pb-3 shrink-0">
        <Link
          to="/app/guide"
          onClick={onClose}
          className={clsx(
            'flex items-center gap-2.5 w-full px-3 py-3 rounded-xl border text-[13px] font-medium transition-all group',
            isActive('/app/guide')
              ? 'bg-amber-50 border-amber-200 text-amber-700'
              : 'border-surface-border bg-surface text-ink-muted hover:bg-white hover:text-ink hover:border-surface-border-light'
          )}
        >
          <div className={clsx(
            'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors',
            isActive('/app/guide') ? 'bg-amber-100' : 'bg-white border border-surface-border group-hover:border-brand-200'
          )}>
            <BookOpen className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <p className="font-medium leading-tight">App Guide</p>
            <p className="text-[11px] text-ink-subtle leading-tight mt-0.5 truncate">How to use · data sources</p>
          </div>
          <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-400/60" />
        </Link>
      </div>

      {/* User block */}
      <div className="border-t border-surface-border px-3 py-3 shrink-0">
        <button
          onClick={() => setUserOpen(o => !o)}
          className="flex items-center gap-2.5 w-full px-2 py-2 rounded-xl hover:bg-surface transition-colors text-left"
        >
          <div className="w-8 h-8 rounded-xl bg-brand-400 flex items-center justify-center text-white font-bold text-xs shrink-0">
            {user?.initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-ink truncate leading-tight">{user?.name}</p>
            <p className="text-[11px] text-ink-subtle truncate leading-tight capitalize">{user?.role}</p>
          </div>
          <ChevronDown className={clsx('w-3.5 h-3.5 text-ink-subtle transition-transform shrink-0', userOpen && 'rotate-180')} />
        </button>

        {userOpen && (
          <div className="mt-1 bg-white border border-surface-border rounded-xl overflow-hidden shadow-lg shadow-ink/5">
            <div className="px-3 py-2 border-b border-surface-border">
              <p className="text-[11px] text-ink-subtle truncate">{user?.email}</p>
              <span className={clsx('text-[11px] font-medium px-2 py-0.5 rounded-full border mt-1 inline-block', ROLE_COLORS[user?.role || 'patient'])}>
                {user?.role}
              </span>
            </div>
            <div className="p-1">
              <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] text-ink-muted hover:text-ink hover:bg-surface transition-colors">
                <User className="w-3.5 h-3.5" /> Profile
              </button>
              <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] text-ink-muted hover:text-ink hover:bg-surface transition-colors">
                <Settings className="w-3.5 h-3.5" /> Settings
              </button>
            </div>
            <div className="p-1 border-t border-surface-border">
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] text-red-500 hover:text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen flex bg-surface">

      {/* Desktop sidebar */}
      <div className={clsx('hidden md:flex flex-col fixed inset-y-0 left-0 z-30', SIDEBAR_W)}>
        <Sidebar />
      </div>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-ink/20 backdrop-blur-sm md:hidden" onClick={() => setMobileOpen(false)} />
          <div className={clsx('fixed inset-y-0 left-0 z-50 flex flex-col md:hidden', SIDEBAR_W)}>
            <Sidebar onClose={() => setMobileOpen(false)} />
          </div>
        </>
      )}

      {/* Main area */}
      <div className={clsx('flex flex-col flex-1 min-w-0 md:ml-60')}>

        {/* Mobile top bar */}
        <header className="md:hidden sticky top-0 z-20 h-14 border-b border-surface-border bg-white/90 backdrop-blur-md flex items-center px-4 gap-3">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-surface transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-brand-400 flex items-center justify-center">
              <Dna className="w-3 h-3 text-white" />
            </div>
            <span className="font-medium text-ink text-sm">i<span className="text-brand-400">Q</span>nomics</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-surface-border py-3 px-6 text-[12px] text-ink-subtle flex items-center justify-between bg-white">
          <span>iQnomics — Decision-support only. Not clinical advice.</span>
          <span className="flex items-center gap-1 text-ink-subtle">
            <Shield className="w-3 h-3" /> Reports saved locally · not uploaded
          </span>
        </footer>
      </div>
    </div>
  )
}

import React from 'react'
import { Link } from 'react-router-dom'
import { Dna } from 'lucide-react'

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-surface">

      {/* ── Nav ── */}
      <header className="bg-white border-b border-surface-border sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-brand-400 flex items-center justify-center shadow-sm">
              <Dna className="w-4 h-4 text-white" />
            </div>
            <span className="text-[17px] font-medium tracking-tight text-ink">
              i<span className="text-brand-400">Q</span>nomics
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-7 text-[13px] text-ink-muted">
            <a href="#how-it-works" className="hover:text-ink transition-colors">How it works</a>
            <a href="#reports"      className="hover:text-ink transition-colors">Reports</a>
            <a href="#science"      className="hover:text-ink transition-colors">Science</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/signin"
              className="hidden sm:block px-4 py-1.5 text-[13px] font-medium text-ink-muted hover:text-ink transition-colors"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="px-4 py-1.5 rounded-full bg-brand-400 hover:bg-brand-600 text-white text-[12px] font-medium transition-colors"
            >
              Get early access
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* ── Footer ── */}
      <footer className="bg-white border-t border-surface-border py-5 px-6">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[13px] text-ink-muted">
            <div className="w-6 h-6 rounded-[7px] bg-brand-400 flex items-center justify-center">
              <Dna className="w-3 h-3 text-white" />
            </div>
            <span className="font-medium text-ink">iQnomics</span>
            <span className="text-brand-200">© 2025</span>
          </div>
          <div className="flex gap-5 text-[12px] text-ink-muted">
            {['Privacy', 'Terms', 'Science', 'Docs', 'Contact'].map(l => (
              <a key={l} href="#" className="hover:text-ink transition-colors">{l}</a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}

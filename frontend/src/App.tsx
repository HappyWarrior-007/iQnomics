import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'

import { AuthProvider }  from './context/AuthContext'
import ProtectedRoute    from './components/ProtectedRoute'
import MarketingLayout   from './components/MarketingLayout'
import AppLayout         from './components/AppLayout'

import LandingPage    from './pages/LandingPage'
import SignInPage     from './pages/SignInPage'
import SignUpPage     from './pages/SignUpPage'
import AnalyzePage    from './pages/AnalyzePage'
import ReportsPage    from './pages/ReportsPage'
import AppGuidePage   from './pages/AppGuidePage'

function ProtectedApp({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>

        {/* ── Public routes ──────────────────────────────────────────── */}
        <Route path="/" element={<MarketingLayout><LandingPage /></MarketingLayout>} />
        <Route path="/signin" element={<MarketingLayout><SignInPage /></MarketingLayout>} />
        <Route path="/signup" element={<MarketingLayout><SignUpPage /></MarketingLayout>} />

        {/* ── App: /app → default to New Analysis ───────────────────── */}
        <Route path="/app" element={<Navigate to="/app/analyze" replace />} />

        {/* ── Protected app routes ───────────────────────────────────── */}
        <Route path="/app/analyze" element={<ProtectedApp><AnalyzePage /></ProtectedApp>} />
        <Route path="/app/reports" element={<ProtectedApp><ReportsPage /></ProtectedApp>} />
        <Route path="/app/guide"   element={<ProtectedApp><AppGuidePage /></ProtectedApp>} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </AuthProvider>
  )
}

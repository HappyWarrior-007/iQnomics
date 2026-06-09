import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'

export interface User {
  id: string
  name: string
  email: string
  role: 'clinician' | 'patient' | 'researcher'
  initials: string
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
}

interface AuthContextValue extends AuthState {
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string, role: User['role']) => Promise<void>
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const STORAGE_KEY = 'iqnomics_user'

function makeInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

// Simulated user store — in production replace with real API calls
const DEMO_USERS: Record<string, { password: string; user: User }> = {
  'demo@iqnomics.com': {
    password: 'demo1234',
    user: { id: '1', name: 'Dr. Demo User', email: 'demo@iqnomics.com', role: 'clinician', initials: 'DD' },
  },
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, isAuthenticated: false, isLoading: true })

  // Restore session from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const user: User = JSON.parse(stored)
        setState({ user, isAuthenticated: true, isLoading: false })
        return
      }
    } catch {/* ignore */}
    setState(s => ({ ...s, isLoading: false }))
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    await new Promise(r => setTimeout(r, 600)) // simulate network

    const entry = DEMO_USERS[email.toLowerCase()]
    if (!entry || entry.password !== password) {
      throw new Error('Invalid email or password.')
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entry.user))
    setState({ user: entry.user, isAuthenticated: true, isLoading: false })
  }, [])

  const signUp = useCallback(async (name: string, email: string, _password: string, role: User['role']) => {
    await new Promise(r => setTimeout(r, 700)) // simulate network

    if (!name.trim() || !email.trim()) throw new Error('Name and email are required.')

    const user: User = {
      id: Date.now().toString(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      role,
      initials: makeInitials(name),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    setState({ user, isAuthenticated: true, isLoading: false })
  }, [])

  const signOut = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setState({ user: null, isAuthenticated: false, isLoading: false })
  }, [])

  return (
    <AuthContext.Provider value={{ ...state, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

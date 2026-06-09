import { useState, useEffect, useCallback } from 'react'
import type { AnalysisResult, SavedReport } from '../types'
import { useAuth } from '../context/AuthContext'

function storageKey(userId: string) {
  return `iqnomics_reports_${userId}`
}

function load(userId: string): SavedReport[] {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    return raw ? (JSON.parse(raw) as SavedReport[]) : []
  } catch {
    return []
  }
}

function save(userId: string, reports: SavedReport[]) {
  localStorage.setItem(storageKey(userId), JSON.stringify(reports))
}

export function useReports() {
  const { user } = useAuth()
  const [reports, setReports] = useState<SavedReport[]>([])

  // Load from localStorage whenever the user changes
  useEffect(() => {
    if (user) {
      setReports(load(user.id))
    } else {
      setReports([])
    }
  }, [user])

  const saveReport = useCallback(
    (result: AnalysisResult): SavedReport => {
      if (!user) throw new Error('Not authenticated')
      const entry: SavedReport = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        savedAt: new Date().toISOString(),
        result,
      }
      setReports(prev => {
        const updated = [entry, ...prev]
        save(user.id, updated)
        return updated
      })
      return entry
    },
    [user]
  )

  const deleteReport = useCallback(
    (id: string) => {
      if (!user) return
      setReports(prev => {
        const updated = prev.filter(r => r.id !== id)
        save(user.id, updated)
        return updated
      })
    },
    [user]
  )

  const getReport = useCallback(
    (id: string): SavedReport | undefined => reports.find(r => r.id === id),
    [reports]
  )

  return { reports, saveReport, deleteReport, getReport }
}

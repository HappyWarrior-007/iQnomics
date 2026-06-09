import React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FlaskConical, FileText, Trash2, Dna, Pill, Leaf, Clock, ChevronLeft, Shield, AlertTriangle } from 'lucide-react'
import { clsx } from 'clsx'
import { useReports } from '../hooks/useReports'
import ReportViewer from '../components/ReportViewer'
import type { SavedReport } from '../types'

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } }
const fade    = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } }

function ReportCard({ report, onDelete }: { report: SavedReport; onDelete: (id: string) => void }) {
  const { result } = report
  const avoidCount   = result.drug_recommendations.filter(d => d.classification === 'avoid').length
  const cautionCount = result.drug_recommendations.filter(d => d.classification === 'use_with_caution' || d.classification === 'consider_alternative').length
  const hasFlags     = avoidCount + cautionCount > 0

  return (
    <motion.div variants={fade} className="bg-white border border-surface-border hover:border-brand-200 rounded-2xl p-5 transition-colors">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-brand-400 flex items-center justify-center text-white font-bold text-sm shrink-0">
            {result.patient_name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-medium text-ink text-[13px]">{result.patient_name}</p>
            <p className="text-[11px] text-ink-muted mt-0.5">
              {result.patient_age ? `Age ${result.patient_age} · ` : ''}
              {result.patient_sex !== 'unknown' ? result.patient_sex : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-ink-subtle shrink-0">
          <Clock className="w-3 h-3" />
          {new Date(report.savedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {[
          { icon: Dna,  label: `${result.gene_summary.length} genes`,            cls: 'bg-surface text-ink-muted border-surface-border' },
          { icon: Pill, label: `${result.drug_recommendations.length} drugs`,    cls: 'bg-surface text-ink-muted border-surface-border' },
          { icon: Leaf, label: `${result.nutrition_recommendations.length} nutrition`, cls: 'bg-brand-100 text-brand-700 border-brand-200' },
        ].map(s => (
          <span key={s.label} className={clsx('flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full border font-medium', s.cls)}>
            <s.icon className="w-3 h-3" />{s.label}
          </span>
        ))}
        {hasFlags && (
          <span className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-600 font-medium">
            <AlertTriangle className="w-3 h-3" />
            {avoidCount + cautionCount} flag{avoidCount + cautionCount > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {result.gene_summary.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-4">
          {result.gene_summary.slice(0, 6).map(g => (
            <span key={g.gene} className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-surface border border-surface-border text-ink-muted">{g.gene}</span>
          ))}
          {result.gene_summary.length > 6 && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface border border-surface-border text-ink-subtle">+{result.gene_summary.length - 6}</span>
          )}
        </div>
      )}

      <div className="flex items-center gap-2 pt-3 border-t border-surface-border">
        <Link to={`/app/reports?id=${report.id}`}
          className="flex-1 flex items-center justify-center gap-2 bg-brand-400 hover:bg-brand-600 text-white text-[12px] font-medium px-4 py-2 rounded-xl transition-colors"
        >
          <FileText className="w-3.5 h-3.5" /> View Report
        </Link>
        <button onClick={() => onDelete(report.id)}
          className="p-2 rounded-xl text-ink-subtle hover:text-red-500 hover:bg-red-50 transition-colors" title="Delete report"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  )
}

function EmptyState() {
  return (
    <div className="text-center py-20">
      <div className="w-16 h-16 rounded-2xl bg-white border border-surface-border flex items-center justify-center mx-auto mb-4 shadow-sm">
        <FileText className="w-7 h-7 text-ink-subtle" />
      </div>
      <h3 className="text-[17px] font-medium text-ink mb-2">No reports yet</h3>
      <p className="text-ink-muted text-[13px] mb-6 max-w-sm mx-auto">
        Run a genomic analysis and your reports will be saved here automatically.
      </p>
      <Link to="/app/analyze" className="btn-primary inline-flex items-center gap-2">
        <FlaskConical className="w-4 h-4" /> Run Your First Analysis
      </Link>
    </div>
  )
}

export default function ReportsPage() {
  const { reports, deleteReport, getReport } = useReports()
  const [searchParams] = useSearchParams()
  const selectedId = searchParams.get('id')

  if (selectedId) {
    const saved = getReport(selectedId)
    if (!saved) {
      return (
        <div className="max-w-3xl mx-auto py-12 text-center">
          <p className="text-ink-muted mb-4">Report not found — it may have been deleted.</p>
          <Link to="/app/reports" className="btn-secondary inline-flex items-center gap-2">
            <ChevronLeft className="w-3.5 h-3.5" /> Back to all reports
          </Link>
        </div>
      )
    }
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <Link to="/app/reports" className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted hover:text-ink transition-colors">
            <ChevronLeft className="w-4 h-4" /> All reports
          </Link>
          <span className="text-[12px] text-ink-subtle flex items-center gap-1.5">
            <Clock className="w-3 h-3" />
            Saved {new Date(saved.savedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
        <ReportViewer result={saved.result} />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium text-ink tracking-tight">My Reports</h1>
          <p className="text-ink-muted mt-1 text-[13px]">
            {reports.length > 0
              ? `${reports.length} saved report${reports.length > 1 ? 's' : ''} — stored locally in your browser`
              : 'Your completed analyses will appear here'}
          </p>
        </div>
        <Link to="/app/analyze" className="btn-primary flex items-center gap-2 self-start sm:self-auto">
          <FlaskConical className="w-4 h-4" /> New Analysis
        </Link>
      </div>

      {reports.length > 0 && (
        <div className="flex items-start gap-3 bg-white border border-surface-border rounded-xl px-4 py-3">
          <Shield className="w-3.5 h-3.5 text-ink-subtle shrink-0 mt-0.5" />
          <p className="text-[12px] text-ink-subtle leading-relaxed">
            Reports are saved in your browser's local storage and are private to this device. Clearing browser data will remove them.
          </p>
        </div>
      )}

      {reports.length === 0 ? <EmptyState /> : (
        <motion.div variants={stagger} initial="hidden" animate="show" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {reports.map(report => <ReportCard key={report.id} report={report} onDelete={deleteReport} />)}
        </motion.div>
      )}
    </div>
  )
}

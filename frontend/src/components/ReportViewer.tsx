import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Download, AlertTriangle, CheckCircle2, XCircle,
  ChevronDown, ChevronUp, Pill, Salad, Dna, Shield,
  FileText, Info, Activity, Microscope, Beaker,
  TrendingUp, AlertCircle, Leaf
} from 'lucide-react'
import { clsx } from 'clsx'
import type { AnalysisResult, DrugRecommendation, NutritionRecommendation } from '../types'
import { downloadReport } from '../api/client'
import toast from 'react-hot-toast'

interface Props { result: AnalysisResult }

const drugConfig = {
  use_as_directed:      { label: 'Use as Directed',      icon: CheckCircle2,  pill: 'bg-brand-100 text-brand-700 border border-brand-200',   bar: 'bg-brand-400',  dot: 'text-brand-500'  },
  use_with_caution:     { label: 'Use with Caution',     icon: AlertTriangle, pill: 'bg-amber-50 text-amber-700 border border-amber-200',     bar: 'bg-amber-400',  dot: 'text-amber-500'  },
  consider_alternative: { label: 'Consider Alternative', icon: AlertCircle,   pill: 'bg-orange-50 text-orange-700 border border-orange-200',  bar: 'bg-orange-400', dot: 'text-orange-500' },
  avoid:                { label: 'Avoid',                icon: XCircle,       pill: 'bg-red-50 text-red-700 border border-red-200',           bar: 'bg-red-500',    dot: 'text-red-500'    },
}

const nutritionConfig = {
  optimal: { label: 'On Track',       pill: 'bg-brand-100 text-brand-700 border border-brand-200',  dot: 'text-brand-500',  icon: CheckCircle2 },
  monitor: { label: 'Worth Watching', pill: 'bg-sky-50 text-sky-700 border border-sky-200',         dot: 'text-sky-500',    icon: Activity     },
  adjust:  { label: 'Adjust Diet',    pill: 'bg-amber-50 text-amber-700 border border-amber-200',   dot: 'text-amber-500',  icon: TrendingUp   },
}

/* ─── Drug card ───────────────────────────────────────────────────── */
function DrugCard({ rec, index }: { rec: DrugRecommendation; index: number }) {
  const [open, setOpen] = useState(false)
  const cfg = drugConfig[rec.classification]
  const Icon = cfg.icon
  return (
    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}
      className="rounded-xl border border-surface-border bg-white overflow-hidden"
    >
      <div className="flex">
        <div className={clsx('w-1 shrink-0', cfg.bar)} />
        <div className="flex-1 min-w-0">
          <button onClick={() => setOpen(o => !o)}
            className="w-full px-4 py-3 flex items-start justify-between gap-3 text-left hover:bg-surface/50 transition-colors"
          >
            <div className="flex items-start gap-3 min-w-0">
              <Icon className={clsx('w-4 h-4 mt-0.5 shrink-0', cfg.dot)} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-ink text-[13px]">{rec.drug}</span>
                  <span className={clsx('text-[11px] font-medium px-2 py-0.5 rounded-full', cfg.pill)}>{cfg.label}</span>
                  {rec.cpic_level && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-surface border border-surface-border text-ink-muted">
                      CPIC {rec.cpic_level}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-[11px] font-mono text-ink-subtle">via {rec.gene}</span>
                  {rec.metabolizer_status && <span className="text-[11px] text-ink-subtle">· {rec.metabolizer_status}</span>}
                </div>
              </div>
            </div>
            {open ? <ChevronUp className="w-3.5 h-3.5 text-ink-subtle mt-1 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-ink-subtle mt-1 shrink-0" />}
          </button>
          <AnimatePresence>
            {open && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
                <div className="px-4 pb-4 space-y-3 border-t border-surface-border pt-3">
                  <div>
                    <p className="text-[11px] font-medium text-ink-subtle uppercase tracking-wider mb-1">Recommendation</p>
                    <p className="text-[13px] text-ink-muted leading-relaxed">{rec.recommendation}</p>
                  </div>
                  {rec.dosage_guidance && (
                    <div className="bg-surface rounded-lg px-3 py-2.5 border border-surface-border">
                      <p className="text-[11px] font-medium text-ink-subtle uppercase tracking-wider mb-1">Dosage Guidance</p>
                      <p className="text-[13px] text-ink-muted leading-relaxed">{rec.dosage_guidance}</p>
                    </div>
                  )}
                  {rec.adverse_risk && (
                    <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
                      <p className="text-[11px] font-medium text-red-600 uppercase tracking-wider mb-1">Adverse Risk</p>
                      <p className="text-[13px] text-red-700 leading-relaxed">{rec.adverse_risk}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}

/* ─── Nutrition card ──────────────────────────────────────────────── */
function NutritionCard({ rec, index }: { rec: NutritionRecommendation; index: number }) {
  const [open, setOpen] = useState(false)
  const cfg = nutritionConfig[rec.classification]
  const Icon = cfg.icon
  return (
    <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}
      className="rounded-xl border border-surface-border bg-white overflow-hidden"
    >
      <div className="flex">
        <div className={clsx('w-1 shrink-0', cfg.dot.replace('text-', 'bg-').replace('-500', '-400'))} />
        <div className="flex-1 min-w-0">
          <button onClick={() => setOpen(o => !o)}
            className="w-full px-4 py-3 flex items-start justify-between gap-3 text-left hover:bg-surface/50 transition-colors"
          >
            <div className="flex items-start gap-3 min-w-0">
              <Icon className={clsx('w-4 h-4 mt-0.5 shrink-0', cfg.dot)} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-ink text-[13px]">{rec.trait}</span>
                  <span className={clsx('text-[11px] font-medium px-2 py-0.5 rounded-full', cfg.pill)}>{cfg.label}</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[11px] font-mono text-ink-subtle">{rec.gene}</span>
                  {rec.rsid && <span className="text-[11px] font-mono text-ink-subtle">{rec.rsid}</span>}
                </div>
              </div>
            </div>
            {open ? <ChevronUp className="w-3.5 h-3.5 text-ink-subtle mt-1 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-ink-subtle mt-1 shrink-0" />}
          </button>
          <AnimatePresence>
            {open && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
                <div className="px-4 pb-4 space-y-3 border-t border-surface-border pt-3">
                  <div>
                    <p className="text-[11px] font-medium text-ink-subtle uppercase tracking-wider mb-1">Finding</p>
                    <p className="text-[13px] text-ink-muted leading-relaxed">{rec.recommendation}</p>
                  </div>
                  <div className="bg-brand-100 border border-brand-200 rounded-lg px-3 py-2.5">
                    <p className="text-[11px] font-medium text-brand-700 uppercase tracking-wider mb-1">Dietary Guidance</p>
                    <p className="text-[13px] text-brand-800 leading-relaxed">{rec.dietary_implication}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════════════
   Main
════════════════════════════════════════════════════════════════════ */
export default function ReportViewer({ result }: Props) {
  const [activeTab, setActiveTab] = useState<'results' | 'clinical' | 'patient'>('results')
  const [downloading, setDownloading] = useState<'clinical' | 'patient' | null>(null)

  const handleDownload = async (type: 'clinical' | 'patient') => {
    setDownloading(type)
    try {
      const blob = await downloadReport(result, type)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${result.patient_name.replace(/\s+/g, '_')}_${type}_report.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`${type === 'clinical' ? 'Clinical' : 'Patient'} report downloaded`)
    } catch {
      toast.error('Download failed. Please try again.')
    } finally {
      setDownloading(null)
    }
  }

  const pgxAvoid   = result.drug_recommendations.filter(d => d.classification === 'avoid').length
  const pgxCaution = result.drug_recommendations.filter(d => d.classification === 'use_with_caution' || d.classification === 'consider_alternative').length
  const pgxOk      = result.drug_recommendations.filter(d => d.classification === 'use_as_directed').length
  const nutAdjust  = result.nutrition_recommendations.filter(n => n.classification === 'adjust').length
  const nutMonitor = result.nutrition_recommendations.filter(n => n.classification === 'monitor').length
  const nutOptimal = result.nutrition_recommendations.filter(n => n.classification === 'optimal').length
  const criticalFlags = pgxAvoid + pgxCaution + nutAdjust

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-5">

      {/* Summary bar */}
      <div className="bg-white border border-surface-border rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-400 flex items-center justify-center text-white font-bold text-sm shrink-0">
              {result.patient_name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-[16px] font-medium text-ink">{result.patient_name}</h2>
              <p className="text-[12px] text-ink-muted">
                Age {result.patient_age || '—'} · {result.patient_sex !== 'unknown' ? result.patient_sex : 'Sex not specified'} ·{' '}
                {new Date(result.analysis_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { icon: Pill,  label: `${result.drug_recommendations.length} drugs`,   cls: 'bg-surface text-ink-muted border-surface-border' },
              { icon: Leaf,  label: `${result.nutrition_recommendations.length} nutrition`, cls: 'bg-brand-100 text-brand-700 border-brand-200' },
              { icon: Dna,   label: `${result.gene_summary.length} genes`,            cls: 'bg-surface text-ink-muted border-surface-border' },
            ].map(s => (
              <span key={s.label} className={clsx('flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-full border font-medium', s.cls)}>
                <s.icon className="w-3 h-3" />{s.label}
              </span>
            ))}
          </div>
        </div>

        {criticalFlags > 0 && (
          <div className="mt-4 flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <div className="text-[13px]">
              <span className="font-medium text-red-700">{criticalFlags} item{criticalFlags > 1 ? 's' : ''} need attention — </span>
              <span className="text-red-600">
                {pgxAvoid > 0 && `${pgxAvoid} drug(s) flagged avoid`}
                {pgxAvoid > 0 && pgxCaution > 0 && ', '}
                {pgxCaution > 0 && `${pgxCaution} drug(s) flagged caution`}
                {(pgxAvoid > 0 || pgxCaution > 0) && nutAdjust > 0 && ', '}
                {nutAdjust > 0 && `${nutAdjust} dietary adjustment(s) recommended`}
                . Please review with your physician.
              </span>
            </div>
          </div>
        )}

        <div className="mt-4 flex gap-2 flex-wrap">
          <button onClick={() => handleDownload('clinical')} disabled={downloading === 'clinical'}
            className="btn-secondary flex items-center gap-2 text-[12px] py-2 px-4">
            <Download className="w-3.5 h-3.5" />
            {downloading === 'clinical' ? 'Generating…' : 'Clinical PDF (Doctor)'}
          </button>
          <button onClick={() => handleDownload('patient')} disabled={downloading === 'patient'}
            className="btn-primary flex items-center gap-2 text-[12px] py-2 px-4">
            <Download className="w-3.5 h-3.5" />
            {downloading === 'patient' ? 'Generating…' : 'Patient PDF (Plain English)'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white border border-surface-border p-1 rounded-xl w-fit">
        {[
          { id: 'results',  label: 'Analysis Results', icon: Microscope },
          { id: 'clinical', label: 'Clinical Report',  icon: Beaker },
          { id: 'patient',  label: 'Patient Report',   icon: Info },
        ].map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setActiveTab(id as typeof activeTab)}
            className={clsx(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium transition-colors',
              activeTab === id ? 'bg-brand-400 text-white' : 'text-ink-muted hover:text-ink'
            )}
          >
            <Icon className="w-3.5 h-3.5" />{label}
          </button>
        ))}
      </div>

      {/* Results tab */}
      {activeTab === 'results' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">

          {/* PGx panel */}
          <div className="rounded-2xl border border-surface-border bg-white overflow-hidden">
            <div className="bg-surface border-b border-surface-border px-5 py-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-surface-border flex items-center justify-center">
                  <Pill className="w-4 h-4 text-ink-muted" />
                </div>
                <div>
                  <h3 className="font-medium text-ink text-[13px] tracking-wide uppercase">Pharmacogenomics</h3>
                  <p className="text-[11px] text-ink-subtle">Drug response based on your genes</p>
                </div>
              </div>
              <div className="flex gap-2">
                {[
                  { n: pgxAvoid,   label: 'Avoid',   cls: 'border-red-200 bg-red-50',    val: 'text-red-600'   },
                  { n: pgxCaution, label: 'Caution', cls: 'border-amber-200 bg-amber-50', val: 'text-amber-600' },
                  { n: pgxOk,      label: 'OK',      cls: 'border-brand-200 bg-brand-100',val: 'text-brand-600' },
                ].map(s => (
                  <div key={s.label} className={clsx('flex-1 rounded-xl border px-3 py-2 text-center', s.cls)}>
                    <p className={clsx('text-[17px] font-medium tabular-nums', s.val)}>{s.n}</p>
                    <p className="text-[11px] text-ink-subtle">{s.label}</p>
                  </div>
                ))}
              </div>
              {result.gene_summary.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {result.gene_summary.map(g => (
                    <span key={g.gene} className="flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-full bg-white border border-surface-border text-ink-muted">
                      <Dna className="w-3 h-3 text-brand-400" />
                      {g.gene}
                      {g.metabolizer_status && <span className="text-ink-subtle font-sans ml-1">· {g.metabolizer_status.replace(' Metabolizer','').replace(' Function','')}</span>}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 space-y-2">
              {result.drug_recommendations.length === 0
                ? <div className="text-center py-8 text-ink-subtle text-[13px]">No drug interactions identified.</div>
                : result.drug_recommendations
                    .sort((a,b) => ({ avoid:0, consider_alternative:1, use_with_caution:2, use_as_directed:3 }[a.classification] - { avoid:0, consider_alternative:1, use_with_caution:2, use_as_directed:3 }[b.classification]))
                    .map((rec, i) => <DrugCard key={i} rec={rec} index={i} />)
              }
            </div>
            <div className="px-4 pb-4">
              <div className="flex items-center gap-1.5 text-[11px] text-ink-subtle bg-surface rounded-lg px-3 py-2 border border-surface-border">
                <Dna className="w-3 h-3" /> Sources: CPIC (Level A/B) · PharmGKB · ClinVar
              </div>
            </div>
          </div>

          {/* Nutrition panel */}
          <div className="rounded-2xl border border-surface-border bg-white overflow-hidden">
            <div className="bg-brand-100 border-b border-brand-200 px-5 py-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-brand-200 flex items-center justify-center">
                  <Salad className="w-4 h-4 text-brand-600" />
                </div>
                <div>
                  <h3 className="font-medium text-brand-800 text-[13px] tracking-wide uppercase">Nutrigenomics</h3>
                  <p className="text-[11px] text-brand-600">Diet & nutrition based on your genes</p>
                </div>
              </div>
              <div className="flex gap-2">
                {[
                  { n: nutAdjust,  label: 'Adjust', cls: 'border-amber-200 bg-amber-50',  val: 'text-amber-600' },
                  { n: nutMonitor, label: 'Watch',  cls: 'border-sky-200 bg-sky-50',       val: 'text-sky-600'   },
                  { n: nutOptimal, label: 'Good',   cls: 'border-brand-200 bg-white',      val: 'text-brand-600' },
                ].map(s => (
                  <div key={s.label} className={clsx('flex-1 rounded-xl border px-3 py-2 text-center', s.cls)}>
                    <p className={clsx('text-[17px] font-medium tabular-nums', s.val)}>{s.n}</p>
                    <p className="text-[11px] text-ink-subtle">{s.label}</p>
                  </div>
                ))}
              </div>
              {result.nutrition_recommendations.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {result.nutrition_recommendations.map((n, i) => (
                    <span key={i} className={clsx('text-[11px] px-2.5 py-1 rounded-full border font-medium', nutritionConfig[n.classification].pill)}>
                      {n.gene}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 space-y-2">
              {result.nutrition_recommendations.length === 0
                ? <div className="text-center py-8 text-ink-subtle text-[13px]">No nutrition insights. Select diet focus areas and add relevant gene variants.</div>
                : result.nutrition_recommendations
                    .sort((a,b) => ({ adjust:0, monitor:1, optimal:2 }[a.classification] - { adjust:0, monitor:1, optimal:2 }[b.classification]))
                    .map((rec, i) => <NutritionCard key={i} rec={rec} index={i} />)
              }
            </div>
            <div className="px-4 pb-4">
              <div className="flex items-center gap-1.5 text-[11px] text-ink-subtle bg-surface rounded-lg px-3 py-2 border border-surface-border">
                <Leaf className="w-3 h-3" /> Sources: GWAS Catalog · nutrigenomics literature
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clinical report tab */}
      {activeTab === 'clinical' && (
        <div className="bg-white border border-surface-border rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-surface-border bg-surface">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white border border-surface-border flex items-center justify-center">
                <FileText className="w-4 h-4 text-ink-muted" />
              </div>
              <div>
                <p className="font-medium text-ink text-[13px]">Clinical Report</p>
                <p className="text-[11px] text-ink-subtle">Technical detail for physician review</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 font-medium">Doctor-facing</span>
              <button onClick={() => handleDownload('clinical')} disabled={downloading === 'clinical'} className="btn-secondary flex items-center gap-2 text-[12px] py-2 px-4">
                <Download className="w-3.5 h-3.5" />{downloading === 'clinical' ? 'Generating…' : 'Download PDF'}
              </button>
            </div>
          </div>
          <div className="p-6">
            <pre className="whitespace-pre-wrap text-[13px] text-ink-muted font-sans leading-relaxed">{result.clinical_report}</pre>
          </div>
        </div>
      )}

      {/* Patient report tab */}
      {activeTab === 'patient' && (
        <div className="bg-white border border-surface-border rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-surface-border bg-brand-100">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white border border-brand-200 flex items-center justify-center">
                <Info className="w-4 h-4 text-brand-600" />
              </div>
              <div>
                <p className="font-medium text-ink text-[13px]">Patient Report</p>
                <p className="text-[11px] text-brand-600">Plain-English summary for the patient</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-brand-200 border border-brand-300 text-brand-700 font-medium">Plain English</span>
              <button onClick={() => handleDownload('patient')} disabled={downloading === 'patient'} className="btn-primary flex items-center gap-2 text-[12px] py-2 px-4">
                <Download className="w-3.5 h-3.5" />{downloading === 'patient' ? 'Generating…' : 'Download PDF'}
              </button>
            </div>
          </div>
          <div className="p-6 bg-brand-100/30">
            <pre className="whitespace-pre-wrap text-[13px] text-ink-muted font-sans leading-relaxed">{result.patient_report}</pre>
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="flex items-start gap-3 bg-surface border border-surface-border rounded-xl px-4 py-3">
        <Shield className="w-3.5 h-3.5 text-ink-subtle shrink-0 mt-0.5" />
        <p className="text-[11px] text-ink-subtle leading-relaxed">{result.disclaimer}</p>
      </div>
    </motion.div>
  )
}

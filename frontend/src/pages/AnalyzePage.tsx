import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User, FlaskConical, Loader2, Dna, Pill, Salad,
  ChevronDown, ChevronUp, CheckCircle2, Circle, Sparkles, RotateCcw
} from 'lucide-react'
import { clsx } from 'clsx'
import type { AnalysisRequest, AnalysisResult, AnalysisStep, GeneVariant, Medication } from '../types'
import GeneticInputSection from '../components/GeneticInputSection'
import MedicationSection from '../components/MedicationSection'
import DietFocusSection from '../components/DietFocusSection'
import AnalysisProgress from '../components/AnalysisProgress'
import ReportViewer from '../components/ReportViewer'
import { analyzeGenomics } from '../api/client'
import { useReports } from '../hooks/useReports'
import toast from 'react-hot-toast'

/* ─── collapsible tile ───────────────────────────────────────────────── */
interface TileProps {
  id: string; icon: React.ReactNode; title: string; subtitle: string
  badge?: React.ReactNode; borderColor: string; defaultOpen?: boolean
  children: React.ReactNode
}

function BentoTile({ icon, title, subtitle, badge, borderColor, defaultOpen = true, children }: TileProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className={clsx('rounded-2xl border bg-white overflow-hidden flex flex-col', borderColor)}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center justify-between gap-3 px-5 py-4 w-full text-left hover:bg-surface/60 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0">{icon}</div>
          <div className="min-w-0">
            <p className="font-medium text-ink text-[13px] leading-tight">{title}</p>
            <p className="text-[11px] text-ink-subtle truncate mt-0.5">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {badge}
          {open ? <ChevronUp className="w-4 h-4 text-ink-subtle" /> : <ChevronDown className="w-4 h-4 text-ink-subtle" />}
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-1">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ReadinessDot({ ok }: { ok: boolean }) {
  return ok
    ? <CheckCircle2 className="w-4 h-4 text-brand-400 shrink-0" />
    : <Circle className="w-4 h-4 text-surface-border shrink-0" />
}

function CountBadge({ n, color }: { n: number; color: string }) {
  if (n === 0) return null
  return <span className={clsx('text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums', color)}>{n}</span>
}

/* ═══════════════════════════════════════════════════════════════════════
   Page
════════════════════════════════════════════════════════════════════════ */
export default function AnalyzePage() {
  const [patientName, setPatientName] = useState('')
  const [patientAge,  setPatientAge]  = useState('')
  const [patientSex,  setPatientSex]  = useState('unknown')
  const [variants,         setVariants]         = useState<GeneVariant[]>([])
  const [rawGeneticText,   setRawGeneticText]   = useState('')
  const [medications,      setMedications]      = useState<Medication[]>([])
  const [dietFocus,        setDietFocus]        = useState<string[]>(['folate_metabolism', 'lipid_metabolism', 'vitamin_d'])
  const [step,   setStep]   = useState<AnalysisStep>('idle')
  const [error,  setError]  = useState<string>()
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const { saveReport } = useReports()

  const hasPatient = patientName.trim().length > 0
  const hasGenes   = variants.some(v => v.gene) || rawGeneticText.trim().length > 0
  const hasMeds    = medications.some(m => m.name)
  const hasDiet    = dietFocus.length > 0
  const canSubmit  = hasPatient && hasGenes && (hasMeds || hasDiet)

  const geneCount = variants.filter(v => v.gene).length
  const medCount  = medications.filter(m => m.name).length

  const handleAnalyze = async () => {
    if (!canSubmit) { toast.error('Complete patient name, genes, and at least one medication or diet area.'); return }
    setResult(null); setError(undefined); setStep('parsing')

    const payload: AnalysisRequest = {
      patient_name: patientName, patient_age: parseInt(patientAge) || 0,
      patient_sex: patientSex,
      gene_variants: variants.filter(v => v.gene),
      medications: medications.filter(m => m.name),
      diet_focus: dietFocus,
      raw_genetic_text: rawGeneticText || undefined,
    }

    try {
      const t1 = setTimeout(() => setStep('pgx_lookup'),       2000)
      const t2 = setTimeout(() => setStep('nutrigenomics'),     5000)
      const t3 = setTimeout(() => setStep('generating_report'), 8000)
      const data = await analyzeGenomics(payload)
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3)
      setResult(data); setStep('done')
      saveReport(data)
      toast.success('Analysis complete — report saved.')
    } catch (err: unknown) {
      setStep('error')
      const msg = err instanceof Error ? err.message : 'Analysis failed. Please try again.'
      setError(msg); toast.error(msg)
    }
  }

  const handleReset = () => { setStep('idle'); setResult(null); setError(undefined) }

  /* running / done */
  if (step !== 'idle' && step !== 'error') {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[22px] font-medium text-ink tracking-tight">Running Analysis</h1>
            <p className="text-ink-muted text-[13px] mt-1">Querying CPIC · PharmGKB · GWAS Catalog · ClinVar</p>
          </div>
          {step === 'done' && (
            <button onClick={handleReset} className="btn-secondary flex items-center gap-2">
              <RotateCcw className="w-3.5 h-3.5" /> New Analysis
            </button>
          )}
        </div>
        <AnalysisProgress step={step} error={error} />
        {result && step === 'done' && <ReportViewer result={result} />}
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-[26px] font-medium text-ink tracking-tight">Genomic Analysis</h1>
        <p className="text-ink-muted mt-1 text-[13px]">
          Fill in the three sections below, then run analysis to receive personalised PGx and nutrition reports.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

        {/* Patient profile */}
        <div className="lg:col-span-12">
          <div className="rounded-2xl border border-surface-border bg-white overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-surface-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-surface border border-surface-border flex items-center justify-center">
                  <User className="w-4 h-4 text-ink-muted" />
                </div>
                <div>
                  <p className="font-medium text-ink text-[13px]">Patient Profile</p>
                  <p className="text-[11px] text-ink-subtle">Used to personalise both reports</p>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-4 text-[12px] text-ink-subtle">
                {[
                  { label: 'Patient', ok: hasPatient },
                  { label: 'Genes',   ok: hasGenes },
                  { label: 'Medications', ok: hasMeds },
                  { label: 'Diet',    ok: hasDiet },
                ].map(({ label, ok }, i, arr) => (
                  <React.Fragment key={label}>
                    <span className="flex items-center gap-1.5">
                      <ReadinessDot ok={ok} />{label}
                    </span>
                    {i < arr.length - 1 && <span className="text-surface-border">·</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
            <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="label">Full Name *</label>
                <input className="input" placeholder="e.g. Jane Smith" value={patientName} onChange={e => setPatientName(e.target.value)} />
              </div>
              <div>
                <label className="label">Age</label>
                <input className="input" type="number" min="1" max="120" placeholder="e.g. 45" value={patientAge} onChange={e => setPatientAge(e.target.value)} />
              </div>
              <div>
                <label className="label">Biological Sex</label>
                <select className="input" value={patientSex} onChange={e => setPatientSex(e.target.value)}>
                  <option value="unknown">Prefer not to say</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Genes */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <BentoTile
            id="genes" borderColor="border-brand-200"
            icon={<div className="w-8 h-8 rounded-xl bg-brand-100 border border-brand-200 flex items-center justify-center"><Dna className="w-4 h-4 text-brand-600" /></div>}
            title="Genetic Variants" subtitle="Genes, diplotypes, rsIDs, phenotypes"
            badge={<CountBadge n={geneCount} color="bg-brand-100 text-brand-700 border border-brand-200" />}
          >
            <GeneticInputSection variants={variants} onChange={setVariants} rawText={rawGeneticText} onRawTextChange={setRawGeneticText} />
          </BentoTile>
        </div>

        {/* Meds + Diet */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <BentoTile
            id="meds" borderColor="border-surface-border"
            icon={<div className="w-8 h-8 rounded-xl bg-surface border border-surface-border flex items-center justify-center"><Pill className="w-4 h-4 text-ink-muted" /></div>}
            title="Medications" subtitle="Drugs to assess for PGx interactions"
            badge={<CountBadge n={medCount} color="bg-surface text-ink-muted border border-surface-border" />}
          >
            <MedicationSection medications={medications} onChange={setMedications} />
          </BentoTile>

          <BentoTile
            id="diet" borderColor="border-surface-border"
            icon={<div className="w-8 h-8 rounded-xl bg-surface border border-surface-border flex items-center justify-center"><Salad className="w-4 h-4 text-ink-muted" /></div>}
            title="Nutrition Focus" subtitle="Dietary areas to analyse genetically"
            badge={dietFocus.length > 0 ? <CountBadge n={dietFocus.length} color="bg-surface text-ink-muted border border-surface-border" /> : undefined}
          >
            <DietFocusSection selected={dietFocus} onChange={setDietFocus} />
          </BentoTile>
        </div>
      </div>

      {/* Sticky run bar */}
      <div className="sticky bottom-4 mt-6 z-40">
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className={clsx(
            'rounded-2xl border px-5 py-4 backdrop-blur-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors duration-300',
            canSubmit ? 'bg-white border-brand-300 shadow-lg shadow-brand-400/10' : 'bg-white border-surface-border'
          )}
        >
          <div className="flex flex-wrap gap-x-5 gap-y-1.5">
            {[
              { label: 'Patient name',                              ok: hasPatient },
              { label: `Genes${geneCount ? ` (${geneCount})` : ''}`, ok: hasGenes },
              { label: `Medications${medCount ? ` (${medCount})` : ''}`, ok: hasMeds },
              { label: `Diet areas${dietFocus.length ? ` (${dietFocus.length})` : ''}`, ok: hasDiet },
            ].map(({ label, ok }) => (
              <span key={label} className={clsx('flex items-center gap-1.5 text-[12px] font-medium transition-colors', ok ? 'text-brand-600' : 'text-ink-subtle')}>
                {ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                {label}
              </span>
            ))}
          </div>

          <button
            onClick={handleAnalyze} disabled={!canSubmit}
            className={clsx(
              'flex items-center gap-2.5 font-medium px-7 py-3 rounded-full text-[13px] transition-all duration-200 shrink-0 whitespace-nowrap',
              canSubmit
                ? 'bg-brand-400 hover:bg-brand-600 text-white shadow-sm'
                : 'bg-surface text-ink-subtle cursor-not-allowed border border-surface-border'
            )}
          >
            {canSubmit ? <Sparkles className="w-4 h-4" /> : <Loader2 className="w-4 h-4 opacity-40" />}
            Run Genomic Analysis
          </button>
        </motion.div>
      </div>

      {step === 'error' && (
        <div className="mt-4 text-center">
          <button onClick={handleReset} className="btn-secondary flex items-center gap-2 mx-auto">
            <RotateCcw className="w-3.5 h-3.5" /> Reset and try again
          </button>
        </div>
      )}
    </div>
  )
}

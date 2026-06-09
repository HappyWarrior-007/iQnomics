import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User, FlaskConical, Loader2, Dna, Pill, Salad,
  ChevronDown, ChevronUp, CheckCircle2, Circle, Sparkles, RotateCcw, AlertCircle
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
    <motion.div 
      layout
      className={clsx('rounded-2xl border bg-white overflow-hidden flex flex-col shadow-sm hover:shadow-md transition-shadow', borderColor)}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center justify-between gap-3 px-6 py-5 w-full text-left hover:bg-surface/40 transition-colors"
      >
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <div className="shrink-0">{icon}</div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink text-[14px] leading-tight">{title}</p>
            <p className="text-[12px] text-ink-subtle truncate mt-1">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {badge && <div className="shrink-0">{badge}</div>}
          {open ? <ChevronUp className="w-4 h-4 text-ink-muted" /> : <ChevronDown className="w-4 h-4 text-ink-muted" />}
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden border-t border-surface-border"
          >
            <div className="px-6 pb-6 pt-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function ReadinessDot({ ok }: { ok: boolean }) {
  return ok
    ? <CheckCircle2 className="w-4 h-4 text-brand-400 shrink-0" />
    : <Circle className="w-4 h-4 text-surface-border shrink-0" />
}

function CountBadge({ n, color }: { n: number; color: string }) {
  if (n === 0) return null
  return <span className={clsx('text-[11px] font-bold px-2.5 py-1 rounded-lg tabular-nums', color)}>{n}</span>
}

/* ════════════════════════════════════════════════════════════════════════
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
      <div className="max-w-4xl mx-auto space-y-6 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[24px] font-semibold text-ink tracking-tight">Running Analysis</h1>
            <p className="text-ink-muted text-[13px] mt-1.5">Querying CPIC · PharmGKB · GWAS Catalog · ClinVar</p>
          </div>
          {step === 'done' && (
            <button onClick={handleReset} className="btn-secondary flex items-center gap-2">
              <RotateCcw className="w-4 h-4" /> New Analysis
            </button>
          )}
        </div>
        <AnalysisProgress step={step} error={error} />
        {result && step === 'done' && <ReportViewer result={result} />}
      </div>
    )
  }

  return (
    <div className="py-6 min-h-screen">
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex items-start justify-between gap-6 mb-6">
            <div className="flex-1">
              <h1 className="text-[32px] font-semibold text-ink tracking-tight">Genomic Analysis</h1>
              <p className="text-ink-muted mt-2 text-[14px] leading-relaxed">
                Enter your patient details, genetic variants, medications, and nutrition focus areas. We'll analyze your data against CPIC guidelines and generate personalized pharmacogenomics and nutrigenomics reports.
              </p>
            </div>
          </div>

          {/* Progress indicator */}
          <div className="flex gap-8 items-center">
            <div className="flex items-center gap-3">
              <div className={clsx('w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-bold', hasPatient ? 'bg-brand-400 text-white' : 'bg-surface-border text-ink-muted')}>
                1
              </div>
              <span className={clsx('text-[12px] font-medium', hasPatient ? 'text-brand-600' : 'text-ink-muted')}>Patient Info</span>
            </div>
            <div className={clsx('h-0.5 flex-1', hasPatient ? 'bg-brand-400' : 'bg-surface-border')}></div>
            <div className="flex items-center gap-3">
              <div className={clsx('w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-bold', hasGenes ? 'bg-brand-400 text-white' : 'bg-surface-border text-ink-muted')}>
                2
              </div>
              <span className={clsx('text-[12px] font-medium', hasGenes ? 'text-brand-600' : 'text-ink-muted')}>Genetics</span>
            </div>
            <div className={clsx('h-0.5 flex-1', hasGenes ? 'bg-brand-400' : 'bg-surface-border')}></div>
            <div className="flex items-center gap-3">
              <div className={clsx('w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-bold', (hasMeds || hasDiet) ? 'bg-brand-400 text-white' : 'bg-surface-border text-ink-muted')}>
                3
              </div>
              <span className={clsx('text-[12px] font-medium', (hasMeds || hasDiet) ? 'text-brand-600' : 'text-ink-muted')}>Meds/Diet</span>
            </div>
          </div>
        </div>

        {/* Main form grid */}
        <div className="space-y-6">

          {/* Patient Profile - Full width */}
          <motion.div layout className="rounded-2xl border border-surface-border bg-white overflow-hidden shadow-sm">
            <div className="px-6 py-5 flex items-center justify-between border-b border-surface-border bg-surface/30">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-brand-100 border border-brand-200 flex items-center justify-center">
                  <User className="w-5 h-5 text-brand-600" />
                </div>
                <div>
                  <p className="font-semibold text-ink text-[14px]">Step 1: Patient Profile</p>
                  <p className="text-[12px] text-ink-subtle mt-0.5">Used to personalize both clinical and patient reports</p>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-4 text-[12px] text-ink-subtle">
                <span className="flex items-center gap-1.5">
                  <ReadinessDot ok={hasPatient} />Patient Info
                </span>
              </div>
            </div>
            <div className="px-6 py-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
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
          </motion.div>

          {/* Genes + Meds + Diet Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Genes - Takes 2 columns on desktop */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              <BentoTile
                id="genes" borderColor="border-brand-200"
                icon={<div className="w-10 h-10 rounded-xl bg-brand-100 border border-brand-200 flex items-center justify-center"><Dna className="w-5 h-5 text-brand-600" /></div>}
                title="Step 2: Genetic Variants"
                subtitle={`${geneCount > 0 ? `${geneCount} variant${geneCount !== 1 ? 's' : ''} added` : 'Genes, diplotypes, rsIDs, phenotypes'}`}
                badge={<CountBadge n={geneCount} color="bg-brand-100 text-brand-700 border border-brand-200" />}
                defaultOpen={true}
              >
                <GeneticInputSection variants={variants} onChange={setVariants} rawText={rawGeneticText} onRawTextChange={setRawGeneticText} />
              </BentoTile>
            </div>

            {/* Meds + Diet - Stacked on desktop */}
            <div className="flex flex-col gap-4">
              <BentoTile
                id="meds" borderColor="border-surface-border"
                icon={<div className="w-10 h-10 rounded-xl bg-blue-100 border border-blue-200 flex items-center justify-center"><Pill className="w-5 h-5 text-blue-600" /></div>}
                title="Step 3a: Medications"
                subtitle={`${medCount > 0 ? `${medCount} drug${medCount !== 1 ? 's' : ''} added` : 'PGx-relevant drugs'}`}
                badge={<CountBadge n={medCount} color="bg-blue-100 text-blue-700 border border-blue-200" />}
                defaultOpen={true}
              >
                <MedicationSection medications={medications} onChange={setMedications} />
              </BentoTile>

              <BentoTile
                id="diet" borderColor="border-surface-border"
                icon={<div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center"><Salad className="w-5 h-5 text-amber-600" /></div>}
                title="Step 3b: Nutrition Focus"
                subtitle={`${dietFocus.length > 0 ? `${dietFocus.length} area${dietFocus.length !== 1 ? 's' : ''} selected` : 'Dietary areas to analyse'}`}
                badge={dietFocus.length > 0 ? <CountBadge n={dietFocus.length} color="bg-amber-100 text-amber-700 border border-amber-200" /> : undefined}
                defaultOpen={true}
              >
                <DietFocusSection selected={dietFocus} onChange={setDietFocus} />
              </BentoTile>
            </div>
          </div>

          {/* Completion checklist */}
          {!canSubmit && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex gap-3"
            >
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-[13px] font-semibold text-amber-900">Missing required information:</p>
                <div className="mt-2 space-y-1">
                  {!hasPatient && <p className="text-[12px] text-amber-800 flex items-center gap-2"><Circle className="w-2 h-2" /> Patient name is required</p>}
                  {!hasGenes && <p className="text-[12px] text-amber-800 flex items-center gap-2"><Circle className="w-2 h-2" /> Add at least one genetic variant</p>}
                  {!hasMeds && !hasDiet && <p className="text-[12px] text-amber-800 flex items-center gap-2"><Circle className="w-2 h-2" /> Select medications or nutrition areas</p>}
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Sticky run bar */}
        <div className="sticky bottom-4 mt-8 z-40">
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className={clsx(
              'rounded-2xl border px-6 py-4 backdrop-blur-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 transition-all duration-300 shadow-lg',
              canSubmit 
                ? 'bg-white border-brand-300 shadow-brand-400/20' 
                : 'bg-white border-surface-border'
            )}
          >
            <div className="flex flex-wrap gap-x-6 gap-y-2 flex-1">
              {[
                { label: 'Patient name',                              ok: hasPatient },
                { label: `Genes${geneCount ? ` (${geneCount})` : ''}`, ok: hasGenes },
                { label: `Medications${medCount ? ` (${medCount})` : ''}`, ok: hasMeds },
                { label: `Diet${dietFocus.length ? ` (${dietFocus.length})` : ''}`, ok: hasDiet },
              ].map(({ label, ok }) => (
                <span key={label} className={clsx('flex items-center gap-1.5 text-[12px] font-medium transition-colors', ok ? 'text-brand-600' : 'text-ink-subtle')}>
                  {ok ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                  {label}
                </span>
              ))}
            </div>

            <button
              onClick={handleAnalyze} disabled={!canSubmit}
              className={clsx(
                'flex items-center gap-3 font-semibold px-8 py-3 rounded-xl text-[14px] transition-all duration-200 shrink-0 whitespace-nowrap',
                canSubmit
                  ? 'bg-brand-400 hover:bg-brand-600 text-white shadow-sm hover:shadow-md'
                  : 'bg-surface text-ink-subtle cursor-not-allowed border border-surface-border'
              )}
            >
              {!canSubmit ? (
                <>
                  <AlertCircle className="w-5 h-5" />
                  Complete to Analyze
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Run Analysis
                </>
              )}
            </button>
          </motion.div>
        </div>

        {step === 'error' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-6 text-center"
          >
            <button onClick={handleReset} className="btn-secondary flex items-center gap-2 mx-auto">
              <RotateCcw className="w-4 h-4" /> Reset and try again
            </button>
          </motion.div>
        )}
      </div>
    </div>
  )
}

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, Circle, Loader2, XCircle } from 'lucide-react'
import type { AnalysisStep } from '../types'
import { clsx } from 'clsx'

interface Props { step: AnalysisStep; error?: string }

const STEPS: { id: AnalysisStep; label: string; desc: string }[] = [
  { id: 'parsing',           label: 'Parsing Genetic Data',       desc: 'Extracting gene variants and SNP identifiers' },
  { id: 'pgx_lookup',        label: 'Pharmacogenomics Lookup',     desc: 'Querying CPIC, PharmGKB & ClinVar databases' },
  { id: 'nutrigenomics',     label: 'Nutrigenomics Analysis',      desc: 'Mapping SNPs to dietary traits via GWAS Catalog' },
  { id: 'generating_report', label: 'Generating Reports',          desc: 'AI writing clinical and patient-facing reports' },
  { id: 'done',              label: 'Analysis Complete',           desc: 'Your personalised reports are ready' },
]

const stepOrder: AnalysisStep[] = ['parsing', 'pgx_lookup', 'nutrigenomics', 'generating_report', 'done']

function getStatus(step: AnalysisStep, current: AnalysisStep): 'done' | 'active' | 'pending' | 'error' {
  if (current === 'error') return 'pending'
  const ci = stepOrder.indexOf(current)
  const si = stepOrder.indexOf(step)
  if (si < ci) return 'done'
  if (si === ci) return 'active'
  return 'pending'
}

export default function AnalysisProgress({ step, error }: Props) {
  return (
    <AnimatePresence>
      {step !== 'idle' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.97 }}
          className="bg-white border border-surface-border rounded-2xl p-8"
        >
          <h3 className="text-[17px] font-medium text-ink mb-6 text-center tracking-tight">
            {step === 'done' ? 'Analysis Complete' : step === 'error' ? 'Analysis Failed' : 'Running Analysis…'}
          </h3>

          <div className="space-y-4 max-w-lg mx-auto">
            {STEPS.filter(s => s.id !== 'done' || step === 'done').map(s => {
              const status = step === 'error' && s.id === 'generating_report' ? 'error' : getStatus(s.id, step)
              return (
                <div key={s.id} className="flex items-start gap-4">
                  <div className="mt-0.5">
                    {status === 'done'    && <CheckCircle2 className="w-5 h-5 text-brand-400" />}
                    {status === 'active'  && <Loader2 className="w-5 h-5 text-brand-400 animate-spin" />}
                    {status === 'pending' && <Circle className="w-5 h-5 text-surface-border" />}
                    {status === 'error'   && <XCircle className="w-5 h-5 text-red-500" />}
                  </div>
                  <div>
                    <p className={clsx('font-medium text-[13px]',
                      status === 'done'    ? 'text-brand-600' :
                      status === 'active'  ? 'text-ink' :
                      status === 'error'   ? 'text-red-600' :
                      'text-ink-subtle'
                    )}>
                      {s.label}
                    </p>
                    <p className="text-[12px] text-ink-subtle mt-0.5">{s.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>

          {step === 'error' && error && (
            <div className="mt-6 bg-red-50 border border-red-200 rounded-xl p-4 text-[13px] text-red-700 text-center">
              {error}
            </div>
          )}

          {step !== 'done' && step !== 'error' && (
            <p className="text-center text-[12px] text-ink-subtle mt-6">
              This may take 30–60 seconds while we query public databases and generate your reports.
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

import React from 'react'
import { Plus, X } from 'lucide-react'
import { clsx } from 'clsx'
import type { Medication } from '../types'

interface Props { medications: Medication[]; onChange: (meds: Medication[]) => void }

const COMMON_MEDS = [
  'Clopidogrel','Codeine','Warfarin','Simvastatin','Atorvastatin',
  'Tamoxifen','Sertraline','Amitriptyline','Omeprazole','Citalopram',
  'Irinotecan','Azathioprine','Abacavir','Tramadol','Metoprolol',
  'Fluorouracil','Capecitabine','Ondansetron','Carbamazepine','Methotrexate',
]

const emptyMed = (): Medication => ({ name: '', dose: '', frequency: '' })

export default function MedicationSection({ medications, onChange }: Props) {
  const addMed    = () => onChange([...medications, emptyMed()])
  const removeMed = (i: number) => onChange(medications.filter((_, idx) => idx !== i))
  const updateMed = (i: number, field: keyof Medication, value: string) => {
    const updated = [...medications]
    updated[i] = { ...updated[i], [field]: value }
    onChange(updated)
  }
  const addCommon = (name: string) => {
    if (!medications.some(m => m.name.toLowerCase() === name.toLowerCase()))
      onChange([...medications, { name, dose: '', frequency: '' }])
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[12px] text-ink-muted mb-2 font-medium">Common PGx-relevant drugs</p>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_MEDS.map(med => {
            const added = medications.some(m => m.name.toLowerCase() === med.toLowerCase())
            return (
              <button
                key={med} onClick={() => addCommon(med)} disabled={added}
                className={clsx(
                  'px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all border',
                  added
                    ? 'bg-brand-100 border-brand-200 text-brand-600 cursor-default'
                    : 'bg-white border-surface-border text-ink-muted hover:bg-brand-100 hover:border-brand-200 hover:text-brand-600'
                )}
              >
                {added ? '✓ ' : ''}{med}
              </button>
            )
          })}
        </div>
      </div>

      {medications.length === 0 && (
        <div className="text-center py-5 rounded-xl border border-dashed border-surface-border-light">
          <p className="text-[13px] text-ink-subtle">Click a drug above or add one manually</p>
        </div>
      )}

      <div className="space-y-2">
        {medications.map((m, i) => (
          <div key={i} className="bg-surface rounded-xl p-3 border border-surface-border group">
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-1">
                <label className="text-[11px] text-ink-muted mb-1 block">Drug *</label>
                <input className="input text-[12px] py-2" placeholder="e.g. Clopidogrel"
                  value={m.name} onChange={e => updateMed(i, 'name', e.target.value)} />
              </div>
              <div>
                <label className="text-[11px] text-ink-muted mb-1 block">Dose</label>
                <input className="input text-[12px] py-2" placeholder="75 mg"
                  value={m.dose || ''} onChange={e => updateMed(i, 'dose', e.target.value)} />
              </div>
              <div>
                <label className="text-[11px] text-ink-muted mb-1 block">Frequency</label>
                <input className="input text-[12px] py-2" placeholder="Once daily"
                  value={m.frequency || ''} onChange={e => updateMed(i, 'frequency', e.target.value)} />
              </div>
            </div>
            <button onClick={() => removeMed(i)}
              className="mt-2 text-ink-subtle hover:text-red-500 transition-colors text-[11px] flex items-center gap-1 opacity-0 group-hover:opacity-100"
            >
              <X className="w-3 h-3" /> Remove
            </button>
          </div>
        ))}
      </div>

      <button onClick={addMed}
        className="flex items-center gap-1.5 text-[12px] text-brand-400 hover:text-brand-600 transition-colors font-medium"
      >
        <Plus className="w-3.5 h-3.5" /> Add medication manually
      </button>
    </div>
  )
}

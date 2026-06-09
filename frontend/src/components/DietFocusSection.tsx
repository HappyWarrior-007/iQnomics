import React from 'react'
import { Check } from 'lucide-react'
import { clsx } from 'clsx'

interface Props { selected: string[]; onChange: (areas: string[]) => void }

const DIET_AREAS = [
  { id: 'folate_metabolism',  label: 'Folate & B Vitamins',  gene: 'MTHFR',        emoji: '🥬' },
  { id: 'lactose_tolerance',  label: 'Lactose Tolerance',    gene: 'LCT',          emoji: '🥛' },
  { id: 'obesity_bmi',        label: 'Weight & BMI',         gene: 'FTO',          emoji: '⚖️' },
  { id: 'lipid_metabolism',   label: 'Fats & Cholesterol',   gene: 'APOE, FADS1',  emoji: '🫀' },
  { id: 'vitamin_d',          label: 'Vitamin D',            gene: 'VDR',          emoji: '☀️' },
  { id: 'caffeine',           label: 'Caffeine',             gene: 'CYP1A2',       emoji: '☕' },
  { id: 'blood_sugar',        label: 'Blood Sugar',          gene: 'TCF7L2',       emoji: '🍬' },
  { id: 'alcohol_metabolism', label: 'Alcohol',              gene: 'ALDH2',        emoji: '🍷' },
  { id: 'vitamin_c',          label: 'Vitamin C',            gene: 'SLC23A1',      emoji: '🍊' },
  { id: 'iron_absorption',    label: 'Iron Absorption',      gene: 'HFE',          emoji: '🔩' },
  { id: 'gluten_sensitivity', label: 'Gluten Sensitivity',   gene: 'HLA-DQ2/DQ8', emoji: '🌾' },
  { id: 'antioxidants',       label: 'Antioxidants',         gene: 'SOD2',         emoji: '🫐' },
]

export default function DietFocusSection({ selected, onChange }: Props) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter(s => s !== id) : [...selected, id])

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-ink-muted font-medium">Select areas to analyse</p>
        <div className="flex gap-3">
          <button onClick={() => onChange(DIET_AREAS.map(a => a.id))}
            className="text-[12px] text-ink-muted hover:text-ink transition-colors">All</button>
          <button onClick={() => onChange([])}
            className="text-[12px] text-ink-muted hover:text-ink transition-colors">None</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {DIET_AREAS.map(area => {
          const on = selected.includes(area.id)
          return (
            <button
              key={area.id} onClick={() => toggle(area.id)}
              className={clsx(
                'flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all',
                on
                  ? 'bg-brand-100 border-brand-200'
                  : 'bg-white border-surface-border hover:border-brand-200 hover:bg-brand-100/40'
              )}
            >
              <span className="text-base leading-none">{area.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className={clsx('text-[12px] font-medium leading-tight truncate', on ? 'text-brand-700' : 'text-ink-muted')}>
                  {area.label}
                </p>
                <p className="text-[11px] font-mono text-ink-subtle truncate">{area.gene}</p>
              </div>
              <div className={clsx(
                'w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors',
                on ? 'bg-brand-400 border-brand-400' : 'border-surface-border-light'
              )}>
                {on && <Check className="w-2.5 h-2.5 text-white" />}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

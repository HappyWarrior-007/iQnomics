import React, { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, Plus, FileText, Loader2, Keyboard, FolderOpen } from 'lucide-react'
import { clsx } from 'clsx'
import type { GeneVariant } from '../types'
import { parseGeneticFile } from '../api/client'
import toast from 'react-hot-toast'

interface Props {
  variants: GeneVariant[]
  onChange: (variants: GeneVariant[]) => void
  rawText: string
  onRawTextChange: (text: string) => void
}

const COMMON_GENES = [
  'CYP2D6', 'CYP2C19', 'CYP2C9', 'CYP3A4', 'CYP3A5',
  'SLCO1B1', 'TPMT', 'NUDT15', 'DPYD', 'UGT1A1',
  'MTHFR', 'VKORC1', 'G6PD', 'HLA-B', 'APOE',
]

const emptyVariant = (): GeneVariant => ({ gene: '', rsid: '', diplotype: '', phenotype: '' })
type InputTab = 'manual' | 'upload' | 'text'

export default function GeneticInputSection({ variants, onChange, rawText, onRawTextChange }: Props) {
  const [tab, setTab] = useState<InputTab>('manual')
  const [uploading, setUploading] = useState(false)

  const onDrop = useCallback(async (files: File[]) => {
    if (!files[0]) return
    setUploading(true)
    try {
      const result = await parseGeneticFile(files[0])
      onChange(result.variants)
      onRawTextChange(result.raw_text)
      toast.success(`Parsed ${result.variants.length} gene variants`)
      setTab('manual')
    } catch {
      toast.error('Could not parse file — try entering variants manually.')
    } finally {
      setUploading(false)
    }
  }, [onChange, onRawTextChange])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/plain': ['.vcf', '.txt', '.csv'], 'text/csv': ['.csv'] },
    multiple: false,
  })

  const addVariant     = () => onChange([...variants, emptyVariant()])
  const removeVariant  = (i: number) => onChange(variants.filter((_, idx) => idx !== i))
  const updateVariant  = (i: number, field: keyof GeneVariant, value: string) => {
    const updated = [...variants]
    updated[i] = { ...updated[i], [field]: value }
    onChange(updated)
  }
  const addCommonGene  = (gene: string) => {
    if (!variants.some(v => v.gene === gene))
      onChange([...variants, { ...emptyVariant(), gene }])
  }

  const TABS: { id: InputTab; label: string; icon: React.ReactNode }[] = [
    { id: 'manual', label: 'Manual', icon: <Keyboard className="w-3.5 h-3.5" /> },
    { id: 'upload', label: 'Upload', icon: <FolderOpen className="w-3.5 h-3.5" /> },
    { id: 'text',   label: 'Paste',  icon: <FileText className="w-3.5 h-3.5" /> },
  ]

  return (
    <div className="space-y-4">
      {/* Tab switcher */}
      <div className="flex gap-1 bg-surface p-1 rounded-xl w-fit border border-surface-border">
        {TABS.map(({ id, label, icon }) => (
          <button
            key={id} onClick={() => setTab(id)}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors',
              tab === id ? 'bg-white text-ink shadow-sm border border-surface-border' : 'text-ink-muted hover:text-ink'
            )}
          >
            {icon}{label}
          </button>
        ))}
      </div>

      {/* Manual Entry */}
      {tab === 'manual' && (
        <div className="space-y-3">
          <div>
            <p className="text-[12px] text-ink-muted mb-2 font-medium">Quick-add pharmacogenes</p>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_GENES.map(gene => {
                const added = variants.some(v => v.gene === gene)
                return (
                  <button
                    key={gene} onClick={() => addCommonGene(gene)} disabled={added}
                    className={clsx(
                      'px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all border',
                      added
                        ? 'bg-brand-100 border-brand-200 text-brand-600 cursor-default'
                        : 'bg-white border-surface-border text-ink-muted hover:bg-brand-100 hover:border-brand-200 hover:text-brand-600'
                    )}
                  >
                    {added ? '✓ ' : ''}{gene}
                  </button>
                )
              })}
            </div>
          </div>

          {variants.length === 0 && (
            <div className="text-center py-6 rounded-xl border border-dashed border-surface-border-light">
              <p className="text-[13px] text-ink-subtle">Click a gene chip above or add manually below</p>
            </div>
          )}

          <div className="space-y-2">
            {variants.map((v, i) => (
              <div key={i} className="bg-surface rounded-xl p-3 border border-surface-border group">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[11px] text-ink-muted mb-1 block">Gene *</label>
                    <input className="input text-[12px] font-mono py-2" placeholder="CYP2D6"
                      value={v.gene} onChange={e => updateVariant(i, 'gene', e.target.value.toUpperCase())} />
                  </div>
                  <div>
                    <label className="text-[11px] text-ink-muted mb-1 block">rsID</label>
                    <input className="input text-[12px] font-mono py-2" placeholder="rs3892097"
                      value={v.rsid || ''} onChange={e => updateVariant(i, 'rsid', e.target.value)} />
                  </div>
                  <div>
                    <label className="text-[11px] text-ink-muted mb-1 block">Diplotype</label>
                    <input className="input text-[12px] font-mono py-2" placeholder="*1/*4"
                      value={v.diplotype || ''} onChange={e => updateVariant(i, 'diplotype', e.target.value)} />
                  </div>
                  <div>
                    <label className="text-[11px] text-ink-muted mb-1 block">Phenotype</label>
                    <input className="input text-[12px] py-2" placeholder="Poor Metabolizer"
                      value={v.phenotype || ''} onChange={e => updateVariant(i, 'phenotype', e.target.value)} />
                  </div>
                </div>
                <button onClick={() => removeVariant(i)}
                  className="mt-2 text-ink-subtle hover:text-red-500 transition-colors text-[11px] flex items-center gap-1 opacity-0 group-hover:opacity-100"
                >
                  <X className="w-3 h-3" /> Remove
                </button>
              </div>
            ))}
          </div>

          <button onClick={addVariant}
            className="flex items-center gap-1.5 text-[12px] text-brand-400 hover:text-brand-600 transition-colors font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Add variant manually
          </button>
        </div>
      )}

      {/* Upload */}
      {tab === 'upload' && (
        <div
          {...getRootProps()}
          className={clsx(
            'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all',
            isDragActive
              ? 'border-brand-400 bg-brand-100 scale-[1.01]'
              : 'border-surface-border-light hover:border-brand-300 hover:bg-brand-100/50'
          )}
        >
          <input {...getInputProps()} />
          {uploading ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 text-brand-400 animate-spin" />
              <p className="text-ink-muted text-[13px]">Parsing genetic file…</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-surface-border flex items-center justify-center shadow-sm">
                <Upload className="w-5 h-5 text-ink-subtle" />
              </div>
              <div>
                <p className="text-ink font-medium text-[13px]">
                  {isDragActive ? 'Drop it here' : 'Drop your genetic file'}
                </p>
                <p className="text-ink-subtle text-[12px] mt-1">VCF · 23andMe TXT · CSV — or click to browse</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Paste Text */}
      {tab === 'text' && (
        <div className="space-y-2">
          <textarea
            className="input font-mono text-[12px] min-h-[160px] resize-y leading-relaxed"
            placeholder={`Paste genetic report, lab results, or raw variant data…\n\nExamples:\nCYP2D6 *1/*4 — Poor Metabolizer\nCYP2C19 *1/*2 — Intermediate Metabolizer\nMTHFR rs1801133 CT heterozygous`}
            value={rawText}
            onChange={e => onRawTextChange(e.target.value)}
          />
          <p className="text-[12px] text-ink-subtle flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-ink-subtle" />
            AI extracts gene names, diplotypes, rsIDs and phenotypes automatically
          </p>
        </div>
      )}
    </div>
  )
}

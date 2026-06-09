export interface GeneVariant {
  gene: string
  variant?: string
  rsid?: string
  diplotype?: string
  phenotype?: string
  allele1?: string
  allele2?: string
}

export interface Medication {
  name: string
  dose?: string
  frequency?: string
}

export interface DietFocus {
  area: string
  label: string
}

export interface AnalysisRequest {
  patient_name: string
  patient_age: number
  patient_sex: string
  gene_variants: GeneVariant[]
  medications: Medication[]
  diet_focus: string[]
  raw_genetic_text?: string
}

export interface DrugRecommendation {
  drug: string
  gene: string
  phenotype: string
  recommendation: string
  classification: 'use_as_directed' | 'use_with_caution' | 'consider_alternative' | 'avoid'
  metabolizer_status?: string
  cpic_level?: string
  adverse_risk?: string
  dosage_guidance?: string
}

export interface NutritionRecommendation {
  gene: string
  rsid?: string
  trait: string
  recommendation: string
  dietary_implication: string
  classification: 'optimal' | 'monitor' | 'adjust'
}

export interface AnalysisResult {
  patient_name: string
  patient_age: number
  patient_sex: string
  analysis_date: string
  drug_recommendations: DrugRecommendation[]
  nutrition_recommendations: NutritionRecommendation[]
  gene_summary: GeneSummary[]
  clinical_report: string
  patient_report: string
  disclaimer: string
}

export interface GeneSummary {
  gene: string
  phenotype: string
  metabolizer_status?: string
  implications: string[]
}

export type AnalysisStep = 'idle' | 'parsing' | 'pgx_lookup' | 'nutrigenomics' | 'generating_report' | 'done' | 'error'

export interface SavedReport {
  id: string
  savedAt: string   // ISO date string
  result: AnalysisResult
}

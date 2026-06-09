import axios from 'axios'
import type { AnalysisRequest, AnalysisResult } from '../types'

const api = axios.create({
  baseURL: '/api',
  timeout: 120000, // 2 min — LLM calls can be slow
})

export const analyzeGenomics = async (payload: AnalysisRequest): Promise<AnalysisResult> => {
  const { data } = await api.post<AnalysisResult>('/analyze', payload)
  return data
}

export const parseGeneticFile = async (file: File): Promise<{ variants: import('../types').GeneVariant[]; raw_text: string }> => {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post('/parse-genetic-file', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export const downloadReport = async (result: AnalysisResult, type: 'clinical' | 'patient'): Promise<Blob> => {
  const { data } = await api.post(
    '/generate-pdf',
    { result, report_type: type },
    { responseType: 'blob' }
  )
  return data
}

export const healthCheck = async (): Promise<{ status: string; sources: string[] }> => {
  const { data } = await api.get('/health')
  return data
}

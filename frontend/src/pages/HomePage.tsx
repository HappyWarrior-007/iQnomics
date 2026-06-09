import React from 'react'
import { Link } from 'react-router-dom'
import { Dna, Pill, Salad, FileText, ChevronRight, Shield, Database, Brain } from 'lucide-react'
import { motion } from 'framer-motion'

const features = [
  {
    icon: Dna,
    title: 'Genetic Variant Analysis',
    description: 'Upload VCF files, 23andMe exports, or manually enter gene variants and SNPs.',
    color: 'from-brand-500 to-brand-600',
  },
  {
    icon: Pill,
    title: 'Pharmacogenomics',
    description: 'Discover how your genes affect drug metabolism — metabolizer status, dosage guidance, and adverse reaction risk.',
    color: 'from-genomic-500 to-genomic-600',
  },
  {
    icon: Salad,
    title: 'Nutrigenomics',
    description: 'Personalised dietary recommendations based on your genetic profile — from folate needs to lactose tolerance.',
    color: 'from-emerald-500 to-emerald-600',
  },
  {
    icon: FileText,
    title: 'Dual Reports',
    description: 'Generate a detailed clinical report for your doctor and a plain-English patient report for yourself.',
    color: 'from-amber-500 to-amber-600',
  },
]

const sources = [
  { name: 'CPIC', description: 'Clinical gene-drug guidelines', url: 'https://cpicpgx.org' },
  { name: 'PharmGKB', description: 'Pharmacogenomics knowledge base', url: 'https://pharmgkb.org' },
  { name: 'GWAS Catalog', description: 'Genome-wide association studies', url: 'https://ebi.ac.uk/gwas' },
  { name: 'ClinVar', description: 'Variant clinical significance', url: 'https://ncbi.nlm.nih.gov/clinvar' },
]

const container = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } }
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }

export default function HomePage() {
  return (
    <div className="space-y-20">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center pt-8 pb-4"
      >
        <div className="inline-flex items-center gap-2 bg-brand-900/30 border border-brand-700/40 rounded-full px-4 py-1.5 text-sm text-brand-300 mb-6">
          <Database className="w-3.5 h-3.5" />
          Powered by CPIC · PharmGKB · GWAS Catalog · ClinVar
        </div>
        <h1 className="text-5xl sm:text-6xl font-bold text-white leading-tight mb-6">
          Your Genes.<br />
          <span className="bg-gradient-to-r from-brand-400 to-genomic-400 bg-clip-text text-transparent">
            Your Medicine. Your Diet.
          </span>
        </h1>
        <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          iQnomics analyses your genetic variants against the world's leading pharmacogenomics and 
          nutrigenomics databases to generate personalised medication and dietary recommendations.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link to="/analyze" className="btn-primary flex items-center gap-2 text-base">
            Start Analysis
            <ChevronRight className="w-4 h-4" />
          </Link>
          <Link to="/reports" className="btn-secondary flex items-center gap-2 text-base">
            View Sample Report
          </Link>
        </div>

        {/* Disclaimer banner */}
        <div className="mt-8 inline-flex items-start gap-2.5 bg-amber-900/20 border border-amber-700/30 rounded-xl px-5 py-3 text-sm text-amber-300 max-w-xl text-left">
          <Shield className="w-4 h-4 mt-0.5 shrink-0" />
          <span>Decision-support tool only. All results should be reviewed by a qualified physician before any clinical action is taken.</span>
        </div>
      </motion.section>

      {/* Features */}
      <motion.section variants={container} initial="hidden" whileInView="show" viewport={{ once: true }}>
        <h2 className="text-2xl font-bold text-white text-center mb-10">What iQnomics Does</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f) => (
            <motion.div key={f.title} variants={item} className="card p-6 hover:border-slate-700 transition-colors">
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-4`}>
                <f.icon className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{f.description}</p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* How it works */}
      <section>
        <h2 className="text-2xl font-bold text-white text-center mb-10">How It Works</h2>
        <div className="relative">
          <div className="absolute left-8 top-0 bottom-0 w-px bg-slate-800 hidden sm:block" />
          <div className="space-y-6">
            {[
              { step: '01', title: 'Upload Your Genetic Data', desc: 'Upload a VCF file, 23andMe export, or manually enter your known gene variants and SNPs.' },
              { step: '02', title: 'Add Your Medications', desc: 'Enter the medications you are currently taking or want to evaluate.' },
              { step: '03', title: 'Select Nutrition Focus Areas', desc: 'Choose which dietary and nutritional areas to analyse based on your goals.' },
              { step: '04', title: 'Receive Personalised Reports', desc: 'Get a clinical-grade report for your doctor and a plain-language patient summary for yourself.' },
            ].map(({ step, title, desc }) => (
              <div key={step} className="flex gap-6 items-start">
                <div className="w-16 h-16 rounded-2xl bg-brand-900/30 border border-brand-700/30 flex items-center justify-center shrink-0 relative z-10">
                  <span className="text-brand-400 font-bold text-lg">{step}</span>
                </div>
                <div className="pt-3">
                  <h3 className="font-semibold text-white mb-1">{title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Data Sources */}
      <section>
        <h2 className="text-2xl font-bold text-white text-center mb-3">Built on Public Science</h2>
        <p className="text-slate-400 text-center mb-8 text-sm">All knowledge is sourced from peer-reviewed, publicly available databases.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {sources.map((s) => (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="card p-5 hover:border-slate-600 transition-colors group text-center"
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-800 mx-auto mb-3">
                <Brain className="w-5 h-5 text-brand-400" />
              </div>
              <p className="font-semibold text-white text-sm group-hover:text-brand-300 transition-colors">{s.name}</p>
              <p className="text-slate-500 text-xs mt-1">{s.description}</p>
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}

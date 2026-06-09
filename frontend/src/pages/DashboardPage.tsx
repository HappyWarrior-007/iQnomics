import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  FlaskConical, FileText, Dna, Pill, Salad,
  ChevronRight, Database, Shield, TrendingUp
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } }
const fade    = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }

const QUICK_ACTIONS = [
  {
    to: '/app/analyze',
    icon: FlaskConical,
    label: 'New Analysis',
    desc: 'Run a pharmacogenomics & nutrigenomics analysis',
    gradient: 'from-brand-600 to-brand-700',
    glow: 'shadow-brand-900/40',
    primary: true,
  },
  {
    to: '/app/reports',
    icon: FileText,
    label: 'Sample Reports',
    desc: 'View example clinical and patient reports',
    gradient: 'from-genomic-700 to-genomic-800',
    glow: 'shadow-genomic-900/40',
    primary: false,
  },
]

const CAPABILITY_CARDS = [
  {
    icon: Pill,
    title: 'Pharmacogenomics',
    desc: 'Metabolizer status, drug-gene interactions, CPIC Level A/B guidelines',
    genes: ['CYP2D6', 'CYP2C19', 'CYP2C9', 'SLCO1B1', 'TPMT', 'DPYD'],
    accent: 'border-genomic-800/50 bg-genomic-900/10',
    iconBg: 'bg-genomic-800/60 border-genomic-700/50',
    iconColor: 'text-genomic-300',
    chipColor: 'bg-genomic-900/40 border-genomic-700/40 text-genomic-400',
  },
  {
    icon: Salad,
    title: 'Nutrigenomics',
    desc: 'Diet & nutrition recommendations from GWAS Catalog + curated SNP data',
    genes: ['MTHFR', 'FTO', 'APOE', 'VDR', 'LCT', 'CYP1A2'],
    accent: 'border-emerald-800/50 bg-emerald-900/10',
    iconBg: 'bg-emerald-800/60 border-emerald-700/50',
    iconColor: 'text-emerald-300',
    chipColor: 'bg-emerald-900/40 border-emerald-700/40 text-emerald-400',
  },
]

const DATA_SOURCES = [
  { name: 'CPIC',         desc: 'Level A/B gene-drug guidelines',  url: 'https://cpicpgx.org'             },
  { name: 'PharmGKB',     desc: 'Pharmacogenomics knowledge base', url: 'https://pharmgkb.org'            },
  { name: 'GWAS Catalog', desc: 'Genome-wide association studies', url: 'https://www.ebi.ac.uk/gwas'     },
  { name: 'ClinVar',      desc: 'Variant clinical significance',   url: 'https://ncbi.nlm.nih.gov/clinvar'},
]

export default function DashboardPage() {
  const { user } = useAuth()
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="max-w-5xl mx-auto space-y-10">

      {/* Welcome */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-slate-400 text-sm">{greeting},</p>
        <h1 className="text-3xl font-bold text-white mt-0.5">
          {user?.name} <span className="text-slate-600 font-normal text-xl">·</span>{' '}
          <span className="text-xl font-normal text-slate-400 capitalize">{user?.role}</span>
        </h1>
        <p className="text-slate-500 text-sm mt-1.5">
          Welcome to iQnomics — your personalised pharmacogenomics and nutrigenomics intelligence platform.
        </p>
      </motion.div>

      {/* Quick action cards */}
      <motion.div variants={stagger} initial="hidden" animate="show" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {QUICK_ACTIONS.map(a => (
          <motion.div key={a.to} variants={fade}>
            <Link
              to={a.to}
              className={`group flex items-center justify-between gap-4 p-6 rounded-2xl border border-slate-800 bg-slate-900 hover:border-slate-700 transition-all hover:shadow-xl hover:${a.glow} block`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${a.gradient} flex items-center justify-center shadow-md`}>
                  <a.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-white">{a.label}</p>
                  <p className="text-slate-400 text-sm mt-0.5">{a.desc}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-slate-300 group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          </motion.div>
        ))}
      </motion.div>

      {/* Capability overview */}
      <section>
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-brand-400" />
          What this platform analyses
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CAPABILITY_CARDS.map(c => (
            <div key={c.title} className={`rounded-2xl border p-5 ${c.accent}`}>
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${c.iconBg}`}>
                  <c.icon className={`w-4.5 h-4.5 ${c.iconColor}`} />
                </div>
                <div>
                  <p className="font-semibold text-white text-sm">{c.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{c.desc}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {c.genes.map(g => (
                  <span key={g} className={`text-xs font-mono px-2 py-0.5 rounded-full border ${c.chipColor}`}>{g}</span>
                ))}
                <span className={`text-xs font-mono px-2 py-0.5 rounded-full border ${c.chipColor} opacity-60`}>+more</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How to use — steps */}
      <section>
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Dna className="w-4 h-4 text-brand-400" />
          How to run an analysis
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {[
            { n: '1', title: 'Enter Genetic Data',    desc: 'Upload a VCF, 23andMe file, or enter gene variants manually' },
            { n: '2', title: 'Add Medications',        desc: 'List medications to check for gene-drug interactions'        },
            { n: '3', title: 'Select Nutrition Areas', desc: 'Choose which dietary traits to analyse'                      },
            { n: '4', title: 'Get Your Reports',       desc: 'Receive a clinical PDF and a plain-English patient summary'  },
          ].map(s => (
            <div key={s.n} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <div className="w-8 h-8 rounded-lg bg-brand-900/40 border border-brand-700/30 flex items-center justify-center mb-3">
                <span className="text-brand-400 font-bold text-sm">{s.n}</span>
              </div>
              <p className="font-semibold text-white text-sm">{s.title}</p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <Link to="/app/analyze" className="btn-primary inline-flex items-center gap-2 text-sm">
            <FlaskConical className="w-4 h-4" />
            Start Your First Analysis
          </Link>
        </div>
      </section>

      {/* Data sources */}
      <section>
        <h2 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
          <Database className="w-4 h-4 text-slate-400" />
          Public data sources
        </h2>
        <p className="text-sm text-slate-500 mb-4">All knowledge is sourced from peer-reviewed, publicly available databases — no proprietary data.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {DATA_SOURCES.map(s => (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-4 transition-colors group"
            >
              <p className="font-semibold text-white text-sm group-hover:text-brand-300 transition-colors">{s.name}</p>
              <p className="text-xs text-slate-500 mt-1">{s.desc}</p>
            </a>
          ))}
        </div>
      </section>

      {/* Disclaimer */}
      <div className="flex items-start gap-3 bg-amber-900/10 border border-amber-800/30 rounded-xl px-4 py-3">
        <Shield className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-700 leading-relaxed">
          iQnomics is a decision-support tool only. All analysis results must be reviewed by a qualified physician or clinical pharmacist before any clinical action is taken. This platform does not prescribe medication and is not a substitute for professional medical advice.
        </p>
      </div>

    </div>
  )
}

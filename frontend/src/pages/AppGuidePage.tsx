import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, FlaskConical, Dna, Pill, Salad, FileText,
  ChevronDown, ChevronUp, Database, Shield, ExternalLink,
  CheckCircle2, AlertTriangle, Info, Zap, Microscope
} from 'lucide-react'
import { clsx } from 'clsx'

function Section({ icon, title, subtitle, children, defaultOpen = false }: {
  icon: React.ReactNode; title: string; subtitle: string
  children: React.ReactNode; defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="bg-white border border-surface-border rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-4 px-6 py-5 hover:bg-surface/60 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-surface border border-surface-border flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div>
            <p className="font-medium text-ink text-[14px]">{title}</p>
            <p className="text-[12px] text-ink-subtle mt-0.5">{subtitle}</p>
          </div>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-ink-subtle shrink-0" /> : <ChevronDown className="w-4 h-4 text-ink-subtle shrink-0" />}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            <div className="px-6 pb-6 pt-1 border-t border-surface-border">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function AppGuidePage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h1 className="text-[22px] font-medium text-ink tracking-tight">App Guide</h1>
            <p className="text-ink-muted text-[13px]">How iQnomics works · data sources · coverage</p>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <Link to="/app/analyze" className="btn-primary flex items-center gap-2"><FlaskConical className="w-4 h-4" /> Start New Analysis</Link>
        </div>
      </motion.div>

      {/* Disclaimer */}
      <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
        <Shield className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
        <p className="text-[12px] text-amber-700 leading-relaxed">
          iQnomics is a <strong className="font-medium">decision-support tool only</strong>. All results must be reviewed by a qualified physician or clinical pharmacist before any clinical action is taken. This platform does not prescribe medication.
        </p>
      </div>

      {/* How to use */}
      <Section defaultOpen icon={<Zap className="w-4 h-4 text-brand-400" />} title="How to run an analysis" subtitle="Four steps from genetic data to personalised reports">
        <div className="space-y-4 mt-3">
          {[
            { n:'01', cls:'bg-brand-100 border-brand-200 text-brand-700', title:'Enter your genetic data',   desc:'Three input methods:', bullets:['Manual entry — type known gene names, diplotypes (e.g. *1/*4), rsIDs, or phenotypes directly','File upload — drop a VCF file, 23andMe TXT export, or CSV','Paste text — paste any lab report text; the AI extracts gene variants automatically'] },
            { n:'02', cls:'bg-surface border-surface-border text-ink-muted',  title:'Add your medications',     desc:'Enter drugs you are taking or want to evaluate. Quick-add from 20 common PGx-relevant medications.', bullets:['Drug name is required; dose and frequency are optional','The system fuzzy-matches drug names against the CPIC knowledge base'] },
            { n:'03', cls:'bg-surface border-surface-border text-ink-muted',  title:'Select nutrition focus areas', desc:'12 dietary areas available — toggle which ones to analyse:', bullets:['Folate & B vitamins, Vitamin D, Fats & cholesterol, Weight & BMI','Lactose tolerance, Caffeine, Blood sugar, Alcohol metabolism','Iron absorption, Vitamin C, Gluten sensitivity, Antioxidants'] },
            { n:'04', cls:'bg-amber-50 border-amber-200 text-amber-700', title:'Download your reports', desc:'Two PDF reports are generated:', bullets:['Clinical Report — technical detail for your physician: CPIC levels, metabolizer status, dosage guidance, adverse risks','Patient Report — plain English summary: what your genes mean, what to discuss with your doctor'] },
          ].map(s => (
            <div key={s.n} className="flex gap-4">
              <div className={clsx('w-9 h-9 rounded-xl border flex items-center justify-center font-bold text-[13px] shrink-0 mt-0.5', s.cls)}>{s.n}</div>
              <div>
                <p className="font-medium text-ink text-[13px]">{s.title}</p>
                <p className="text-[12px] text-ink-muted mt-1 leading-relaxed">{s.desc}</p>
                <ul className="mt-2 space-y-1">
                  {s.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-[12px] text-ink-subtle">
                      <span className="text-surface-border-light mt-1 shrink-0">•</span>{b}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* PGx coverage */}
      <Section icon={<Pill className="w-4 h-4 text-ink-muted" />} title="Pharmacogenomics coverage" subtitle="CPIC Level A & B gene-drug pairs">
        <div className="mt-3 space-y-4">
          <p className="text-[13px] text-ink-muted leading-relaxed">Pharmacogenomics analysis uses the CPIC knowledge base (Level A and B pairs only). For each gene in your profile, the system determines metabolizer status and cross-references your medication list.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { gene:'CYP2D6',  meds:'Codeine, tramadol, amitriptyline, tamoxifen, metoprolol', note:'Poor/IM/NM/UM — 4 phenotypes' },
              { gene:'CYP2C19', meds:'Clopidogrel, omeprazole, sertraline, citalopram',         note:'PM/IM/NM/RM/UM — 5 phenotypes' },
              { gene:'CYP2C9',  meds:'Warfarin, ibuprofen, phenytoin',                          note:'PM/IM/NM' },
              { gene:'SLCO1B1', meds:'Simvastatin, atorvastatin',                               note:'Decreased/Normal function' },
              { gene:'TPMT',    meds:'Azathioprine, mercaptopurine',                            note:'PM/IM/NM — myelosuppression risk' },
              { gene:'DPYD',    meds:'Fluorouracil, capecitabine',                              note:'PM/IM/NM — toxicity risk' },
              { gene:'UGT1A1',  meds:'Irinotecan',                                              note:'PM/NM — neutropenia risk' },
              { gene:'VKORC1',  meds:'Warfarin',                                                note:'Low/Normal/High expression' },
              { gene:'G6PD',    meds:'Rasburicase, dapsone',                                    note:'Deficient/Normal' },
              { gene:'HLA-B',   meds:'Abacavir (*57:01), allopurinol (*58:01)',                 note:'Hypersensitivity / SCAR risk' },
            ].map(r => (
              <div key={r.gene} className="bg-surface border border-surface-border rounded-xl p-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-mono font-bold text-brand-600 text-[13px]">{r.gene}</span>
                  <span className="text-[11px] text-ink-subtle bg-white px-1.5 py-0.5 rounded-full border border-surface-border">{r.note}</span>
                </div>
                <p className="text-[12px] text-ink-muted">{r.meds}</p>
              </div>
            ))}
          </div>
          <div className="flex items-start gap-2.5 bg-brand-100 border border-brand-200 rounded-xl px-4 py-3 text-[12px] text-brand-700">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-brand-500" />
            Diplotype → phenotype inference is built in. For example, CYP2D6 *1/*4 is automatically classified as Poor Metabolizer.
          </div>
        </div>
      </Section>

      {/* Nutrigenomics coverage */}
      <Section icon={<Salad className="w-4 h-4 text-brand-400" />} title="Nutrigenomics coverage" subtitle="SNP → dietary trait associations from GWAS Catalog">
        <div className="mt-3 space-y-4">
          <p className="text-[13px] text-ink-muted leading-relaxed">Nutrigenomics analysis maps your gene variants against a curated knowledge base of validated SNP → nutrition associations.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { gene:'MTHFR',   rsid:'rs1801133, rs1801131', trait:'Folate & B-vitamin metabolism',    emoji:'🥬' },
              { gene:'MTRR',    rsid:'rs1801394',             trait:'Vitamin B12 cycle',               emoji:'💊' },
              { gene:'LCT',     rsid:'rs4988235',             trait:'Lactose tolerance',               emoji:'🥛' },
              { gene:'FTO',     rsid:'rs9939609',             trait:'Weight regulation & obesity risk',emoji:'⚖️' },
              { gene:'APOE',    rsid:'rs429358, rs7412',      trait:'Fat & cholesterol metabolism',    emoji:'🫀' },
              { gene:'FADS1',   rsid:'rs174546',              trait:'Omega-3/6 fatty acid conversion', emoji:'🐟' },
              { gene:'VDR',     rsid:'rs2228570, rs731236',   trait:'Vitamin D receptor sensitivity',  emoji:'☀️' },
              { gene:'CYP1A2',  rsid:'rs762551',              trait:'Caffeine metabolism speed',       emoji:'☕' },
              { gene:'TCF7L2',  rsid:'rs7903146',             trait:'Blood sugar & T2 diabetes risk',  emoji:'🍬' },
              { gene:'ALDH2',   rsid:'rs671',                 trait:'Alcohol metabolism',              emoji:'🍷' },
              { gene:'HFE',     rsid:'rs1800562',             trait:'Iron absorption',                 emoji:'🔩' },
              { gene:'SLC23A1', rsid:'rs33972313',            trait:'Vitamin C transport',             emoji:'🍊' },
            ].map(r => (
              <div key={r.gene} className="flex items-start gap-2.5 bg-surface border border-surface-border rounded-xl p-3">
                <span className="text-lg leading-none mt-0.5">{r.emoji}</span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-brand-600 text-[13px]">{r.gene}</span>
                    <span className="text-[11px] font-mono text-ink-subtle">{r.rsid}</span>
                  </div>
                  <p className="text-[12px] text-ink-muted mt-0.5">{r.trait}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* Understanding results */}
      <Section icon={<Microscope className="w-4 h-4 text-ink-muted" />} title="Understanding your results" subtitle="How to read the pharmacogenomics and nutrigenomics panels">
        <div className="mt-3 space-y-5">
          <div>
            <p className="text-[13px] font-medium text-ink mb-2">Pharmacogenomics classifications</p>
            <div className="space-y-2">
              {[
                { label:'Use as Directed',      cls:'bg-brand-100 text-brand-700 border-brand-200', icon:CheckCircle2, desc:'No pharmacogenomic concern at standard dosing for your phenotype.' },
                { label:'Use with Caution',     cls:'bg-amber-50 text-amber-700 border-amber-200',  icon:AlertTriangle, desc:'Elevated risk or altered response — review dose with your physician.' },
                { label:'Consider Alternative', cls:'bg-orange-50 text-orange-700 border-orange-200', icon:AlertTriangle, desc:'A different drug or formulation may work better for your genotype.' },
                { label:'Avoid',                cls:'bg-red-50 text-red-700 border-red-200',         icon:AlertTriangle, desc:'Strong pharmacogenomic evidence to avoid this drug at any dose.' },
              ].map(c => (
                <div key={c.label} className="flex items-start gap-3">
                  <span className={clsx('text-[11px] font-medium px-2.5 py-1 rounded-full border shrink-0', c.cls)}>{c.label}</span>
                  <p className="text-[12px] text-ink-muted leading-relaxed pt-1">{c.desc}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[13px] font-medium text-ink mb-2">Nutrigenomics classifications</p>
            <div className="space-y-2">
              {[
                { label:'On Track',       cls:'bg-brand-100 text-brand-700 border-brand-200', desc:'Your genotype is at baseline risk for this nutritional area.' },
                { label:'Worth Watching', cls:'bg-sky-50 text-sky-700 border-sky-200',        desc:'Moderate genetic influence — dietary awareness is beneficial.' },
                { label:'Adjust Diet',    cls:'bg-amber-50 text-amber-700 border-amber-200',  desc:"Your genes suggest a meaningful dietary adjustment is recommended." },
              ].map(c => (
                <div key={c.label} className="flex items-start gap-3">
                  <span className={clsx('text-[11px] font-medium px-2.5 py-1 rounded-full border shrink-0', c.cls)}>{c.label}</span>
                  <p className="text-[12px] text-ink-muted leading-relaxed pt-1">{c.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      {/* Data sources */}
      <Section icon={<Database className="w-4 h-4 text-ink-muted" />} title="Data sources" subtitle="All public domain, peer-reviewed, no proprietary data">
        <div className="mt-3 space-y-3">
          {[
            { name:'CPIC',              url:'https://cpicpgx.org',               badge:'Live API',      cls:'text-brand-700',   desc:'Clinical Pharmacogenetics Implementation Consortium. Gene-drug pair guidelines graded by evidence level. The MVP uses Level A and B pairs.' },
            { name:'PharmGKB / ClinPGx', url:'https://pharmgkb.org',             badge:'TSV downloads', cls:'text-ink',         desc:'NIH-funded pharmacogenomics knowledge base. Curated gene-drug variant annotations, FDA drug label PGx sections, and clinical annotation data.' },
            { name:'GWAS Catalog',      url:'https://www.ebi.ac.uk/gwas',        badge:'Live API',      cls:'text-brand-600',   desc:'NHGRI-EBI catalog of genome-wide association studies. Used as the reference for SNP-trait associations in the nutrigenomics knowledge base.' },
            { name:'ClinVar',           url:'https://ncbi.nlm.nih.gov/clinvar',  badge:'Live API',      cls:'text-amber-700',   desc:'NCBI archive of variant-condition relationships and clinical significance. Used to enrich rsID annotations.' },
          ].map(s => (
            <div key={s.name} className="bg-surface border border-surface-border rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className={clsx('font-medium text-[13px]', s.cls)}>{s.name}</span>
                  <span className="text-[11px] bg-white border border-surface-border text-ink-muted px-2 py-0.5 rounded-full">{s.badge}</span>
                </div>
                <a href={s.url} target="_blank" rel="noreferrer"
                  className="text-[11px] text-ink-subtle hover:text-ink flex items-center gap-1 transition-colors"
                >Visit <ExternalLink className="w-3 h-3" /></a>
              </div>
              <p className="text-[12px] text-ink-muted leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Input formats */}
      <Section icon={<FileText className="w-4 h-4 text-ink-muted" />} title="Supported input formats" subtitle="Genetic data upload and manual entry options">
        <div className="mt-3 space-y-3">
          {[
            { fmt:'VCF (.vcf)',              desc:'Standard Variant Call Format. CHROM, POS, REF, ALT, and GT fields are used.' },
            { fmt:'23andMe raw data (.txt)', desc:'Export from 23andMe — tab-separated rsid, chromosome, position, genotype format.' },
            { fmt:'CSV (.csv)',              desc:'Custom CSV with gene, rsid, diplotype, or phenotype columns.' },
            { fmt:'Free text (paste)',       desc:'Any lab report text — the AI extracts gene names, diplotypes, rsIDs, and phenotypes automatically.' },
            { fmt:'Manual entry',            desc:'Type gene names directly and optionally fill in diplotype, rsID, or phenotype.' },
          ].map(f => (
            <div key={f.fmt} className="flex gap-3">
              <code className="text-[11px] font-mono text-brand-700 bg-brand-100 border border-brand-200 px-2 py-1 rounded-lg shrink-0 h-fit mt-0.5">{f.fmt}</code>
              <p className="text-[12px] text-ink-muted leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Bottom CTA */}
      <div className="bg-brand-800 rounded-2xl p-8 text-center">
        <Dna className="w-8 h-8 text-brand-300 mx-auto mb-3" />
        <p className="font-medium text-brand-100 mb-1">Ready to run your analysis?</p>
        <p className="text-[13px] text-brand-300 mb-5">Enter your genetic data, medications and diet focus areas to get personalised reports.</p>
        <Link to="/app/analyze" className="inline-flex items-center gap-2 bg-brand-400 hover:bg-brand-300 text-white font-medium px-6 py-2.5 rounded-full text-[13px] transition-colors">
          <FlaskConical className="w-4 h-4" /> Start New Analysis
        </Link>
      </div>
    </div>
  )
}

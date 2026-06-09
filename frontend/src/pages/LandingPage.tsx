import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Dna, Pill, Salad, FileText, Upload, Cpu, Database,
  Shield, Lock, CheckCircle2, ArrowRight, Sparkles,
  FlaskConical, BookOpen, User, Stethoscope, Building2,
  Info,
} from 'lucide-react'

/* ─── animation helpers ─────────────────────────────────────────────── */
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } }
const fade    = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.45 } } }

/* ─── data ───────────────────────────────────────────────────────────── */
const STEPS = [
  { n: '1', icon: Upload,   title: 'Upload data',           desc: 'DNA report, medication list, and diet context in any standard PGx or SNP format' },
  { n: '2', icon: Cpu,      title: 'AI extracts variants',  desc: 'Gene markers, metaboliser status, and drug-gene pairs are identified and structured' },
  { n: '3', icon: Database, title: 'Knowledge matching',    desc: 'Cross-referenced against PharmGKB and curated nutrigenomic evidence bases' },
  { n: '4', icon: FileText, title: 'Two reports generated', desc: 'A clinical summary for your physician and a plain-English version for you' },
]

const CAPS = [
  {
    icon: Pill, label: 'Pharmacogenomics', title: 'How your genes shape drug response',
    desc: 'Understand metaboliser status, predict adverse reactions, and identify which medications may need dose adjustments — all from your genetic profile.',
    tags: ['Metaboliser phenotype', 'Dosage guidance', 'Adverse reaction risk', 'Drug efficacy'],
    accent: true,
  },
  {
    icon: Salad, label: 'Nutrigenomics', title: 'How your genes shape nutrition needs',
    desc: 'Discover which nutrients your body processes differently, which foods to prioritise, and how genetic variation affects your dietary requirements.',
    tags: ['Folate metabolism', 'Lactose tolerance', 'Omega-3 response', 'Caffeine sensitivity'],
    accent: false,
  },
  {
    icon: FileText, label: 'Dual-mode reports', title: 'One dataset, two audiences',
    desc: 'The clinical report speaks to your physician with full variant detail. The patient report explains what it means for you — clearly, honestly, and without alarm.',
    tags: ['PDF download', 'Shareable link', 'Clinic-ready format'],
    accent: false,
  },
  {
    icon: Shield, label: 'Evidence-grounded', title: 'Built on public science, not assumptions',
    desc: 'Every recommendation traces back to peer-reviewed pharmacogenomics evidence. iQnomics surfaces the data — your physician makes the clinical call.',
    tags: ['PharmGKB', 'CPIC guidelines', 'Decision-support only'],
    accent: false,
  },
]

const CLINICAL_ROWS = [
  { label: 'Gene variant',  value: 'CYP2D6 *4/*4',          pill: null },
  { label: 'Phenotype',     value: 'Poor metaboliser',        pill: 'amber' },
  { label: 'Codeine',       value: 'Contraindicated',         pill: 'red' },
  { label: 'Fluoxetine',    value: 'Reduce starting dose',    pill: 'amber' },
  { label: 'MTHFR C677T',   value: 'Heterozygous carrier',    pill: 'amber' },
  { label: 'Folate activity', value: '~40% reduced',          pill: null },
]

const PATIENT_ROWS = [
  { label: 'What this means', value: 'Your body processes certain medicines more slowly than average' },
  { label: 'Pain medication',  value: 'Codeine is unlikely to work safely — ask about alternatives' },
  { label: 'Antidepressants',  value: 'A lower starting dose is likely better for you' },
  { label: 'Nutrition tip',    value: 'More leafy greens and folate-rich foods may help you' },
  { label: 'Your next step',   value: 'Share with your doctor', pill: 'green' },
]

const AUDIENCE = [
  {
    icon: User, color: 'bg-brand-100 border-brand-200', iconColor: 'text-brand-600',
    title: 'Patients',
    desc: 'Finally understand why a medication didn\'t work, or why you react differently. Walk into your next appointment informed.',
  },
  {
    icon: Stethoscope, color: 'bg-blue-50 border-blue-200', iconColor: 'text-blue-600',
    title: 'Clinicians',
    desc: 'Get structured PGx context fast. Reduce trial-and-error for high-impact drug classes and bring personalised medicine into your practice.',
  },
  {
    icon: Building2, color: 'bg-amber-50 border-amber-200', iconColor: 'text-amber-700',
    title: 'Health systems',
    desc: 'A prototype-grade integration point for PGx decision support. Evaluate, extend, and build towards clinical deployment at your own pace.',
  },
]

/* ─── status pill helper ─────────────────────────────────────────────── */
function StatusPill({ type }: { type: string }) {
  const map: Record<string, string> = {
    amber: 'bg-amber-50 text-amber-800 border border-amber-200',
    red:   'bg-red-50 text-red-800 border border-red-200',
    green: 'bg-brand-100 text-brand-700 border border-brand-200',
  }
  const labels: Record<string, string> = {
    amber: 'Attention needed',
    red:   'Contraindicated',
    green: 'Share with your doctor',
  }
  return (
    <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${map[type]}`}>
      {labels[type]}
    </span>
  )
}

/* ─── component ──────────────────────────────────────────────────────── */
export default function LandingPage() {
  return (
    <div className="overflow-hidden text-ink">

      {/* ══ HERO ══════════════════════════════════════════════════════════ */}
      <section className="relative px-6 pt-16 pb-14 text-center overflow-hidden">
        {/* decorative rings */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full border border-surface-border opacity-50 pointer-events-none" />
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[400px] h-[400px] rounded-full border border-surface-border-light opacity-35 pointer-events-none" />

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          {/* eyebrow */}
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[1.4px] uppercase text-brand-600 bg-brand-100 border border-brand-200 rounded-full px-3.5 py-1 mb-6">
            <Sparkles className="w-3 h-3" />
            Pharmacogenomics &amp; Nutrigenomics AI
          </div>

          <h1 className="text-[48px] sm:text-[56px] font-medium leading-[1.08] tracking-[-1.5px] text-ink mb-5">
            Your genes.<br />
            <span className="text-brand-400">Smarter medicine.</span><br />
            <span className="text-brand-300">Better nutrition.</span>
          </h1>

          <p className="text-[16px] text-ink-muted leading-[1.7] max-w-[440px] mx-auto mb-9">
            iQnomics translates your DNA into clear, personalised guidance — how medications
            will work for you, and how your body responds to food.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 bg-brand-400 hover:bg-brand-600 text-white text-[14px] font-medium px-7 py-3 rounded-full transition-colors shadow-sm"
            >
              Upload my report <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/signin"
              className="inline-flex items-center gap-2 bg-white hover:bg-brand-100 text-brand-600 text-[14px] font-medium px-7 py-3 rounded-full border border-surface-border-light transition-colors"
            >
              See sample report ↗
            </Link>
          </div>

          {/* trust strip */}
          <div className="flex flex-wrap items-center justify-center gap-6 text-[12px] text-ink-subtle">
            {[
              { icon: CheckCircle2, text: 'PharmGKB-grounded' },
              { icon: Lock,         text: 'HIPAA-aligned storage' },
              { icon: Shield,       text: 'Decision-support grade' },
              { icon: FileText,     text: 'Dual-mode reports' },
            ].map(t => (
              <div key={t.text} className="flex items-center gap-1.5">
                <t.icon className="w-3.5 h-3.5 text-brand-400" />
                <span>{t.text}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ══ DNA SVG BAND ════════════════════════════════════════════════ */}
      <div className="bg-white border-y border-surface-border py-6 overflow-hidden">
        <svg viewBox="0 0 680 100" width="100%" aria-label="DNA strand with gene markers CYP2D6, SLCO1B1 and MTHFR" role="img">
          <title>iQnomics gene analysis visualization</title>
          <path d="M0,50 C55,16 110,84 165,50 C220,16 275,84 330,50 C385,16 440,84 495,50 C550,16 610,84 680,50" stroke="#1D9E75" strokeWidth="2" fill="none" opacity="0.55"/>
          <path d="M0,50 C55,84 110,16 165,50 C220,84 275,16 330,50 C385,84 440,16 495,50 C550,84 610,16 680,50" stroke="#5DCAA5" strokeWidth="2" fill="none" opacity="0.55"/>
          {[55,110,220,275,385,440,570].map((x, i) => (
            <line key={i} x1={x} y1={i%2===0?29:67} x2={x} y2={i%2===0?71:33} stroke="#9FE1CB" strokeWidth="1.5"/>
          ))}
          {[55,110,220,275,385,440,570].map((x, i) => (<>
            <circle key={`a${i}`} cx={x} cy={i%2===0?29:67} r="4.5" fill="#1D9E75"/>
            <circle key={`b${i}`} cx={x} cy={i%2===0?71:33} r="4.5" fill="#5DCAA5"/>
          </>))}
          <rect x="136" y="38" width="72" height="24" rx="12" fill="#1D9E75"/>
          <text x="172" y="54" textAnchor="middle" fontSize="11" fontWeight="500" fill="#E1F5EE">CYP2D6</text>
          <rect x="306" y="38" width="72" height="24" rx="12" fill="#085041"/>
          <text x="342" y="54" textAnchor="middle" fontSize="11" fontWeight="500" fill="#9FE1CB">SLCO1B1</text>
          <rect x="468" y="38" width="60" height="24" rx="12" fill="#1D9E75"/>
          <text x="498" y="54" textAnchor="middle" fontSize="11" fontWeight="500" fill="#E1F5EE">MTHFR</text>
          <text x="172" y="28" textAnchor="middle" fontSize="10" fill="#0F6E56">Metaboliser</text>
          <text x="342" y="28" textAnchor="middle" fontSize="10" fill="#0F6E56">Statin response</text>
          <text x="498" y="28" textAnchor="middle" fontSize="10" fill="#0F6E56">Folate pathway</text>
        </svg>
      </div>

      {/* ══ STATS BAND ══════════════════════════════════════════════════ */}
      <div className="bg-brand-800 py-10 px-6">
        <div className="max-w-3xl mx-auto grid grid-cols-3 gap-8 text-center">
          {[
            { val: '250+',   label: 'Gene–drug relationships mapped' },
            { val: '2',      label: 'Report formats — clinical & patient' },
            { val: '<3 min', label: 'From upload to personalised report' },
          ].map(s => (
            <div key={s.label}>
              <div className="text-[36px] font-medium text-brand-100 tracking-[-1px] mb-1">{s.val}</div>
              <div className="text-[13px] text-brand-300">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ══ HOW IT WORKS ════════════════════════════════════════════════ */}
      <section id="how-it-works" className="px-6 py-14">
        <div className="max-w-3xl mx-auto">
          <p className="text-[11px] font-medium tracking-[1.4px] uppercase text-brand-400 mb-2">How it works</p>
          <h2 className="text-[30px] font-medium tracking-[-0.5px] text-ink mb-2">From DNA to clarity in four steps</h2>
          <p className="text-[15px] text-ink-muted leading-relaxed max-w-md mb-10">
            Upload once. Our AI handles the science — you get a report your doctor can act on and one you can actually read.
          </p>

          <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-2 sm:grid-cols-4 gap-5 relative"
          >
            {/* connector line (desktop) */}
            <div className="absolute hidden sm:block top-7 left-[12.5%] right-[12.5%] h-px bg-surface-border" />

            {STEPS.map(s => (
              <motion.div key={s.n} variants={fade} className="flex flex-col items-center text-center relative z-10">
                <div className="relative mb-4">
                  <div className="w-14 h-14 rounded-full bg-white border-2 border-brand-400 flex items-center justify-center shadow-sm">
                    <s.icon className="w-5 h-5 text-brand-400" />
                  </div>
                  <div className="absolute -top-1.5 right-[calc(50%-28px)] w-[18px] h-[18px] rounded-full bg-brand-400 text-white text-[10px] font-medium flex items-center justify-center">
                    {s.n}
                  </div>
                </div>
                <p className="text-[13px] font-medium text-ink mb-1">{s.title}</p>
                <p className="text-[11px] text-ink-muted leading-[1.5]">{s.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ══ CAPABILITIES ════════════════════════════════════════════════ */}
      <section className="px-6 py-14 bg-white border-y border-surface-border">
        <div className="max-w-3xl mx-auto">
          <p className="text-[11px] font-medium tracking-[1.4px] uppercase text-brand-400 mb-2">Core capabilities</p>
          <h2 className="text-[30px] font-medium tracking-[-0.5px] text-ink mb-2">Two sciences. One platform.</h2>
          <p className="text-[15px] text-ink-muted leading-relaxed max-w-md mb-10">
            iQnomics brings together pharmacogenomics and nutrigenomics into a single, coherent intelligence layer.
          </p>

          <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
          >
            {CAPS.map(c => (
              <motion.div key={c.title} variants={fade}
                className="bg-surface border border-surface-border rounded-2xl p-6 relative overflow-hidden"
              >
                <div className={`absolute top-0 left-0 right-0 h-[3px] ${c.accent ? 'bg-brand-400' : 'bg-surface-border'} rounded-t-2xl`} />
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-9 h-9 rounded-[10px] bg-brand-100 border border-brand-200 flex items-center justify-center">
                    <c.icon className="w-4 h-4 text-brand-600" />
                  </div>
                  <span className="text-[11px] font-medium tracking-[1px] uppercase text-brand-300">{c.label}</span>
                </div>
                <h3 className="text-[15px] font-medium text-ink mb-2">{c.title}</h3>
                <p className="text-[13px] text-ink-muted leading-[1.6] mb-4">{c.desc}</p>
                <div className="flex flex-wrap gap-1.5">
                  {c.tags.map(t => (
                    <span key={t} className="text-[11px] px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-700 border border-brand-200 font-medium">{t}</span>
                  ))}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ══ SAMPLE REPORTS ══════════════════════════════════════════════ */}
      <section id="reports" className="px-6 py-14">
        <div className="max-w-3xl mx-auto">
          <p className="text-[11px] font-medium tracking-[1.4px] uppercase text-brand-400 mb-2">Sample output</p>
          <h2 className="text-[30px] font-medium tracking-[-0.5px] text-ink mb-2">What your report reveals</h2>
          <p className="text-[15px] text-ink-muted leading-relaxed max-w-md mb-10">
            The same genomic data — rendered two ways. One for your clinician's chart, one for your peace of mind.
          </p>

          <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            {/* Clinical */}
            <motion.div variants={fade} className="rounded-2xl border border-surface-border overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 bg-blue-50 border-b border-surface-border">
                <Stethoscope className="w-4 h-4 text-blue-500" />
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200">
                  Clinical report
                </span>
              </div>
              <div className="bg-white divide-y divide-surface-border">
                {CLINICAL_ROWS.map(r => (
                  <div key={r.label} className="flex items-center justify-between px-4 py-2.5">
                    <span className="text-[12px] text-ink-muted">{r.label}</span>
                    {r.pill
                      ? <StatusPill type={r.pill} />
                      : <span className="text-[12px] font-medium text-ink text-right max-w-[55%]">{r.value}</span>
                    }
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Patient */}
            <motion.div variants={fade} className="rounded-2xl border border-surface-border overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 bg-brand-100 border-b border-surface-border">
                <User className="w-4 h-4 text-brand-600" />
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-brand-200 text-brand-700 border border-brand-300">
                  Patient report
                </span>
              </div>
              <div className="bg-white divide-y divide-surface-border">
                {PATIENT_ROWS.map(r => (
                  <div key={r.label} className="flex items-center justify-between px-4 py-2.5 gap-3">
                    <span className="text-[12px] text-ink-muted shrink-0">{r.label}</span>
                    {'pill' in r && r.pill
                      ? <StatusPill type={r.pill} />
                      : <span className="text-[12px] text-ink-muted text-right">{r.value}</span>
                    }
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>

          {/* Disclaimer */}
          <div className="flex gap-3 items-start bg-surface border border-surface-border rounded-xl px-4 py-3 mt-5">
            <Info className="w-4 h-4 text-brand-400 mt-0.5 shrink-0" />
            <p className="text-[12px] text-ink-muted leading-[1.6]">
              iQnomics is a decision-support tool. All reports should be reviewed with a qualified physician.
              This platform does not prescribe medication, diagnose conditions, or replace clinical judgement.
            </p>
          </div>
        </div>
      </section>

      {/* ══ SCIENCE STRIP ═══════════════════════════════════════════════ */}
      <section id="science" className="bg-white border-y border-surface-border py-7 px-6">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-6">
          <p className="text-[13px] text-ink-muted leading-[1.6] max-w-sm">
            <strong className="text-ink font-medium">Grounded in peer-reviewed science.</strong>{' '}
            Every gene–drug and gene–nutrient insight in iQnomics traces back to curated, publicly available
            pharmacogenomics evidence — not proprietary black boxes.
          </p>
          <div className="flex flex-wrap gap-2.5">
            {[
              { icon: FlaskConical, label: 'PharmGKB' },
              { icon: BookOpen,     label: 'CPIC Guidelines' },
              { icon: Dna,          label: 'SNP databases' },
            ].map(b => (
              <span key={b.label} className="inline-flex items-center gap-1.5 text-[12px] font-medium px-3.5 py-1.5 rounded-full border border-surface-border bg-surface text-brand-600">
                <b.icon className="w-3 h-3" />{b.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ══ AUDIENCE ════════════════════════════════════════════════════ */}
      <section className="px-6 py-14 bg-surface">
        <div className="max-w-3xl mx-auto">
          <p className="text-[11px] font-medium tracking-[1.4px] uppercase text-brand-400 mb-2">Who it's for</p>
          <h2 className="text-[30px] font-medium tracking-[-0.5px] text-ink mb-10">Built for everyone in the equation</h2>

          <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3.5"
          >
            {AUDIENCE.map(a => (
              <motion.div key={a.title} variants={fade}
                className="bg-white border border-surface-border rounded-2xl p-6"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 border ${a.color}`}>
                  <a.icon className={`w-5 h-5 ${a.iconColor}`} />
                </div>
                <h3 className="text-[14px] font-medium text-ink mb-1.5">{a.title}</h3>
                <p className="text-[12px] text-ink-muted leading-[1.6]">{a.desc}</p>
                <div className="inline-flex items-center gap-1 text-[12px] text-brand-400 font-medium mt-3 cursor-pointer hover:text-brand-600 transition-colors">
                  Learn more <ArrowRight className="w-3 h-3" />
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ══ CTA ═════════════════════════════════════════════════════════ */}
      <section className="px-6 py-14">
        <div className="max-w-3xl mx-auto">
          <div className="bg-brand-800 rounded-2xl px-8 py-14 text-center relative overflow-hidden">
            {/* decorative rings */}
            <div className="absolute bottom-[-100px] right-[-100px] w-[300px] h-[300px] rounded-full border border-brand-700 pointer-events-none" />
            <div className="absolute top-[-80px] left-[-80px] w-[240px] h-[240px] rounded-full border border-brand-700 pointer-events-none" />

            <div className="relative">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[1.4px] uppercase text-brand-200 bg-brand-400/20 border border-brand-400 rounded-full px-3.5 py-1 mb-5">
                Early access — free for first 500 users
              </div>
              <h2 className="text-[32px] font-medium text-brand-100 tracking-[-0.5px] mb-3">
                Your genes have been waiting to speak.
              </h2>
              <p className="text-[15px] text-brand-300 leading-[1.65] max-w-md mx-auto mb-8">
                Join the iQnomics waitlist and be the first to experience personalised genomic intelligence —
                for your medication, your nutrition, your life.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
                <input
                  type="email"
                  placeholder="your@email.com"
                  aria-label="Email for early access waitlist"
                  className="w-64 px-5 py-2.5 rounded-full bg-white/10 border border-brand-300 text-brand-100 placeholder-brand-300 text-[14px] outline-none focus:border-brand-200 focus:bg-white/15 transition"
                />
                <Link to="/signup"
                  className="px-6 py-2.5 rounded-full bg-brand-400 hover:bg-brand-300 text-white text-[14px] font-medium transition-colors"
                >
                  Join waitlist
                </Link>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link to="/signin"
                  className="px-6 py-2.5 rounded-full border border-brand-300 text-brand-200 hover:bg-brand-300/10 text-[14px] font-medium transition-colors"
                >
                  Sign in ↗
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  )
}

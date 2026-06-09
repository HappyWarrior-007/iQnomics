"""
LLM Service — OpenAI GPT-4o
Generates two reports, each explicitly containing all four required sections:
  1. Drug Response Summary
  2. Metabolizer Status Explanation
  3. Adverse Reaction / Dosage Caution Summary
  4. Diet / Nutrition Recommendation Summary

Falls back to a fully structured template when no API key is set.
"""
import logging
from typing import List, Dict
from app.config import settings

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# LLM prompt builders
# ─────────────────────────────────────────────────────────────────────────────

def _build_clinical_prompt(
    patient_name: str,
    patient_age: int,
    patient_sex: str,
    gene_summaries: List[Dict],
    drug_recs: List[Dict],
    nutrition_recs: List[Dict],
) -> str:
    genes_text = "\n".join([
        f"- {g['gene']}: {g['phenotype']} | Metabolizer: {g.get('metabolizer_status','N/A')}\n"
        f"  Implications: {'; '.join(g.get('implications', []))}"
        for g in gene_summaries
    ]) or "No gene variants provided."

    drugs_text = "\n".join([
        f"- {d['drug']} | Classification: {d['classification'].upper().replace('_',' ')}\n"
        f"  Gene: {d['gene']} | Metabolizer: {d.get('metabolizer_status','N/A')} | CPIC: {d.get('cpic_level','N/A')}\n"
        f"  Recommendation: {d['recommendation']}\n"
        f"  Adverse Risk: {d.get('adverse_risk','None identified')}\n"
        f"  Dosage Guidance: {d.get('dosage_guidance','See CPIC guidelines')}"
        for d in drug_recs
    ]) or "No medications assessed."

    nutrition_text = "\n".join([
        f"- {n['trait']} ({n['gene']}{', ' + n['rsid'] if n.get('rsid') else ''}): {n['classification'].upper()}\n"
        f"  Finding: {n['recommendation']}\n"
        f"  Dietary Guidance: {n['dietary_implication']}"
        for n in nutrition_recs
    ]) or "No dietary focus areas assessed."

    return f"""You are a clinical pharmacogenomics specialist. Write a formal clinical pharmacogenomics and nutrigenomics report.

PATIENT: {patient_name} | Age: {patient_age} | Sex: {patient_sex}

GENE DATA:
{genes_text}

DRUG INTERACTIONS:
{drugs_text}

NUTRITION DATA:
{nutrition_text}

You MUST produce ALL SEVEN sections below in this exact order. Do not skip any section even if data is limited.

SECTION 1 — PATIENT SUMMARY
Brief one-paragraph overview of the patient and what was analysed.

SECTION 2 — METABOLIZER STATUS EXPLANATION
For each gene analysed, explain the metabolizer status or function classification in clinical terms.
State: gene name, phenotype, what it means enzymatically, and which drug classes are affected.

SECTION 3 — DRUG RESPONSE SUMMARY
For each medication assessed, state whether it is expected to work normally, with reduced efficacy,
with altered kinetics, or should be avoided — based on the patient's genotype.
Include: drug name, relevant gene, expected response, and a clear clinical recommendation.

SECTION 4 — ADVERSE REACTION / DOSAGE CAUTION SUMMARY
List every drug that carries an adverse reaction risk or requires dosage adjustment.
For each: state the drug, the specific risk, whether the risk is high/moderate/low,
and the recommended dosage action (reduce dose / avoid / monitor / standard dose).
If no drugs carry elevated risk, state that explicitly.

SECTION 5 — NUTRIGENOMICS FINDINGS
For each dietary area assessed, state the gene, variant, classification (Adjust/Monitor/Optimal),
the clinical finding, and the specific dietary recommendation.

SECTION 6 — DIET / NUTRITION RECOMMENDATION SUMMARY
A consolidated action list of all dietary changes recommended based on the genetic profile.
Format as clear, numbered action items the clinician can share with a dietitian.

SECTION 7 — CLINICAL ACTIONS AND DISCLAIMER
Summarise the key actions for the treating physician. End with the standard disclaimer.

Rules:
- Use formal clinical language throughout
- Plain text only, no markdown, suitable for PDF
- Be specific — state gene names, rsIDs, alleles where known
- Every section must be present and clearly headed"""


def _build_patient_prompt(
    patient_name: str,
    patient_age: int,
    patient_sex: str,
    gene_summaries: List[Dict],
    drug_recs: List[Dict],
    nutrition_recs: List[Dict],
) -> str:
    drugs_text = "\n".join([
        f"- {d['drug']}: {d['classification'].replace('_',' ')} | Gene: {d['gene']}\n"
        f"  Info: {d['recommendation']}\n"
        f"  Risk: {d.get('adverse_risk','None')}\n"
        f"  Dose note: {d.get('dosage_guidance','Standard dose')}"
        for d in drug_recs
    ]) or "No medications assessed."

    metabolizer_text = "\n".join([
        f"- {g['gene']}: {g.get('metabolizer_status', g['phenotype'])}"
        for g in gene_summaries
    ]) or "No gene summaries."

    nutrition_text = "\n".join([
        f"- {n['trait']} ({n['gene']}): {n['classification']}\n"
        f"  {n['recommendation']}\n"
        f"  Food advice: {n['dietary_implication']}"
        for n in nutrition_recs
    ]) or "No dietary areas assessed."

    first_name = patient_name.split()[0] if patient_name else "there"

    return f"""You are a compassionate health communicator. Write a warm, plain-English personal genetic health report.

PATIENT: {patient_name} | Age: {patient_age} | Sex: {patient_sex}

GENE METABOLIZER DATA:
{metabolizer_text}

MEDICATION DATA:
{drugs_text}

NUTRITION DATA:
{nutrition_text}

You MUST produce ALL FIVE sections below. Do not skip any section.

SECTION 1 — GREETING AND OVERVIEW
Address {first_name} warmly. Explain what this report covers in 2–3 plain sentences.
Reassure them that genetics is information, not destiny.

SECTION 2 — YOUR METABOLIZER PROFILE
For each gene, explain in plain English what their metabolizer status means.
Use an analogy if helpful (e.g. "think of this enzyme as a machine that processes medicines").
Do NOT use medical jargon without immediately explaining it.

SECTION 3 — YOUR MEDICINES AND YOUR GENES
For each drug: explain in simple terms what the genetic finding means for that medicine.
Structure as: drug name, a plain-English explanation, and always end with "Please discuss this with your doctor before making any changes."
Group into: medicines that look fine, medicines that need discussion, medicines to ask about urgently.

SECTION 4 — ADVERSE REACTIONS AND DOSE NOTES
Explain in plain English any medicines that carry a higher risk for this patient.
Use reassuring language — "your genes suggest your body may process this differently" rather than alarming phrasing.
Always direct to the doctor for any action.

SECTION 5 — YOUR DIET AND NUTRITION
For each nutrition area: explain the genetic finding simply and give 2–3 practical food suggestions.
Focus on what to EAT MORE OF, not just restrictions.
End with a brief encouraging paragraph about how small dietary changes can have meaningful impact.

SECTION 6 — WHAT TO DO NEXT
Numbered list of 3–5 specific actions the patient should take (e.g. "bring this report to your next appointment").
Close with a warm, encouraging sign-off from the iQnomics team.

Rules:
- Plain English throughout — no abbreviations without explanation
- Warm, supportive, never alarming
- Never instruct the patient to stop, start, or change a medicine themselves
- Plain text, no markdown, suitable for PDF rendering"""


# ─────────────────────────────────────────────────────────────────────────────
# Main entry point
# ─────────────────────────────────────────────────────────────────────────────

async def generate_reports(
    patient_name: str,
    patient_age: int,
    patient_sex: str,
    gene_summaries: List[Dict],
    drug_recs: List[Dict],
    nutrition_recs: List[Dict],
) -> tuple[str, str]:
    if settings.OPENAI_API_KEY:
        return await _generate_with_openai(
            patient_name, patient_age, patient_sex,
            gene_summaries, drug_recs, nutrition_recs
        )
    logger.info("No OpenAI API key — using structured template report generation")
    return _generate_template_reports(
        patient_name, patient_age, patient_sex,
        gene_summaries, drug_recs, nutrition_recs
    )


async def _generate_with_openai(
    patient_name: str, patient_age: int, patient_sex: str,
    gene_summaries: List[Dict], drug_recs: List[Dict], nutrition_recs: List[Dict],
) -> tuple[str, str]:
    try:
        from openai import AsyncOpenAI
        import asyncio
        client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

        async def _call(prompt: str, temp: float, tokens: int) -> str:
            resp = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[{"role": "user", "content": prompt}],
                temperature=temp,
                max_tokens=tokens,
            )
            return resp.choices[0].message.content or ""

        clinical_report, patient_report = await asyncio.gather(
            _call(_build_clinical_prompt(patient_name, patient_age, patient_sex, gene_summaries, drug_recs, nutrition_recs), 0.2, 3000),
            _call(_build_patient_prompt(patient_name, patient_age, patient_sex, gene_summaries, drug_recs, nutrition_recs), 0.4, 2500),
        )
        return clinical_report, patient_report
    except Exception as e:
        logger.error(f"OpenAI generation failed: {e}")
        return _generate_template_reports(
            patient_name, patient_age, patient_sex,
            gene_summaries, drug_recs, nutrition_recs
        )


# ─────────────────────────────────────────────────────────────────────────────
# Structured template reports — guaranteed four sections + full detail
# ─────────────────────────────────────────────────────────────────────────────

def _generate_template_reports(
    patient_name: str, patient_age: int, patient_sex: str,
    gene_summaries: List[Dict], drug_recs: List[Dict], nutrition_recs: List[Dict],
) -> tuple[str, str]:
    from datetime import date
    today = date.today().strftime("%d %B %Y")
    first_name = patient_name.split()[0] if patient_name else "Patient"

    SEP   = "=" * 62
    DASH  = "─" * 62
    THIN  = "·" * 62

    classification_labels = {
        "avoid":               "AVOID — HIGH RISK",
        "consider_alternative":"CONSIDER ALTERNATIVE",
        "use_with_caution":    "USE WITH CAUTION",
        "use_as_directed":     "USE AS DIRECTED",
    }

    # ── helpers ──────────────────────────────────────────────────────────
    def _drug_status_phrase(cls: str) -> str:
        return {
            "avoid":               "This drug should be AVOIDED for this patient",
            "consider_alternative":"Consider an alternative drug for this patient",
            "use_with_caution":    "Use with caution — dose or monitoring may be needed",
            "use_as_directed":     "Expected to work normally — use as directed",
        }.get(cls, cls)

    def _risk_level(cls: str) -> str:
        return {
            "avoid":               "HIGH",
            "consider_alternative":"MODERATE",
            "use_with_caution":    "MODERATE",
            "use_as_directed":     "LOW / NONE",
        }.get(cls, "UNKNOWN")

    def _patient_status(cls: str) -> str:
        return {
            "avoid":               "Important — please discuss this urgently with your doctor",
            "consider_alternative":"Worth asking your doctor whether a different option might suit you better",
            "use_with_caution":    "Generally usable, but your doctor may want to check your dose",
            "use_as_directed":     "Good news — this medicine looks genetically suitable for you",
        }.get(cls, "")

    def _patient_metabolizer(gene: str, status: str) -> str:
        explanations = {
            "Poor Metabolizer":       f"Your body processes {gene}-related medicines much more slowly than average. This means some medicines may build up in your system.",
            "Intermediate Metabolizer": f"Your body processes {gene}-related medicines slightly more slowly than average.",
            "Normal Metabolizer":     f"Your body processes {gene}-related medicines at a normal rate. No changes are expected.",
            "Rapid Metabolizer":      f"Your body breaks down {gene}-related medicines faster than average, which may mean some medicines work for a shorter time.",
            "Ultra-Rapid Metabolizer":f"Your body breaks down {gene}-related medicines very quickly. Some medicines may not work long enough, or may produce effects too rapidly.",
            "Decreased Function":     f"Your {gene} gene is working at a reduced level, which can affect how certain medicines are absorbed.",
            "Normal Function":        f"Your {gene} gene is working normally.",
            "Deficient":              f"Your {gene} gene is not working, which means certain medicines are not safe for you.",
            "Low Expression":         f"Your {gene} gene produces lower than normal activity, making you more sensitive to certain medicines.",
            "High Expression":        f"Your {gene} gene produces higher than normal activity, meaning you may need higher doses of certain medicines.",
        }
        for key, text in explanations.items():
            if key.lower() in status.lower():
                return text
        return f"Your {gene} gene shows a variant that may affect how your body processes certain medicines."

    # ════════════════════════════════════════════════════════════════════
    # CLINICAL REPORT
    # ════════════════════════════════════════════════════════════════════
    c = []

    c += [
        "IQNOMICS — PHARMACOGENOMICS & NUTRIGENOMICS CLINICAL REPORT",
        SEP,
        f"Patient Name:  {patient_name}",
        f"Age / Sex:     {patient_age or '—'} / {patient_sex.capitalize()}",
        f"Report Date:   {today}",
        f"Generated by:  iQnomics | Data: CPIC · PharmGKB · GWAS Catalog · ClinVar",
        "",
        "IMPORTANT: This report is a decision-support tool only. All findings must",
        "be reviewed by a qualified physician before any clinical action is taken.",
        SEP,
        "",
    ]

    # ── SECTION 1: Patient Summary ───────────────────────────────────────
    c += [
        "SECTION 1 — PATIENT SUMMARY",
        DASH,
    ]
    n_genes = len(gene_summaries)
    n_drugs = len(drug_recs)
    n_nutri = len(nutrition_recs)
    flags   = [d for d in drug_recs if d["classification"] in ("avoid", "consider_alternative", "use_with_caution")]
    c.append(
        f"This report presents pharmacogenomics and nutrigenomics findings for {patient_name} "
        f"({patient_age or 'age unknown'}, {patient_sex}). Analysis covered {n_genes} pharmacogene(s), "
        f"{n_drugs} medication(s), and {n_nutri} nutrition area(s). "
        + (f"{len(flags)} drug(s) require clinical attention." if flags else "No high-risk drug interactions were identified.")
    )
    c.append("")

    # ── SECTION 2: Metabolizer Status ────────────────────────────────────
    c += [
        "SECTION 2 — METABOLIZER STATUS EXPLANATION",
        DASH,
    ]
    if gene_summaries:
        for g in gene_summaries:
            status = g.get("metabolizer_status") or "Unknown"
            c += [
                f"  Gene:              {g['gene']}",
                f"  Phenotype:         {g['phenotype']}",
                f"  Metabolizer Class: {status}",
            ]
            # What this means clinically
            metabolizer_explanations = {
                "Poor Metabolizer":       "Absent or markedly reduced enzyme activity. Drug substrate accumulation risk. Expect higher plasma levels and prolonged drug effect.",
                "Intermediate Metabolizer":"Reduced enzyme activity (~30–70% of normal). Moderate drug accumulation possible. Consider dose adjustment.",
                "Normal Metabolizer":     "Standard enzyme activity. No pharmacogenomic dose adjustment required.",
                "Rapid Metabolizer":      "Increased enzyme activity. Drug cleared faster than normal. Subtherapeutic levels possible at standard doses.",
                "Ultra-Rapid Metabolizer":"Markedly increased enzyme activity. Rapid drug clearance. Risk of treatment failure or toxicity via rapid prodrug activation.",
                "Decreased Function":     "Reduced transporter or enzyme function. Affects drug bioavailability and clearance.",
                "Deficient":              "Absent enzyme activity. Specific drugs contraindicated — see drug recommendations below.",
                "Low Expression":         "Below-normal gene expression. Increased drug sensitivity expected.",
                "High Expression":        "Above-normal gene expression. Reduced drug effect expected at standard doses.",
            }
            clinical_meaning = next(
                (v for k, v in metabolizer_explanations.items() if k.lower() in status.lower()),
                "Variant of uncertain or known clinical significance — see drug interactions below."
            )
            c.append(f"  Clinical Meaning:  {clinical_meaning}")
            if g.get("implications"):
                c.append(f"  Drug Implications: {'; '.join(g['implications'])}")
            c.append("")
    else:
        c.append("  No pharmacogene variants were provided for metabolizer classification.")
        c.append("")

    # ── SECTION 3: Drug Response Summary ─────────────────────────────────
    c += [
        "SECTION 3 — DRUG RESPONSE SUMMARY",
        DASH,
    ]
    if drug_recs:
        sorted_drugs = sorted(drug_recs, key=lambda d: {"avoid": 0, "consider_alternative": 1, "use_with_caution": 2, "use_as_directed": 3}[d["classification"]])
        for i, d in enumerate(sorted_drugs, 1):
            c += [
                f"  {i}. {d['drug'].upper()}",
                f"     Status:        {classification_labels.get(d['classification'], d['classification'])}",
                f"     Gene / Basis:  {d['gene']} — {d.get('metabolizer_status', 'see phenotype')}",
                f"     CPIC Level:    {d.get('cpic_level', 'N/A')}",
                f"     Expected Response: {_drug_status_phrase(d['classification'])}",
                f"     Detail:        {d['recommendation']}",
                "",
            ]
    else:
        c.append("  No pharmacogenomic drug interactions were identified for the medications provided.")
        c.append("  This may indicate the medications are not in the CPIC knowledge base, or no relevant gene")
        c.append("  variants were provided. Standard dosing applies unless contraindicated clinically.")
        c.append("")

    # ── SECTION 4: Adverse Reaction / Dosage Caution ─────────────────────
    c += [
        "SECTION 4 — ADVERSE REACTION / DOSAGE CAUTION SUMMARY",
        DASH,
    ]
    risk_drugs = [d for d in drug_recs if d["classification"] != "use_as_directed"]
    if risk_drugs:
        for d in risk_drugs:
            c += [
                f"  Drug:           {d['drug']}",
                f"  Risk Level:     {_risk_level(d['classification'])}",
                f"  Adverse Risk:   {d.get('adverse_risk') or 'Altered drug response expected — see dosage guidance'}",
                f"  Dosage Action:  {d.get('dosage_guidance') or 'Review dosing with CPIC guidelines'}",
                "",
            ]
    else:
        if drug_recs:
            c.append("  No elevated adverse reaction risks identified. All assessed drugs are categorised")
            c.append("  as 'Use as Directed' for this patient's genotype. Standard dosing applies.")
        else:
            c.append("  No medications were assessed. Add medications to the analysis to generate")
            c.append("  adverse reaction and dosage caution information.")
        c.append("")

    # ── SECTION 5: Nutrigenomics Findings ────────────────────────────────
    c += [
        "SECTION 5 — NUTRIGENOMICS FINDINGS",
        DASH,
    ]
    if nutrition_recs:
        for n in nutrition_recs:
            c += [
                f"  Trait:          {n['trait']}",
                f"  Gene (rsID):    {n['gene']}{' (' + n['rsid'] + ')' if n.get('rsid') else ''}",
                f"  Classification: {n['classification'].upper()}",
                f"  Finding:        {n['recommendation']}",
                "",
            ]
    else:
        c.append("  No nutrigenomic variants were identified for the selected focus areas.")
        c.append("  Select dietary focus areas in the analysis form to generate nutrition findings.")
        c.append("")

    # ── SECTION 6: Diet / Nutrition Recommendation Summary ───────────────
    c += [
        "SECTION 6 — DIET / NUTRITION RECOMMENDATION SUMMARY",
        DASH,
    ]
    adjust_recs = [n for n in nutrition_recs if n["classification"] == "adjust"]
    monitor_recs = [n for n in nutrition_recs if n["classification"] == "monitor"]
    optimal_recs = [n for n in nutrition_recs if n["classification"] == "optimal"]

    if nutrition_recs:
        action_num = 1
        if adjust_recs:
            c.append("  PRIORITY DIETARY ACTIONS (Genetic Adjustment Recommended):")
            for n in adjust_recs:
                c.append(f"  {action_num}. [{n['gene']}] {n['dietary_implication']}")
                action_num += 1
            c.append("")
        if monitor_recs:
            c.append("  MONITORING RECOMMENDATIONS (Worth Watching):")
            for n in monitor_recs:
                c.append(f"  {action_num}. [{n['gene']}] {n['dietary_implication']}")
                action_num += 1
            c.append("")
        if optimal_recs:
            c.append("  BASELINE AREAS (No Genetic Adjustment Required):")
            for n in optimal_recs:
                c.append(f"  {action_num}. [{n['gene']}] {n['trait']} — Standard dietary guidance applies.")
                action_num += 1
            c.append("")
    else:
        c.append("  No dietary recommendations available. Add gene variants and select diet focus")
        c.append("  areas in the analysis form to generate nutrition recommendations.")
        c.append("")

    # ── SECTION 7: Clinical Actions + Disclaimer ─────────────────────────
    c += [
        "SECTION 7 — CLINICAL ACTIONS AND DISCLAIMER",
        DASH,
    ]
    c.append("  Recommended Actions for the Treating Physician:")
    c.append("")
    if flags:
        for i, d in enumerate(flags, 1):
            action = d.get("dosage_guidance") or f"Review {d['drug']} in light of {d['gene']} genotype"
            c.append(f"  {i}. {d['drug']}: {action}")
        c.append("")
    if adjust_recs:
        c.append(f"  {len(flags) + 1}. Refer to dietitian with the nutrition summary above.")
        c.append("")
    c.append("  DISCLAIMER")
    c.append("  This report is generated by iQnomics as a decision-support tool only.")
    c.append("  It does not constitute a prescription, clinical diagnosis, or medical advice.")
    c.append("  All findings must be reviewed in the context of the patient's complete clinical")
    c.append("  picture, comorbidities, and current medications by a qualified clinician.")
    c.append("  Data: CPIC (cpicpgx.org) · PharmGKB (pharmgkb.org) · GWAS Catalog · ClinVar.")

    clinical_report = "\n".join(c)

    # ════════════════════════════════════════════════════════════════════
    # PATIENT REPORT
    # ════════════════════════════════════════════════════════════════════
    p = []

    p += [
        "YOUR PERSONAL GENETIC HEALTH REPORT",
        SEP,
        f"Prepared for: {patient_name}",
        f"Date:         {today}",
        SEP,
        "",
    ]

    # ── SECTION 1: Greeting ──────────────────────────────────────────────
    p += [
        "HELLO, " + first_name.upper(),
        DASH,
        "",
        "Your genetic analysis is complete. This report explains, in plain language,",
        "what your genes tell us about how your body handles certain medicines and foods.",
        "",
        "Remember: your genes are a guide — not a fixed outcome. Lifestyle, diet, and the",
        "right medical care can make a meaningful difference. Please share this report with",
        "your doctor before making any changes to your medicines or diet.",
        "",
    ]

    # ── SECTION 2: Metabolizer Profile ──────────────────────────────────
    p += [
        "YOUR METABOLIZER PROFILE",
        DASH,
        "",
        "Your genes contain instructions for enzymes — biological machines that process",
        "medicines in your body. Here is what your genetic profile tells us:",
        "",
    ]
    if gene_summaries:
        for g in gene_summaries:
            status = g.get("metabolizer_status") or g["phenotype"]
            p.append(f"  {g['gene']}  —  {status}")
            p.append(f"  {_patient_metabolizer(g['gene'], status)}")
            p.append("")
    else:
        p.append("  No gene variants were provided, so a metabolizer profile could not be generated.")
        p.append("  Add your gene data to get a personalised metabolizer summary.")
        p.append("")

    # ── SECTION 3: Your Medicines ────────────────────────────────────────
    p += [
        "YOUR MEDICINES AND YOUR GENES",
        DASH,
        "",
    ]
    if drug_recs:
        ok_drugs      = [d for d in drug_recs if d["classification"] == "use_as_directed"]
        caution_drugs = [d for d in drug_recs if d["classification"] == "use_with_caution"]
        alt_drugs     = [d for d in drug_recs if d["classification"] == "consider_alternative"]
        avoid_drugs   = [d for d in drug_recs if d["classification"] == "avoid"]

        if ok_drugs:
            p.append("  MEDICINES THAT LOOK GENETICALLY SUITABLE:")
            for d in ok_drugs:
                p.append(f"  ✓ {d['drug']}")
                p.append(f"    {d['recommendation'].split('.')[0]}.")
                p.append(f"    Please discuss with your doctor before making any changes.")
                p.append("")

        if caution_drugs:
            p.append("  MEDICINES YOUR DOCTOR MAY WANT TO REVIEW:")
            for d in caution_drugs:
                p.append(f"  ⚠ {d['drug']}")
                p.append(f"    {d['recommendation'].split('.')[0]}.")
                p.append(f"    Please discuss with your doctor before making any changes.")
                p.append("")

        if alt_drugs:
            p.append("  MEDICINES WHERE AN ALTERNATIVE MAY BE WORTH DISCUSSING:")
            for d in alt_drugs:
                p.append(f"  ⚠ {d['drug']}")
                p.append(f"    {d['recommendation'].split('.')[0]}.")
                p.append(f"    Please discuss a possible alternative with your doctor.")
                p.append("")

        if avoid_drugs:
            p.append("  MEDICINES TO DISCUSS URGENTLY WITH YOUR DOCTOR:")
            for d in avoid_drugs:
                p.append(f"  ✕ {d['drug']}")
                p.append(f"    {d['recommendation'].split('.')[0]}.")
                p.append(f"    Please discuss this urgently with your doctor before taking this medicine.")
                p.append("")
    else:
        p.append("  No medications were assessed. Add your medications to get gene-drug insights.")
        p.append("")

    # ── SECTION 4: Adverse Reactions ────────────────────────────────────
    p += [
        "ADVERSE REACTIONS AND DOSE NOTES",
        DASH,
        "",
    ]
    risk_drugs_p = [d for d in drug_recs if d["classification"] != "use_as_directed"]
    if risk_drugs_p:
        p.append("  Your genetic profile suggests the following medicines may behave differently")
        p.append("  in your body compared to the average person. This is not an emergency —")
        p.append("  it is information to share with your doctor:")
        p.append("")
        for d in risk_drugs_p:
            adverse = d.get("adverse_risk") or "Altered drug response is possible based on your genotype."
            dosage  = d.get("dosage_guidance") or "Your doctor may wish to review the dose."
            # Soften clinical language for patients
            adverse_simple = adverse.replace("myelosuppression", "bone marrow suppression (a blood condition)") \
                                    .replace("rhabdomyolysis", "a rare muscle condition") \
                                    .replace("QTc prolongation", "a heart rhythm effect")
            p += [
                f"  {d['drug']}:",
                f"    What your genes suggest: {adverse_simple}",
                f"    What this means for you:  {dosage}",
                f"    Action: Discuss with your doctor before taking or continuing this medicine.",
                "",
            ]
    else:
        if drug_recs:
            p.append("  Good news — none of your assessed medicines carry elevated adverse reaction")
            p.append("  risk based on your genetic profile. Standard dosing is expected to be appropriate.")
        else:
            p.append("  No medications were assessed. Add your medications to receive adverse reaction")
            p.append("  and dose notes tailored to your genetic profile.")
        p.append("")

    # ── SECTION 5: Diet and Nutrition ────────────────────────────────────
    p += [
        "YOUR DIET AND NUTRITION",
        DASH,
        "",
        "Your genes also influence how your body processes certain foods and nutrients.",
        "Here is what your genetic profile tells us about your nutrition:",
        "",
    ]
    if nutrition_recs:
        non_optimal = [n for n in nutrition_recs if n["classification"] != "optimal"]
        if non_optimal:
            for n in non_optimal:
                label = {"adjust": "Dietary adjustment recommended", "monitor": "Worth being aware of"}.get(n["classification"], "")
                p += [
                    f"  {n['trait']}  ({n['gene']})  —  {label}",
                    f"  {n['recommendation'].split('.')[0]}.",
                    f"  Food suggestions: {n['dietary_implication']}",
                    "",
                ]
        optimal = [n for n in nutrition_recs if n["classification"] == "optimal"]
        if optimal:
            p.append("  AREAS WHERE YOUR GENETICS LOOK FINE:")
            for n in optimal:
                p.append(f"  ✓ {n['trait']} ({n['gene']}) — No specific changes needed based on your genes.")
            p.append("")
        p.append("  Small, consistent dietary changes based on your genetic profile can have a")
        p.append("  meaningful effect over time. A registered dietitian can help you put these")
        p.append("  recommendations into a practical eating plan.")
        p.append("")
    else:
        p.append("  No dietary areas were assessed. Select nutrition focus areas in the analysis")
        p.append("  form to get personalised dietary recommendations.")
        p.append("")

    # ── SECTION 6: What To Do Next ───────────────────────────────────────
    p += [
        "WHAT TO DO NEXT",
        DASH,
        "",
        "Here are the most important steps to take after reading this report:",
        "",
    ]
    steps = []
    if avoid_drugs:
        steps.append(f"1. Contact your doctor urgently to discuss: {', '.join(d['drug'] for d in avoid_drugs)}.")
    elif caution_drugs or alt_drugs:
        steps.append(f"1. At your next appointment, show your doctor this report and discuss: {', '.join(d['drug'] for d in (caution_drugs + alt_drugs))}.")
    else:
        steps.append("1. Share this report with your doctor at your next appointment.")

    step_n = 2
    if adjust_recs:
        steps.append(f"{step_n}. Ask your doctor for a referral to a dietitian to discuss your nutrition recommendations.")
        step_n += 1
    steps.append(f"{step_n}. Do not stop or change any medicines on your own — always speak to your doctor first.")
    step_n += 1
    steps.append(f"{step_n}. Keep this report with your medical records — it may be useful at future appointments.")
    step_n += 1
    steps.append(f"{step_n}. If you have questions about this report, share it with your pharmacist or GP.")

    for s in steps:
        p.append(f"  {s}")
    p.append("")
    p += [
        "  With care and best wishes,",
        "  The iQnomics Team",
        "",
        THIN,
        "This report is for informational and decision-support purposes only.",
        "It is not a substitute for professional medical advice, diagnosis, or treatment.",
        "Always seek the guidance of a qualified healthcare professional.",
    ]

    patient_report = "\n".join(p)
    return clinical_report, patient_report


# ─────────────────────────────────────────────────────────────────────────────
# Genetic text parser
# ─────────────────────────────────────────────────────────────────────────────

async def parse_genetic_text(raw_text: str) -> List[Dict]:
    if not settings.OPENAI_API_KEY:
        return _parse_genetic_text_regex(raw_text)
    try:
        from openai import AsyncOpenAI
        import json
        client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        prompt = f"""Extract gene variant information from this genetic report text.
Return a JSON array of objects with: gene, rsid, diplotype, phenotype (all strings or null).
Only include confident extractions. Return ONLY the JSON array.

Text:
{raw_text[:3000]}"""
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
            max_tokens=800,
        )
        content = response.choices[0].message.content or "[]"
        # strip any markdown fences if present
        content = content.strip()
        if content.startswith("```"):
            content = "\n".join(content.split("\n")[1:-1])
        parsed = json.loads(content)
        if isinstance(parsed, list):
            return parsed
        for val in parsed.values():
            if isinstance(val, list):
                return val
        return []
    except Exception as e:
        logger.warning(f"LLM text parsing failed: {e}")
        return _parse_genetic_text_regex(raw_text)


def _parse_genetic_text_regex(text: str) -> List[Dict]:
    import re
    variants, seen_genes = [], set()
    known_genes = [
        "CYP2D6","CYP2C19","CYP2C9","CYP3A4","CYP3A5","CYP1A2",
        "SLCO1B1","TPMT","NUDT15","DPYD","UGT1A1","MTHFR","VKORC1",
        "G6PD","HLA-B","APOE","FTO","LCT","VDR","FADS1","TCF7L2",
        "ALDH2","HFE","SLC23A1","MTRR","BRCA1","BRCA2",
    ]
    phenotype_map = {
        r"poor\s+metaboli[sz]er":          "Poor Metabolizer",
        r"intermediate\s+metaboli[sz]er":  "Intermediate Metabolizer",
        r"normal\s+metaboli[sz]er":        "Normal Metabolizer",
        r"rapid\s+metaboli[sz]er":         "Rapid Metabolizer",
        r"ultra.?rapid\s+metaboli[sz]er":  "Ultra-Rapid Metabolizer",
        r"decreased\s+function":           "Decreased Function",
        r"normal\s+function":              "Normal Function",
    }
    for gene in known_genes:
        match = re.search(rf'\b{re.escape(gene)}\b', text, re.IGNORECASE)
        if match and gene not in seen_genes:
            seen_genes.add(gene)
            ctx = text[max(0, match.start()-20):match.start()+200]
            rsid_m = re.search(r'\brs\d+\b', ctx)
            dipl_m = re.search(r'\*\d+[A-Z]?/\*\d+[A-Z]?', ctx)
            phenotype = None
            for pat, label in phenotype_map.items():
                if re.search(pat, ctx, re.IGNORECASE):
                    phenotype = label
                    break
            variants.append({
                "gene": gene,
                "rsid": rsid_m.group(0) if rsid_m else None,
                "diplotype": dipl_m.group(0) if dipl_m else None,
                "phenotype": phenotype,
            })
    return variants

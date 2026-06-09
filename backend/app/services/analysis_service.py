"""
Core Analysis Orchestrator
Ties together CPIC, Nutrigenomics, ClinVar lookups and LLM report generation.
"""
import logging
from typing import List, Dict
from app.models import (
    AnalysisRequest, AnalysisResult,
    DrugRecommendation, NutritionRecommendation, GeneSummary
)
from app.services.cpic_service import CPIC_KNOWLEDGE_BASE, infer_phenotype_key
from app.services.nutrigenomics_service import get_nutrition_recommendations
from app.services.llm_service import generate_reports
from app.services.clinvar_service import get_variant_significance

logger = logging.getLogger(__name__)


async def run_analysis(request: AnalysisRequest) -> AnalysisResult:
    """
    Full analysis pipeline:
    1. Parse/extract gene variants
    2. PGx lookup (CPIC knowledge base + live API enrichment)
    3. Nutrigenomics mapping
    4. ClinVar enrichment for rsIDs
    5. LLM report generation
    """
    variants = [v.model_dump() for v in request.gene_variants]

    # ── Step 1: Extract variants from raw text if provided ───────────────
    if request.raw_genetic_text and not variants:
        from app.services.llm_service import parse_genetic_text
        variants = await parse_genetic_text(request.raw_genetic_text)
        logger.info(f"Extracted {len(variants)} variants from raw text")
    elif request.raw_genetic_text and variants:
        # Merge: add text-extracted ones not already in manual list
        from app.services.llm_service import parse_genetic_text
        extracted = await parse_genetic_text(request.raw_genetic_text)
        existing_genes = {v["gene"].upper() for v in variants if v.get("gene")}
        for ev in extracted:
            if ev.get("gene") and ev["gene"].upper() not in existing_genes:
                variants.append(ev)
                existing_genes.add(ev["gene"].upper())

    # ── Step 2: PGx analysis ─────────────────────────────────────────────
    drug_recommendations = []
    gene_summaries_dict: Dict[str, Dict] = {}

    for variant in variants:
        gene = (variant.get("gene") or "").upper().strip()
        if not gene:
            continue

        gene_kb = CPIC_KNOWLEDGE_BASE.get(gene)
        if not gene_kb:
            continue

        # Determine phenotype key
        phenotype_input = (variant.get("phenotype") or "").strip()
        diplotype = (variant.get("diplotype") or "").strip()

        phenotype_key = None

        # Try from explicit phenotype field
        if phenotype_input:
            phenotype_key = infer_phenotype_key(phenotype_input)

        # Try to infer from diplotype for key genes
        if not phenotype_key and diplotype:
            phenotype_key = _infer_phenotype_from_diplotype(gene, diplotype)

        # Default to first available phenotype in KB (excluding normal, for report interest)
        if not phenotype_key:
            non_normal = [k for k in gene_kb.keys() if "normal" not in k]
            phenotype_key = non_normal[0] if non_normal else list(gene_kb.keys())[0]

        phenotype_data = gene_kb.get(phenotype_key)
        if not phenotype_data:
            # Try partial match
            for k in gene_kb.keys():
                if phenotype_key and any(part in k for part in phenotype_key.split("_")):
                    phenotype_data = gene_kb[k]
                    phenotype_key = k
                    break

        if not phenotype_data:
            continue

        # Add gene summary
        if gene not in gene_summaries_dict:
            gene_summaries_dict[gene] = {
                "gene": gene,
                "phenotype": phenotype_data.get("phenotype_summary", f"{gene} — {phenotype_key}"),
                "metabolizer_status": phenotype_data.get("metabolizer_status"),
                "implications": [],
            }

        # Check patient's medications against this gene's affected drugs
        medications = [m.model_dump() for m in request.medications]
        for med in medications:
            drug_name = (med.get("name") or "").strip().lower()
            if not drug_name:
                continue

            # Look up in affected drugs (fuzzy match)
            affected = phenotype_data.get("affected_drugs", {})
            drug_match = None
            for known_drug, drug_data in affected.items():
                if known_drug.lower() in drug_name or drug_name in known_drug.lower():
                    drug_match = (known_drug, drug_data)
                    break

            if drug_match:
                known_drug, drug_data = drug_match
                rec = DrugRecommendation(
                    drug=med["name"],
                    gene=gene,
                    phenotype=phenotype_data.get("phenotype_summary", phenotype_key),
                    recommendation=drug_data["recommendation"],
                    classification=drug_data["classification"],
                    metabolizer_status=phenotype_data.get("metabolizer_status"),
                    cpic_level=drug_data.get("cpic_level"),
                    adverse_risk=drug_data.get("adverse_risk"),
                    dosage_guidance=drug_data.get("dosage_guidance"),
                )
                drug_recommendations.append(rec)

                # Add implication to gene summary
                gene_summaries_dict[gene]["implications"].append(
                    f"{med['name']}: {drug_data['classification'].replace('_', ' ').title()}"
                )
            else:
                # Drug not in affected list for this phenotype — add a positive note
                if len(gene_summaries_dict[gene]["implications"]) < 3:
                    gene_summaries_dict[gene]["implications"].append(
                        f"{med['name']}: No specific CPIC interaction identified for this phenotype"
                    )

        # Add general phenotype implication if no medications matched
        if not gene_summaries_dict[gene]["implications"]:
            summary_text = phenotype_data.get("phenotype_summary", "")
            gene_summaries_dict[gene]["implications"].append(summary_text)

    # ── Step 3: ClinVar enrichment ────────────────────────────────────────
    for variant in variants:
        rsid = (variant.get("rsid") or "").strip()
        if rsid and rsid.startswith("rs"):
            try:
                clinvar_data = await get_variant_significance(rsid)
                if clinvar_data and clinvar_data.get("clinical_significance") not in ("Unknown", None):
                    gene = variant.get("gene", "").upper()
                    if gene in gene_summaries_dict:
                        sig = clinvar_data.get("clinical_significance", "")
                        condition = clinvar_data.get("condition", "")
                        if sig and "benign" not in sig.lower():
                            gene_summaries_dict[gene]["implications"].append(
                                f"ClinVar: {rsid} — {sig} ({condition})"
                            )
            except Exception:
                pass

    # ── Step 4: Nutrigenomics ─────────────────────────────────────────────
    nutrition_recommendations = []
    if request.diet_focus:
        raw_nutrition = get_nutrition_recommendations(variants, request.diet_focus)
        for n in raw_nutrition:
            nutrition_recommendations.append(NutritionRecommendation(
                gene=n["gene"],
                rsid=n.get("rsid"),
                trait=n["trait"],
                recommendation=n["recommendation"],
                dietary_implication=n["dietary_implication"],
                classification=n["classification"],
            ))

    # ── Step 5: Build gene summaries ──────────────────────────────────────
    gene_summaries = []
    for gene, data in gene_summaries_dict.items():
        if not data["implications"]:
            data["implications"] = [data["phenotype"]]
        gene_summaries.append(GeneSummary(**data))

    # ── Step 6: Generate LLM reports ─────────────────────────────────────
    gene_sum_dicts = [g.model_dump() for g in gene_summaries]
    drug_rec_dicts = [d.model_dump() for d in drug_recommendations]
    nut_rec_dicts = [n.model_dump() for n in nutrition_recommendations]

    clinical_report, patient_report = await generate_reports(
        patient_name=request.patient_name,
        patient_age=request.patient_age,
        patient_sex=request.patient_sex,
        gene_summaries=gene_sum_dicts,
        drug_recs=drug_rec_dicts,
        nutrition_recs=nut_rec_dicts,
    )

    return AnalysisResult(
        patient_name=request.patient_name,
        patient_age=request.patient_age,
        patient_sex=request.patient_sex,
        drug_recommendations=drug_recommendations,
        nutrition_recommendations=nutrition_recommendations,
        gene_summary=gene_summaries,
        clinical_report=clinical_report,
        patient_report=patient_report,
    )


def _infer_phenotype_from_diplotype(gene: str, diplotype: str) -> str | None:
    """
    Basic diplotype → phenotype inference for common genes.
    This is a simplified heuristic; full inference requires allele function tables.
    """
    d = diplotype.lower().replace(" ", "")

    # CYP2D6 heuristics
    if gene == "CYP2D6":
        non_functional = ["*3", "*4", "*5", "*6"]
        reduced = ["*10", "*17", "*41"]
        increased = ["*1xn", "*2xn"]
        alleles = d.split("/")
        nf_count = sum(1 for a in alleles if any(nf in a for nf in non_functional))
        if nf_count == 2:
            return "poor_metabolizer"
        elif nf_count == 1:
            return "intermediate_metabolizer"
        elif any(inc in d for inc in increased):
            return "ultrarapid_metabolizer"
        return "normal_metabolizer"

    # CYP2C19 heuristics
    if gene == "CYP2C19":
        lof = ["*2", "*3"]
        gof = ["*17"]
        alleles = d.split("/")
        lof_count = sum(1 for a in alleles if any(l in a for l in lof))
        gof_count = sum(1 for a in alleles if any(g in a for g in gof))
        if lof_count == 2:
            return "poor_metabolizer"
        elif lof_count == 1:
            return "intermediate_metabolizer"
        elif gof_count == 2:
            return "ultrarapid_metabolizer"
        elif gof_count == 1:
            return "rapid_metabolizer"
        return "normal_metabolizer"

    # SLCO1B1 heuristics
    if gene == "SLCO1B1":
        if "*5" in d or "*15" in d or "*17" in d:
            return "decreased_function"
        return "normal_function"

    # TPMT heuristics
    if gene == "TPMT":
        non_func = ["*2", "*3a", "*3b", "*3c", "*4"]
        alleles = d.split("/")
        nf_count = sum(1 for a in alleles if any(nf in a for nf in non_func))
        if nf_count == 2:
            return "poor_metabolizer"
        elif nf_count == 1:
            return "intermediate_metabolizer"
        return "normal_metabolizer"

    return None

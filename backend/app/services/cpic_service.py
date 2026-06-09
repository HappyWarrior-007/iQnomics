"""
CPIC API Service
Queries the public CPIC REST API (api.cpicpgx.org/v1) for:
- Gene-drug pair guidelines
- Phenotype/metabolizer status lookups
- Allele function definitions
No API key required — fully public.
"""
import httpx
import logging
from typing import Optional, Dict, Any, List

logger = logging.getLogger(__name__)

CPIC_BASE = "https://api.cpicpgx.org/v1"

# Cache to avoid hammering the API
_gene_drug_cache: Dict[str, Any] = {}
_recommendation_cache: Dict[str, Any] = {}


async def get_gene_drug_pairs(gene: str) -> List[Dict]:
    """Fetch all drug pairs for a given gene from CPIC."""
    gene_upper = gene.upper().strip()
    cache_key = f"pairs_{gene_upper}"
    if cache_key in _gene_drug_cache:
        return _gene_drug_cache[cache_key]

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{CPIC_BASE}/pair",
                params={"genesymbol": gene_upper, "select": "genesymbol,drugname,cpicstatus,pmids,version"}
            )
            if resp.status_code == 200:
                data = resp.json()
                _gene_drug_cache[cache_key] = data
                return data
    except Exception as e:
        logger.warning(f"CPIC pair lookup failed for {gene}: {e}")
    return []


async def get_recommendations(gene: str, drug: str) -> List[Dict]:
    """Get CPIC dosing recommendations for a gene-drug pair."""
    cache_key = f"rec_{gene.upper()}_{drug.lower()}"
    if cache_key in _recommendation_cache:
        return _recommendation_cache[cache_key]

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{CPIC_BASE}/recommendation",
                params={"genesymbol": gene.upper()}
            )
            if resp.status_code == 200:
                all_recs = resp.json()
                # Filter to the specific drug (case-insensitive)
                drug_recs = [
                    r for r in all_recs
                    if drug.lower() in r.get("drugname", "").lower()
                ]
                _recommendation_cache[cache_key] = drug_recs
                return drug_recs
    except Exception as e:
        logger.warning(f"CPIC recommendation lookup failed for {gene}/{drug}: {e}")
    return []


async def get_gene_phenotypes(gene: str) -> List[Dict]:
    """Get known phenotypes for a gene."""
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{CPIC_BASE}/gene/{gene.upper()}"
            )
            if resp.status_code == 200:
                return resp.json() if isinstance(resp.json(), list) else [resp.json()]
    except Exception as e:
        logger.warning(f"CPIC gene lookup failed for {gene}: {e}")
    return []


async def get_cpic_pairs_for_drug(drug_name: str) -> List[Dict]:
    """Get all CPIC gene pairs relevant to a drug name."""
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{CPIC_BASE}/pair",
                params={"drugname": drug_name, "select": "genesymbol,drugname,cpicstatus"}
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception as e:
        logger.warning(f"CPIC drug pair lookup failed for {drug_name}: {e}")
    return []


# Curated CPIC-based gene-drug knowledge (Level A & B pairs, offline fallback)
# This is a curated condensed knowledge base for the most clinically actionable pairs
CPIC_KNOWLEDGE_BASE = {
    "CYP2D6": {
        "poor_metabolizer": {
            "affected_drugs": {
                "codeine": {
                    "recommendation": "Codeine is a prodrug requiring CYP2D6 for conversion to morphine. Poor metabolizers convert very little, resulting in inadequate analgesia. Avoid codeine.",
                    "classification": "avoid",
                    "cpic_level": "A",
                    "adverse_risk": "Risk of treatment failure. Codeine toxicity is not typical in PMs, but pain relief will be absent.",
                    "dosage_guidance": "Avoid codeine entirely. Use non-opioid analgesics or opioids not metabolised by CYP2D6 (e.g. morphine, oxymorphone).",
                },
                "tramadol": {
                    "recommendation": "Tramadol requires CYP2D6 to produce its active metabolite (O-desmethyltramadol). Poor metabolizers have reduced analgesic effect.",
                    "classification": "consider_alternative",
                    "cpic_level": "A",
                    "adverse_risk": "Reduced efficacy. Seek non-CYP2D6 alternatives.",
                    "dosage_guidance": "Avoid tramadol. Use morphine or other non-CYP2D6 opioids if opioid therapy is needed.",
                },
                "amitriptyline": {
                    "recommendation": "Poor metabolizers have significantly higher plasma levels of amitriptyline and nortriptyline, increasing toxicity risk.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "Risk of QTc prolongation, sedation, anticholinergic toxicity at standard doses.",
                    "dosage_guidance": "Reduce dose by 50% or switch to an SSRI not metabolised by CYP2D6.",
                },
                "tamoxifen": {
                    "recommendation": "CYP2D6 converts tamoxifen to endoxifen, the active anticancer metabolite. Poor metabolizers have very low endoxifen levels, reducing efficacy.",
                    "classification": "consider_alternative",
                    "cpic_level": "A",
                    "adverse_risk": "Reduced therapeutic efficacy for breast cancer prevention/treatment.",
                    "dosage_guidance": "Consider aromatase inhibitor therapy instead if patient is post-menopausal.",
                },
                "metoprolol": {
                    "recommendation": "CYP2D6 poor metabolizers have significantly higher metoprolol plasma levels.",
                    "classification": "use_with_caution",
                    "cpic_level": "B",
                    "adverse_risk": "Increased risk of bradycardia, hypotension at standard doses.",
                    "dosage_guidance": "Use lowest effective dose. Consider heart rate and blood pressure monitoring.",
                },
            },
            "phenotype_summary": "Poor Metabolizer — significantly reduced or absent CYP2D6 enzyme activity",
            "metabolizer_status": "Poor Metabolizer",
        },
        "intermediate_metabolizer": {
            "affected_drugs": {
                "codeine": {
                    "recommendation": "Intermediate metabolizers produce less morphine from codeine than normal, with reduced analgesic effect.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "Reduced efficacy compared to normal metabolizers.",
                    "dosage_guidance": "Use with caution. Non-opioid alternatives preferred.",
                },
                "tamoxifen": {
                    "recommendation": "Endoxifen levels are reduced but not absent. Efficacy may be partially compromised.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "Potentially reduced anticancer efficacy.",
                    "dosage_guidance": "Consider monitoring endoxifen plasma levels or switching to aromatase inhibitor.",
                },
            },
            "phenotype_summary": "Intermediate Metabolizer — reduced CYP2D6 activity",
            "metabolizer_status": "Intermediate Metabolizer",
        },
        "normal_metabolizer": {
            "affected_drugs": {},
            "phenotype_summary": "Normal Metabolizer — standard CYP2D6 activity. No dose adjustment needed for CYP2D6-metabolised drugs.",
            "metabolizer_status": "Normal Metabolizer",
        },
        "ultrarapid_metabolizer": {
            "affected_drugs": {
                "codeine": {
                    "recommendation": "Ultra-rapid metabolizers convert codeine to morphine very quickly, risking morphine toxicity even at standard doses. Avoid codeine.",
                    "classification": "avoid",
                    "cpic_level": "A",
                    "adverse_risk": "Serious risk of respiratory depression and morphine toxicity. Life-threatening in children and breastfeeding mothers.",
                    "dosage_guidance": "Avoid codeine entirely. Use non-opioid analgesics.",
                },
                "amitriptyline": {
                    "recommendation": "Ultra-rapid metabolizers clear amitriptyline too quickly, leading to subtherapeutic plasma levels.",
                    "classification": "consider_alternative",
                    "cpic_level": "A",
                    "adverse_risk": "Therapeutic failure at standard doses.",
                    "dosage_guidance": "Consider an SSRI not primarily metabolised by CYP2D6.",
                },
            },
            "phenotype_summary": "Ultra-Rapid Metabolizer — markedly increased CYP2D6 activity",
            "metabolizer_status": "Ultra-Rapid Metabolizer",
        },
    },
    "CYP2C19": {
        "poor_metabolizer": {
            "affected_drugs": {
                "clopidogrel": {
                    "recommendation": "CYP2C19 is required to activate clopidogrel. Poor metabolizers have minimal active metabolite, leading to inadequate antiplatelet effect.",
                    "classification": "avoid",
                    "cpic_level": "A",
                    "adverse_risk": "Risk of major adverse cardiovascular events (MACE) due to inadequate platelet inhibition.",
                    "dosage_guidance": "Use an alternative antiplatelet agent (prasugrel or ticagrelor where clinically appropriate).",
                },
                "omeprazole": {
                    "recommendation": "Poor metabolizers achieve higher omeprazole plasma levels, meaning standard doses may be more effective. However, this can also increase side-effect exposure.",
                    "classification": "use_with_caution",
                    "cpic_level": "B",
                    "adverse_risk": "Higher drug exposure. Consider reducing dose.",
                    "dosage_guidance": "Use lowest effective dose for acid suppression.",
                },
                "sertraline": {
                    "recommendation": "CYP2C19 poor metabolizers have higher sertraline plasma levels.",
                    "classification": "use_with_caution",
                    "cpic_level": "B",
                    "adverse_risk": "Increased side-effect risk at standard doses.",
                    "dosage_guidance": "Initiate at lower dose and titrate carefully.",
                },
            },
            "phenotype_summary": "Poor Metabolizer — absent CYP2C19 enzyme activity",
            "metabolizer_status": "Poor Metabolizer",
        },
        "intermediate_metabolizer": {
            "affected_drugs": {
                "clopidogrel": {
                    "recommendation": "Intermediate metabolizers have reduced clopidogrel activation. Antiplatelet effect is diminished.",
                    "classification": "consider_alternative",
                    "cpic_level": "A",
                    "adverse_risk": "Increased risk of cardiovascular events.",
                    "dosage_guidance": "Consider alternative antiplatelet agent or higher dose with physician supervision.",
                },
            },
            "phenotype_summary": "Intermediate Metabolizer — reduced CYP2C19 activity",
            "metabolizer_status": "Intermediate Metabolizer",
        },
        "normal_metabolizer": {
            "affected_drugs": {},
            "phenotype_summary": "Normal Metabolizer — standard CYP2C19 activity.",
            "metabolizer_status": "Normal Metabolizer",
        },
        "rapid_metabolizer": {
            "affected_drugs": {
                "omeprazole": {
                    "recommendation": "Rapid metabolizers clear omeprazole more quickly. Standard doses may be less effective for acid suppression.",
                    "classification": "use_with_caution",
                    "cpic_level": "B",
                    "adverse_risk": "Reduced therapeutic efficacy.",
                    "dosage_guidance": "May require higher dose or twice-daily dosing for adequate acid suppression.",
                },
            },
            "phenotype_summary": "Rapid Metabolizer — increased CYP2C19 activity",
            "metabolizer_status": "Rapid Metabolizer",
        },
        "ultrarapid_metabolizer": {
            "affected_drugs": {
                "clopidogrel": {
                    "recommendation": "Ultra-rapid CYP2C19 may produce elevated active clopidogrel metabolite. Enhanced antiplatelet effect possible.",
                    "classification": "use_with_caution",
                    "cpic_level": "B",
                    "adverse_risk": "Potential increased bleeding risk.",
                    "dosage_guidance": "Use standard dose with enhanced bleeding monitoring.",
                },
            },
            "phenotype_summary": "Ultra-Rapid Metabolizer — markedly increased CYP2C19 activity",
            "metabolizer_status": "Ultra-Rapid Metabolizer",
        },
    },
    "CYP2C9": {
        "poor_metabolizer": {
            "affected_drugs": {
                "warfarin": {
                    "recommendation": "CYP2C9 poor metabolizers require significantly lower warfarin doses. Standard doses cause over-anticoagulation.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "High risk of bleeding at standard doses.",
                    "dosage_guidance": "Reduce starting dose by up to 50%. Titrate based on INR with close monitoring.",
                },
                "ibuprofen": {
                    "recommendation": "CYP2C9 poor metabolizers have elevated NSAID plasma levels.",
                    "classification": "use_with_caution",
                    "cpic_level": "B",
                    "adverse_risk": "GI bleeding and renal toxicity risk increased.",
                    "dosage_guidance": "Use lowest effective dose. Consider paracetamol as alternative.",
                },
                "phenytoin": {
                    "recommendation": "Poor metabolizers have significantly elevated phenytoin levels at standard doses.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "Toxicity risk (nystagmus, ataxia, cognitive impairment).",
                    "dosage_guidance": "Reduce starting dose. Therapeutic drug monitoring required.",
                },
            },
            "phenotype_summary": "Poor Metabolizer — absent CYP2C9 enzyme activity",
            "metabolizer_status": "Poor Metabolizer",
        },
        "intermediate_metabolizer": {
            "affected_drugs": {
                "warfarin": {
                    "recommendation": "Intermediate metabolizers typically require lower warfarin doses than normal metabolizers.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "Increased bleeding risk at standard doses.",
                    "dosage_guidance": "Reduce starting dose by 25%. Monitor INR closely.",
                },
            },
            "phenotype_summary": "Intermediate Metabolizer — reduced CYP2C9 activity",
            "metabolizer_status": "Intermediate Metabolizer",
        },
        "normal_metabolizer": {
            "affected_drugs": {},
            "phenotype_summary": "Normal Metabolizer — standard CYP2C9 activity.",
            "metabolizer_status": "Normal Metabolizer",
        },
    },
    "SLCO1B1": {
        "decreased_function": {
            "affected_drugs": {
                "simvastatin": {
                    "recommendation": "SLCO1B1 mediates hepatic uptake of statins. Decreased function leads to elevated statin plasma levels and increased myopathy risk, especially with high-dose simvastatin.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "Elevated risk of myopathy (muscle pain) and rhabdomyolysis at simvastatin doses > 20 mg/day.",
                    "dosage_guidance": "Limit simvastatin to 20 mg/day maximum. Consider rosuvastatin or pravastatin if higher-intensity statin therapy is needed.",
                },
                "atorvastatin": {
                    "recommendation": "Atorvastatin is less affected by SLCO1B1 than simvastatin, but some increased muscle toxicity risk exists.",
                    "classification": "use_with_caution",
                    "cpic_level": "B",
                    "adverse_risk": "Moderately elevated myopathy risk at high doses.",
                    "dosage_guidance": "Prefer rosuvastatin or pravastatin. If atorvastatin is used, monitor for myalgia.",
                },
            },
            "phenotype_summary": "Decreased Function — reduced SLCO1B1 hepatic transporter activity",
            "metabolizer_status": "Decreased Function",
        },
        "normal_function": {
            "affected_drugs": {},
            "phenotype_summary": "Normal Function — standard SLCO1B1 transporter activity.",
            "metabolizer_status": "Normal Function",
        },
    },
    "TPMT": {
        "poor_metabolizer": {
            "affected_drugs": {
                "azathioprine": {
                    "recommendation": "TPMT poor metabolizers accumulate toxic thiopurine metabolites. Standard doses are life-threatening.",
                    "classification": "avoid",
                    "cpic_level": "A",
                    "adverse_risk": "Severe, potentially fatal myelosuppression at standard doses.",
                    "dosage_guidance": "Use alternative immunosuppressant or drastically reduce dose (10% of standard). Requires specialist supervision.",
                },
                "mercaptopurine": {
                    "recommendation": "Severely elevated risk of myelosuppression in TPMT poor metabolizers.",
                    "classification": "avoid",
                    "cpic_level": "A",
                    "adverse_risk": "Potentially fatal bone marrow suppression.",
                    "dosage_guidance": "Reduce to 10% of standard dose or use alternative. Specialist supervision required.",
                },
            },
            "phenotype_summary": "Poor Metabolizer — absent TPMT activity, unable to safely process thiopurine drugs",
            "metabolizer_status": "Poor Metabolizer",
        },
        "intermediate_metabolizer": {
            "affected_drugs": {
                "azathioprine": {
                    "recommendation": "Intermediate metabolizers are at elevated myelosuppression risk. Dose reduction required.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "Elevated myelosuppression risk.",
                    "dosage_guidance": "Reduce dose by 30–50%. Monitor CBC closely.",
                },
            },
            "phenotype_summary": "Intermediate Metabolizer — reduced TPMT activity",
            "metabolizer_status": "Intermediate Metabolizer",
        },
        "normal_metabolizer": {
            "affected_drugs": {},
            "phenotype_summary": "Normal Metabolizer — standard TPMT activity.",
            "metabolizer_status": "Normal Metabolizer",
        },
    },
    "DPYD": {
        "poor_metabolizer": {
            "affected_drugs": {
                "fluorouracil": {
                    "recommendation": "DPYD is the primary enzyme for 5-fluorouracil (5-FU) degradation. Poor metabolizers are at severe risk of 5-FU toxicity.",
                    "classification": "avoid",
                    "cpic_level": "A",
                    "adverse_risk": "Life-threatening toxicity including severe mucositis, diarrhoea, myelosuppression, and neurotoxicity.",
                    "dosage_guidance": "Avoid 5-FU and capecitabine. Use alternative chemotherapy agents.",
                },
                "capecitabine": {
                    "recommendation": "Capecitabine is a prodrug of 5-FU. Same severe toxicity risk applies for DPYD poor metabolizers.",
                    "classification": "avoid",
                    "cpic_level": "A",
                    "adverse_risk": "Life-threatening fluoropyrimidine toxicity.",
                    "dosage_guidance": "Avoid capecitabine. Consult oncologist for alternative regimens.",
                },
            },
            "phenotype_summary": "Poor Metabolizer — absent DPYD activity",
            "metabolizer_status": "Poor Metabolizer",
        },
        "intermediate_metabolizer": {
            "affected_drugs": {
                "fluorouracil": {
                    "recommendation": "Intermediate metabolizers are at significantly elevated risk of severe 5-FU toxicity.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "High risk of severe toxicity.",
                    "dosage_guidance": "Reduce starting dose by 25–50%. Monitor closely for toxicity.",
                },
                "capecitabine": {
                    "recommendation": "Elevated risk of severe fluoropyrimidine toxicity.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "Elevated toxicity risk.",
                    "dosage_guidance": "Dose reduction required. Oncologist supervision essential.",
                },
            },
            "phenotype_summary": "Intermediate Metabolizer — reduced DPYD activity",
            "metabolizer_status": "Intermediate Metabolizer",
        },
        "normal_metabolizer": {
            "affected_drugs": {},
            "phenotype_summary": "Normal Metabolizer — standard DPYD activity.",
            "metabolizer_status": "Normal Metabolizer",
        },
    },
    "UGT1A1": {
        "poor_metabolizer": {
            "affected_drugs": {
                "irinotecan": {
                    "recommendation": "UGT1A1 poor metabolizers (e.g. *28/*28) cannot adequately glucuronidate SN-38, the active metabolite of irinotecan, causing severe toxicity.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "Severe neutropenia and diarrhoea at standard doses.",
                    "dosage_guidance": "Reduce starting irinotecan dose. Consider dose of 100 mg/m² or less. Oncologist supervision required.",
                },
            },
            "phenotype_summary": "Poor Metabolizer — reduced UGT1A1 glucuronidation activity",
            "metabolizer_status": "Poor Metabolizer",
        },
        "normal_metabolizer": {
            "affected_drugs": {},
            "phenotype_summary": "Normal Metabolizer — standard UGT1A1 activity.",
            "metabolizer_status": "Normal Metabolizer",
        },
    },
    "VKORC1": {
        "low_expression": {
            "affected_drugs": {
                "warfarin": {
                    "recommendation": "VKORC1 variants significantly affect warfarin dose requirements. Low expression variants increase sensitivity, requiring lower doses.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "Risk of over-anticoagulation and bleeding at standard doses.",
                    "dosage_guidance": "Start at a lower dose. Use CPIC dosing algorithm combining VKORC1, CYP2C9, and CYP4F2 genotypes.",
                },
            },
            "phenotype_summary": "Low Expression — increased warfarin sensitivity",
            "metabolizer_status": "Low Expression",
        },
        "high_expression": {
            "affected_drugs": {
                "warfarin": {
                    "recommendation": "High VKORC1 expression requires higher warfarin doses for adequate anticoagulation.",
                    "classification": "use_with_caution",
                    "cpic_level": "A",
                    "adverse_risk": "Risk of under-anticoagulation at standard doses.",
                    "dosage_guidance": "Higher starting dose required. Use CPIC dosing algorithm.",
                },
            },
            "phenotype_summary": "High Expression — reduced warfarin sensitivity",
            "metabolizer_status": "High Expression",
        },
        "normal_expression": {
            "affected_drugs": {},
            "phenotype_summary": "Normal Expression — standard warfarin dose requirements.",
            "metabolizer_status": "Normal Expression",
        },
    },
    "G6PD": {
        "deficient": {
            "affected_drugs": {
                "rasburicase": {
                    "recommendation": "G6PD deficiency is a contraindication for rasburicase due to risk of severe haemolysis.",
                    "classification": "avoid",
                    "cpic_level": "A",
                    "adverse_risk": "Severe, potentially fatal haemolytic anaemia.",
                    "dosage_guidance": "Avoid rasburicase entirely in G6PD-deficient patients.",
                },
                "dapsone": {
                    "recommendation": "G6PD-deficient patients are at high risk of haemolytic anaemia with dapsone.",
                    "classification": "avoid",
                    "cpic_level": "A",
                    "adverse_risk": "Haemolytic anaemia.",
                    "dosage_guidance": "Avoid or use with extreme caution under specialist supervision.",
                },
            },
            "phenotype_summary": "G6PD Deficient — absent or markedly reduced G6PD enzyme activity",
            "metabolizer_status": "Deficient",
        },
        "normal": {
            "affected_drugs": {},
            "phenotype_summary": "Normal G6PD activity.",
            "metabolizer_status": "Normal",
        },
    },
    "HLA-B": {
        "5701_positive": {
            "affected_drugs": {
                "abacavir": {
                    "recommendation": "HLA-B*57:01 carriers are at very high risk of severe hypersensitivity reaction to abacavir. This is a black-box warning.",
                    "classification": "avoid",
                    "cpic_level": "A",
                    "adverse_risk": "Severe, potentially life-threatening hypersensitivity syndrome (fever, rash, multi-organ involvement).",
                    "dosage_guidance": "Abacavir is contraindicated in HLA-B*57:01 carriers. Use alternative antiretrovirals.",
                },
            },
            "phenotype_summary": "HLA-B*57:01 Positive — high risk of abacavir hypersensitivity",
            "metabolizer_status": "Positive",
        },
        "5801_positive": {
            "affected_drugs": {
                "allopurinol": {
                    "recommendation": "HLA-B*58:01 carriers are at high risk of severe cutaneous adverse reactions (SCAR) including Stevens-Johnson Syndrome with allopurinol.",
                    "classification": "avoid",
                    "cpic_level": "A",
                    "adverse_risk": "Risk of Stevens-Johnson Syndrome / Toxic Epidermal Necrolysis — life-threatening.",
                    "dosage_guidance": "Avoid allopurinol in HLA-B*58:01 carriers. Use febuxostat as alternative.",
                },
                "carbamazepine": {
                    "recommendation": "HLA-B*58:01 is also associated with carbamazepine-induced SCAR in some populations.",
                    "classification": "use_with_caution",
                    "cpic_level": "B",
                    "adverse_risk": "Elevated risk of severe skin reactions.",
                    "dosage_guidance": "Consider alternative anticonvulsants.",
                },
            },
            "phenotype_summary": "HLA-B*58:01 Positive — risk of severe adverse reactions to allopurinol",
            "metabolizer_status": "Positive",
        },
    },
}


def infer_phenotype_key(phenotype_str: str) -> Optional[str]:
    """Map free-text phenotype to a knowledge base key."""
    if not phenotype_str:
        return None
    p = phenotype_str.lower()
    if "ultra" in p or "ultrarapid" in p or "ultra-rapid" in p:
        return "ultrarapid_metabolizer"
    if "poor" in p:
        return "poor_metabolizer"
    if "intermediate" in p:
        return "intermediate_metabolizer"
    if "rapid" in p:
        return "rapid_metabolizer"
    if "normal" in p or "extensive" in p:
        return "normal_metabolizer"
    if "decreased" in p or "reduced" in p:
        return "decreased_function"
    if "normal function" in p or "normal expression" in p:
        return "normal_function"
    if "low expression" in p or "sensitive" in p:
        return "low_expression"
    if "high expression" in p or "resistant" in p:
        return "high_expression"
    if "deficient" in p or "deficiency" in p:
        return "deficient"
    if "57:01" in p or "5701" in p:
        return "5701_positive"
    if "58:01" in p or "5801" in p:
        return "5801_positive"
    return None

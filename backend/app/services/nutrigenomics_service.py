"""
Nutrigenomics Service
Combines:
1. A curated static knowledge base of well-validated SNP → nutrition associations
2. Live GWAS Catalog API queries for additional SNP-trait associations
"""
import httpx
import logging
from typing import List, Dict, Optional

logger = logging.getLogger(__name__)

GWAS_API_BASE = "https://www.ebi.ac.uk/gwas/rest/api"

# ─────────────────────────────────────────────────────────────────────────────
# Curated Nutrigenomics Knowledge Base
# Sources: peer-reviewed nutrigenomics literature + GWAS Catalog validated hits
# ─────────────────────────────────────────────────────────────────────────────
NUTRIGENOMICS_KB: Dict[str, Dict] = {
    # MTHFR — Folate metabolism
    "MTHFR": {
        "rs1801133": {  # C677T
            "trait": "Folate Metabolism (MTHFR C677T)",
            "risk_allele": "T",
            "normal_allele": "C",
            "heterozygous_impact": "mild",
            "homozygous_impact": "significant",
            "description": {
                "CC": ("optimal", "Your folate metabolism gene (MTHFR) is functioning normally. No dietary adjustments are specifically needed from this variant.", "Maintain a balanced diet with adequate folate from leafy greens, beans, and fortified foods."),
                "CT": ("monitor", "You carry one copy of the MTHFR C677T variant, which mildly reduces your ability to convert dietary folate to its active form. You may benefit from methylated B vitamins.", "Consider methylated folate (5-MTHF) rather than standard folic acid. Include dark leafy greens, legumes, and fortified cereals."),
                "TT": ("adjust", "You carry two copies of the MTHFR C677T variant, which significantly reduces MTHFR enzyme activity (approximately 70%). Active methylfolate supplementation is strongly recommended.", "Take methylfolate (5-MTHF) 400–800 mcg daily. Avoid unfortified folic acid. Eat plenty of spinach, kale, broccoli, lentils, and chickpeas. Consider B12 and B6 as co-factors."),
            },
            "default": ("monitor", "You carry a variant in the MTHFR gene that affects folate processing. Methylated B vitamin supplements are worth discussing with your doctor.", "Increase dietary folate from leafy greens and legumes. Consider methylfolate supplement (not standard folic acid)."),
        },
        "rs1801131": {  # A1298C
            "trait": "Folate Metabolism (MTHFR A1298C)",
            "risk_allele": "C",
            "description": {
                "default": ("monitor", "The MTHFR A1298C variant has a milder effect on folate metabolism than C677T, but may still reduce enzyme efficiency slightly.", "Ensure adequate dietary folate and consider methylated B-vitamin complex supplements."),
            },
        },
    },

    # LCT — Lactose tolerance
    "LCT": {
        "rs4988235": {
            "trait": "Lactose Tolerance",
            "risk_allele": "G",
            "description": {
                "AA": ("adjust", "You are likely lactose intolerant based on your LCT genotype. Your body has reduced ability to produce lactase (the enzyme that digests milk sugar) in adulthood.", "Limit cow's milk and soft dairy products. Choose lactose-free dairy, hard aged cheeses (which are lower in lactose), or plant-based alternatives. Ensure calcium and vitamin D from non-dairy sources (sardines, fortified foods, supplements)."),
                "AG": ("monitor", "You carry one copy of the lactose tolerance variant. You may have mild lactose sensitivity, especially with large dairy portions.", "Most people with this genotype tolerate moderate amounts of dairy. Observe your symptoms. Hard cheeses and yoghurt (which are lower in lactose) are usually well tolerated."),
                "GG": ("optimal", "Your genotype indicates lactase persistence — your body maintains lactase activity into adulthood. You are likely to tolerate dairy products well.", "Continue your usual dairy intake. No specific restrictions needed based on this gene."),
            },
            "default": ("monitor", "Your lactose tolerance genotype suggests moderate dairy sensitivity. Monitor your response to dairy products.", "Try lactose-free products if you experience digestive discomfort from dairy."),
        },
    },

    # FTO — Obesity/BMI
    "FTO": {
        "rs9939609": {
            "trait": "Weight Regulation & Obesity Risk",
            "risk_allele": "A",
            "description": {
                "TT": ("optimal", "Your FTO genotype does not carry the common obesity-risk variant. Your weight regulation genes are at baseline risk.", "Maintain a balanced diet with regular physical activity as normal."),
                "AT": ("monitor", "You carry one copy of the FTO obesity-risk variant. This is associated with a modest increase in BMI (approximately 0.3 kg/m²) compared to TT carriers.", "Focus on a diet with high protein and fibre to support satiety. Regular physical activity (especially aerobic exercise) is particularly effective for this genotype in managing weight."),
                "AA": ("adjust", "You carry two copies of the FTO obesity-risk variant, associated with a 1.5x increased risk of obesity compared to TT carriers. The good news is that this genetic risk is strongly modifiable through diet and exercise.", "Prioritise a high-protein, high-fibre diet with reduced ultra-processed foods. Regular aerobic exercise is especially effective at offsetting FTO-related weight gain. Avoid calorie-dense, low-nutrient foods."),
            },
            "default": ("monitor", "Your FTO gene variant may influence your weight regulation. Dietary and lifestyle choices have a strong impact on whether this genetic predisposition becomes a clinical issue.", "Focus on whole foods, adequate protein, dietary fibre, and regular physical activity."),
        },
    },

    # APOE — Lipid metabolism
    "APOE": {
        "rs429358": {
            "trait": "Fat & Cholesterol Metabolism (APOE)",
            "description": {
                "default": ("monitor", "Your APOE variant influences how your body processes dietary fats and cholesterol. Different APOE alleles (E2, E3, E4) have distinct implications for cardiovascular risk.", "Moderate saturated fat intake (from red meat, butter, full-fat dairy). Increase omega-3 rich foods (oily fish, walnuts, flaxseeds). APOE e4 carriers benefit particularly from Mediterranean-style diet patterns."),
            },
        },
        "rs7412": {
            "trait": "APOE Allele Determination",
            "description": {
                "default": ("monitor", "APOE genotyping helps determine cardiovascular and lipid metabolism risk. E3/E3 is the most common and carries baseline risk. E4 carriers have elevated LDL response to dietary fat.", "Focus on Mediterranean-style eating with olive oil, fish, vegetables, and moderate red wine. Limit saturated and trans fats if APOE4 carrier."),
            },
        },
    },

    # VDR — Vitamin D
    "VDR": {
        "rs2228570": {  # FokI
            "trait": "Vitamin D Receptor Function",
            "description": {
                "default": ("monitor", "Your VDR variant affects how efficiently your body uses vitamin D. Some variants reduce receptor sensitivity, requiring higher vitamin D intake to achieve the same biological effect.", "Ensure adequate sun exposure (15–20 minutes daily). Eat vitamin D-rich foods (oily fish, egg yolks, fortified dairy). Consider testing serum 25(OH)D levels. Supplement with D3 1000–2000 IU daily if levels are suboptimal."),
            },
        },
        "rs731236": {  # TaqI
            "trait": "Vitamin D & Bone Health",
            "description": {
                "default": ("monitor", "This VDR variant is associated with bone mineral density and calcium absorption efficiency.", "Ensure adequate vitamin D and calcium intake. Weight-bearing exercise supports bone health."),
            },
        },
    },

    # CYP1A2 — Caffeine metabolism
    "CYP1A2": {
        "rs762551": {
            "trait": "Caffeine Metabolism Speed",
            "risk_allele": "C",
            "description": {
                "AA": ("optimal", "You are a fast caffeine metabolizer. Your body clears caffeine quickly, so standard caffeine intake (up to 400 mg/day) is unlikely to cause problems for most people.", "Standard caffeine intake is fine. You may find coffee has a shorter duration of effect compared to slow metabolizers."),
                "AC": ("monitor", "You carry one copy of the slow caffeine metabolism variant. Moderate caffeine intake is generally safe, but high doses may linger longer.", "Limit caffeine to 200–300 mg/day. Avoid caffeine close to bedtime. Be aware of caffeine interactions with medications."),
                "CC": ("adjust", "You are a slow caffeine metabolizer. Caffeine stays in your system significantly longer, increasing the risk of cardiovascular effects at higher intakes.", "Limit caffeine to 1–2 cups of coffee per day (approximately 100–200 mg). Avoid caffeine after early afternoon. Elevated caffeine intake may increase cardiovascular risk in slow metabolizers."),
            },
            "default": ("monitor", "Your caffeine metabolism speed may differ from average. Consider moderating caffeine intake and avoiding it close to bedtime.", "Keep caffeine to 200–300 mg per day maximum."),
        },
    },

    # TCF7L2 — Type 2 diabetes / blood sugar
    "TCF7L2": {
        "rs7903146": {
            "trait": "Type 2 Diabetes Risk & Carbohydrate Response",
            "risk_allele": "T",
            "description": {
                "CC": ("optimal", "Your TCF7L2 genotype indicates baseline risk for type 2 diabetes. Standard dietary guidance applies.", "Balanced diet with whole grains, vegetables, lean protein. Regular physical activity."),
                "CT": ("monitor", "You carry one copy of the TCF7L2 diabetes-risk variant, associated with a moderately increased risk of type 2 diabetes.", "Focus on a low-glycaemic diet. Replace refined carbohydrates with whole grains, legumes, and fibre-rich vegetables. Physical activity particularly helps this genotype."),
                "TT": ("adjust", "You carry two copies of the TCF7L2 risk variant, associated with approximately 2x increased type 2 diabetes risk. Dietary choices have a strong modifying effect.", "Adopt a low-glycaemic, high-fibre diet. Minimise refined sugars and white carbohydrates. Increase soluble fibre (oats, beans, lentils). Regular exercise significantly reduces this genetic risk."),
            },
            "default": ("monitor", "Your TCF7L2 variant may influence blood sugar regulation and diabetes risk. A low-glycaemic diet approach is beneficial.", "Focus on complex carbohydrates, dietary fibre, and regular physical activity to support healthy blood sugar levels."),
        },
    },

    # ALDH2 — Alcohol metabolism
    "ALDH2": {
        "rs671": {
            "trait": "Alcohol Metabolism",
            "risk_allele": "A",
            "description": {
                "GG": ("optimal", "Your ALDH2 genotype indicates normal alcohol processing. Standard advice about moderate alcohol consumption applies.", "If you drink alcohol, remain within recommended limits. Alcohol is a known carcinogen regardless of genotype."),
                "AG": ("adjust", "You carry one copy of the ALDH2 variant associated with reduced alcohol metabolism in East Asian populations. You may experience flushing, rapid heartbeat, and nausea with alcohol.", "Alcohol intake should be minimised. The acetaldehyde that builds up is carcinogenic and increases oesophageal cancer risk. If you choose to drink, extremely modest amounts are safer."),
                "AA": ("avoid", "You carry two copies of the ALDH2 risk variant, resulting in very limited alcohol processing ability.", "Alcohol should be strongly avoided. This genotype is associated with very high risk of acetaldehyde toxicity and significantly elevated cancer risk with alcohol use."),
            },
            "default": ("monitor", "Your ALDH2 variant affects how your body processes alcohol. If you experience flushing or discomfort with alcohol, this genotype may be the cause.", "Minimise alcohol consumption. Discuss any symptoms after drinking with your doctor."),
        },
    },

    # MTRR — B12/Folate cycle
    "MTRR": {
        "rs1801394": {
            "trait": "Vitamin B12 Metabolism",
            "description": {
                "default": ("monitor", "Your MTRR gene variant affects the folate-B12 cycle. This may influence homocysteine levels and B12 utilisation.", "Ensure adequate B12 intake (meat, fish, dairy, fortified foods, or supplements for vegetarians/vegans). Consider methylcobalamin (active B12) form of supplements."),
            },
        },
    },

    # FADS1/FADS2 — Fatty acid metabolism
    "FADS1": {
        "rs174546": {
            "trait": "Omega-3/Omega-6 Fatty Acid Metabolism",
            "description": {
                "default": ("monitor", "Your FADS1 variant affects your ability to convert short-chain omega-3 and omega-6 fatty acids from plants into their longer-chain, more biologically active forms (EPA, DHA, AA).", "Include direct sources of long-chain omega-3 (oily fish, fish oil supplements) rather than relying solely on plant-based sources like flaxseed. If vegetarian, consider algae-based DHA supplements."),
            },
        },
    },

    # HFE — Iron absorption
    "HFE": {
        "rs1800562": {  # C282Y
            "trait": "Iron Absorption & Haemochromatosis Risk",
            "risk_allele": "A",
            "description": {
                "GG": ("optimal", "Your HFE genotype is at baseline risk for iron overload. Normal dietary iron guidance applies.", "Balanced iron intake from varied diet. No special restrictions needed."),
                "AG": ("monitor", "You carry one copy of the HFE haemochromatosis variant. Your risk of iron overload is modestly increased.", "Avoid routine iron supplementation unless diagnosed deficient. Avoid cooking in cast-iron pans as a habit. Monitor serum ferritin periodically."),
                "AA": ("adjust", "You carry two copies of the HFE C282Y variant, placing you at significant risk of hereditary haemochromatosis (iron overload).", "Limit iron-rich foods (organ meats, red meat). Avoid vitamin C supplements taken with iron-rich meals (vitamin C enhances iron absorption). Avoid iron supplements. Regular ferritin monitoring recommended."),
            },
            "default": ("monitor", "Your HFE variant may affect iron absorption. Discuss iron levels and ferritin monitoring with your doctor.", "Avoid routine iron supplementation. Monitor serum ferritin as directed."),
        },
    },

    # SLC23A1 — Vitamin C
    "SLC23A1": {
        "rs33972313": {
            "trait": "Vitamin C Transport & Levels",
            "description": {
                "default": ("monitor", "Your SLC23A1 variant affects vitamin C transport in the kidneys. Some variants are associated with lower plasma vitamin C levels despite adequate dietary intake.", "Ensure generous dietary vitamin C from citrus fruits, berries, peppers, and broccoli. Consider a modest vitamin C supplement (100–200 mg/day) if dietary intake is inconsistent."),
            },
        },
    },
}


# ─────────────────────────────────────────────────────────────────────────────
# Diet Focus → Gene mapping (which genes are relevant for each focus area)
# ─────────────────────────────────────────────────────────────────────────────
DIET_FOCUS_GENE_MAP: Dict[str, List[str]] = {
    "folate_metabolism": ["MTHFR", "MTRR"],
    "lactose_tolerance": ["LCT"],
    "obesity_bmi": ["FTO"],
    "lipid_metabolism": ["APOE", "FADS1"],
    "vitamin_d": ["VDR"],
    "caffeine": ["CYP1A2"],
    "blood_sugar": ["TCF7L2"],
    "alcohol_metabolism": ["ALDH2"],
    "vitamin_c": ["SLC23A1"],
    "iron_absorption": ["HFE"],
}


def get_nutrition_recommendations(
    gene_variants: List[Dict],
    diet_focus: List[str],
) -> List[Dict]:
    """
    Match patient gene variants against the nutrigenomics knowledge base.
    Returns a list of nutrition recommendation dicts.
    """
    results = []
    matched_genes = set()

    # Get genes relevant to selected diet focus areas
    relevant_genes = set()
    for focus in diet_focus:
        for gene in DIET_FOCUS_GENE_MAP.get(focus, []):
            relevant_genes.add(gene)

    # If no specific focus, include all
    if not relevant_genes:
        for genes in DIET_FOCUS_GENE_MAP.values():
            relevant_genes.update(genes)

    for variant in gene_variants:
        gene = variant.get("gene", "").upper().strip()
        rsid = (variant.get("rsid") or "").strip().lower()
        phenotype = (variant.get("phenotype") or "").strip()

        if gene not in relevant_genes:
            continue
        if gene in matched_genes:
            continue

        gene_kb = NUTRIGENOMICS_KB.get(gene)
        if not gene_kb:
            continue

        matched_genes.add(gene)

        # Try to match by rsID first
        rsid_kb = gene_kb.get(rsid)
        if rsid_kb:
            # Determine classification from phenotype or default
            classification, recommendation, dietary_implication = rsid_kb["description"].get("default", ("monitor", "", ""))
            results.append({
                "gene": gene,
                "rsid": rsid or None,
                "trait": rsid_kb["trait"],
                "recommendation": recommendation,
                "dietary_implication": dietary_implication,
                "classification": classification,
            })
        else:
            # Fall back to first entry in gene KB
            first_rsid_key = next(iter(gene_kb.keys()), None)
            if first_rsid_key:
                kb_entry = gene_kb[first_rsid_key]
                classification, recommendation, dietary_implication = kb_entry["description"].get("default", ("monitor", f"Variant in {gene} may affect dietary needs.", "Consult a dietitian for personalised guidance."))
                results.append({
                    "gene": gene,
                    "rsid": None,
                    "trait": kb_entry.get("trait", f"{gene} — Dietary Relevance"),
                    "recommendation": recommendation,
                    "dietary_implication": dietary_implication,
                    "classification": classification,
                })

    # For any relevant genes not in patient variants, still include them as 'optimal' (baseline)
    # (only if diet focus explicitly requests them)
    for focus in diet_focus:
        for gene in DIET_FOCUS_GENE_MAP.get(focus, []):
            if gene not in matched_genes and gene in NUTRIGENOMICS_KB:
                gene_kb = NUTRIGENOMICS_KB[gene]
                first_rsid_key = next(iter(gene_kb.keys()), None)
                if first_rsid_key:
                    kb_entry = gene_kb[first_rsid_key]
                    results.append({
                        "gene": gene,
                        "rsid": None,
                        "trait": kb_entry.get("trait", f"{gene} — Dietary Relevance"),
                        "recommendation": f"No specific variant data was found for {gene}. General dietary guidance for this area applies.",
                        "dietary_implication": kb_entry["description"].get("default", ("optimal", "", ""))[2] or "Follow general dietary guidelines for this nutrient.",
                        "classification": "optimal",
                    })

    return results


async def query_gwas_catalog(rsid: str) -> Optional[Dict]:
    """Query GWAS Catalog API for a given rsID to get trait associations."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                f"{GWAS_API_BASE}/singleNucleotidePolymorphisms/{rsid}/associations",
                headers={"Accept": "application/json"},
            )
            if resp.status_code == 200:
                data = resp.json()
                associations = data.get("_embedded", {}).get("associations", [])
                if associations:
                    return {
                        "rsid": rsid,
                        "associations": [
                            {
                                "trait": a.get("efoTraits", [{}])[0].get("trait", "Unknown") if a.get("efoTraits") else "Unknown",
                                "p_value": a.get("pvalue"),
                                "or_beta": a.get("orPerCopyNum"),
                            }
                            for a in associations[:3]
                        ],
                    }
    except Exception as e:
        logger.debug(f"GWAS Catalog lookup failed for {rsid}: {e}")
    return None

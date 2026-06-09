"""
PDF Report Generator — iQnomics
Renders both clinical and patient reports with explicit sections:
  Section 1 — Patient Summary / Greeting
  Section 2 — Metabolizer Status Explanation
  Section 3 — Drug Response Summary
  Section 4 — Adverse Reaction / Dosage Caution Summary
  Section 5 — Nutrigenomics Findings
  Section 6 — Diet / Nutrition Recommendation Summary
  Section 7 — Clinical Actions + Disclaimer (clinical) / What To Do Next (patient)
"""
import io
import logging
from datetime import date
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models import AnalysisResult

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# Colour palette
# ─────────────────────────────────────────────────────────────────────────────
def _palette():
    from reportlab.lib.colors import HexColor
    return {
        "brand":        HexColor("#0284c7"),
        "brand_dark":   HexColor("#0c4a6e"),
        "brand_light":  HexColor("#e0f2fe"),
        "genomic":      HexColor("#7c3aed"),
        "genomic_light":HexColor("#ede9fe"),
        "emerald":      HexColor("#059669"),
        "emerald_light":HexColor("#d1fae5"),
        "amber":        HexColor("#d97706"),
        "amber_light":  HexColor("#fef3c7"),
        "red":          HexColor("#dc2626"),
        "red_light":    HexColor("#fee2e2"),
        "grey":         HexColor("#475569"),
        "grey_light":   HexColor("#f8fafc"),
        "slate":        HexColor("#1e293b"),
        "white":        HexColor("#ffffff"),
        "rule":         HexColor("#cbd5e1"),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Style factory
# ─────────────────────────────────────────────────────────────────────────────
def _styles(pal):
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.enums import TA_LEFT, TA_CENTER
    base = getSampleStyleSheet()

    def s(name, parent="Normal", **kw):
        return ParagraphStyle(name, parent=base[parent], **kw)

    return {
        "doc_title":   s("DT", "Normal",   fontSize=18, textColor=pal["brand_dark"],  fontName="Helvetica-Bold", spaceAfter=2),
        "doc_sub":     s("DS", "Normal",   fontSize=10, textColor=pal["grey"],         spaceAfter=2),
        "sec_header":  s("SH", "Normal",   fontSize=11, textColor=pal["brand_dark"],  fontName="Helvetica-Bold", spaceBefore=14, spaceAfter=4),
        "sec_label":   s("SL", "Normal",   fontSize=8,  textColor=pal["brand"],       fontName="Helvetica-Bold", spaceAfter=2),
        "h3":          s("H3", "Normal",   fontSize=10, textColor=pal["brand"],       fontName="Helvetica-Bold", spaceBefore=6, spaceAfter=2),
        "body":        s("BD", "Normal",   fontSize=9,  textColor=pal["slate"],       leading=13, spaceAfter=3),
        "body_small":  s("BS", "Normal",   fontSize=8,  textColor=pal["grey"],        leading=11, spaceAfter=2),
        "mono":        s("MN", "Normal",   fontSize=8.5,textColor=pal["brand_dark"],  fontName="Courier", spaceAfter=2),
        "disc":        s("DC", "Normal",   fontSize=7.5,textColor=pal["grey"],        leading=11, spaceAfter=0),
        "patient_h1":  s("PH1","Normal",   fontSize=16, textColor=pal["brand_dark"],  fontName="Helvetica-Bold", spaceAfter=4),
        "patient_h2":  s("PH2","Normal",   fontSize=11, textColor=pal["brand_dark"],  fontName="Helvetica-Bold", spaceBefore=12, spaceAfter=4),
        "patient_body":s("PB", "Normal",   fontSize=9.5,textColor=pal["slate"],       leading=14, spaceAfter=4),
        "patient_note":s("PN", "Normal",   fontSize=8.5,textColor=pal["grey"],        leading=12, spaceAfter=3),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Colour helpers for classification
# ─────────────────────────────────────────────────────────────────────────────
DRUG_CLASS_CFG = {
    "avoid":               {"label": "AVOID",                "bar": "#dc2626", "bg": "#fee2e2", "text": "#7f1d1d"},
    "consider_alternative":{"label": "CONSIDER ALTERNATIVE", "bar": "#d97706", "bg": "#fef3c7", "text": "#78350f"},
    "use_with_caution":    {"label": "USE WITH CAUTION",     "bar": "#d97706", "bg": "#fef3c7", "text": "#78350f"},
    "use_as_directed":     {"label": "USE AS DIRECTED",      "bar": "#059669", "bg": "#d1fae5", "text": "#065f46"},
}

NUTRI_CLASS_CFG = {
    "adjust":  {"label": "ADJUST DIET",    "bar": "#d97706", "bg": "#fef3c7", "text": "#78350f"},
    "monitor": {"label": "WORTH WATCHING", "bar": "#0284c7", "bg": "#e0f2fe", "text": "#0c4a6e"},
    "optimal": {"label": "ON TRACK",       "bar": "#059669", "bg": "#d1fae5", "text": "#065f46"},
}


def _section_title(story, number: str, title: str, st, pal, accent_color=None):
    """Render a numbered section header with a coloured rule."""
    from reportlab.platypus import Paragraph, Spacer, HRFlowable
    from reportlab.lib.colors import HexColor
    # accent_color is a plain "#RRGGBB" string — use directly in XML
    color_hex = accent_color if accent_color else "#0284c7"
    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="100%", thickness=0.5, color=pal["rule"], spaceAfter=4))
    story.append(Paragraph(f'<font color="{color_hex}">{number}</font>  {title}', st["sec_header"]))


def _pill(text: str, bg: str, fg: str) -> str:
    """Inline coloured pill for ReportLab Paragraph."""
    return f'<font color="{fg}"><b> {text} </b></font>'


# ─────────────────────────────────────────────────────────────────────────────
# Main entry
# ─────────────────────────────────────────────────────────────────────────────
def generate_pdf(result: "AnalysisResult", report_type: str) -> bytes:
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.units import cm
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        from reportlab.lib.colors import HexColor

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer, pagesize=A4,
            leftMargin=2*cm, rightMargin=2*cm,
            topMargin=2*cm, bottomMargin=2*cm,
        )

        pal = _palette()
        st  = _styles(pal)
        story = []

        if report_type == "clinical":
            _build_clinical(story, result, st, pal)
        else:
            _build_patient(story, result, st, pal)

        doc.build(story)
        return buffer.getvalue()

    except Exception as e:
        logger.error(f"PDF generation failed: {e}", exc_info=True)
        raise


# ─────────────────────────────────────────────────────────────────────────────
# Clinical PDF
# ─────────────────────────────────────────────────────────────────────────────
def _build_clinical(story, result, st, pal):
    from reportlab.platypus import Paragraph, Spacer, Table, TableStyle, HRFlowable
    from reportlab.lib.colors import HexColor
    from reportlab.lib.units import cm

    today = date.today().strftime("%d %B %Y")
    W = 17.7 * cm   # usable page width at 2cm margins

    # ── Cover header ──────────────────────────────────────────────────────
    story.append(Paragraph("iQnomics Clinical Report", st["doc_title"]))
    story.append(Paragraph("Pharmacogenomics &amp; Nutrigenomics Decision Support", st["doc_sub"]))
    story.append(HRFlowable(width="100%", thickness=2, color=pal["brand"], spaceAfter=8))

    # Patient info table
    pt = Table([
        ["Patient", result.patient_name,  "Date",  today],
        ["Age",     str(result.patient_age) if result.patient_age else "—", "Sex", result.patient_sex.capitalize()],
    ], colWidths=[2.8*cm, 7*cm, 2*cm, 5.9*cm])
    pt.setStyle(TableStyle([
        ("FONTNAME",  (0,0),(-1,-1), "Helvetica"),
        ("FONTNAME",  (0,0),(0,-1),  "Helvetica-Bold"),
        ("FONTNAME",  (2,0),(2,-1),  "Helvetica-Bold"),
        ("FONTSIZE",  (0,0),(-1,-1), 8.5),
        ("TEXTCOLOR", (0,0),(0,-1),  pal["grey"]),
        ("TEXTCOLOR", (2,0),(2,-1),  pal["grey"]),
        ("BACKGROUND",(0,0),(-1,-1), pal["grey_light"]),
        ("GRID",      (0,0),(-1,-1), 0.4, pal["rule"]),
        ("TOPPADDING",(0,0),(-1,-1), 4),
        ("BOTTOMPADDING",(0,0),(-1,-1), 4),
    ]))
    story.append(pt)

    # Disclaimer banner
    story.append(Spacer(1, 8))
    disc_tbl = Table([[Paragraph(
        "<b>DISCLAIMER:</b> Decision-support tool only. All findings must be reviewed by a qualified physician before clinical action.",
        st["disc"]
    )]], colWidths=[W])
    disc_tbl.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,-1), pal["amber_light"]),
        ("BOX",(0,0),(-1,-1), 0.5, pal["amber"]),
        ("TOPPADDING",(0,0),(-1,-1), 5),
        ("BOTTOMPADDING",(0,0),(-1,-1), 5),
        ("LEFTPADDING",(0,0),(-1,-1), 8),
    ]))
    story.append(disc_tbl)

    # ── SECTION 1: Patient Summary ────────────────────────────────────────
    _section_title(story, "01", "PATIENT SUMMARY", st, pal, "#0284c7")
    n_drugs = len(result.drug_recommendations)
    n_nutri = len(result.nutrition_recommendations)
    n_genes = len(result.gene_summary)
    flags   = [d for d in result.drug_recommendations if d.classification in ("avoid","consider_alternative","use_with_caution")]
    summary = (
        f"Patient {result.patient_name} ({result.patient_age or '—'}, {result.patient_sex}). "
        f"Analysis covered {n_genes} pharmacogene(s), {n_drugs} medication(s), and {n_nutri} nutritional area(s). "
        + (f"{len(flags)} drug(s) flagged for clinical attention." if flags else "No elevated drug risks identified.")
    )
    story.append(Paragraph(summary, st["body"]))

    # Stat row
    stats = [
        [Paragraph(f"<b>{n_genes}</b>", st["h3"]), Paragraph(f"<b>{n_drugs}</b>", st["h3"]), Paragraph(f"<b>{len(flags)}</b>", st["h3"]), Paragraph(f"<b>{n_nutri}</b>", st["h3"])],
        [Paragraph("Genes analysed", st["body_small"]), Paragraph("Drugs assessed", st["body_small"]), Paragraph("Drugs flagged", st["body_small"]), Paragraph("Nutrition areas", st["body_small"])],
    ]
    stat_tbl = Table(stats, colWidths=[W/4]*4)
    stat_tbl.setStyle(TableStyle([
        ("ALIGN",(0,0),(-1,-1),"CENTER"),
        ("BACKGROUND",(0,0),(-1,-1), pal["grey_light"]),
        ("GRID",(0,0),(-1,-1), 0.3, pal["rule"]),
        ("TOPPADDING",(0,0),(-1,-1), 5),
        ("BOTTOMPADDING",(0,0),(-1,-1), 4),
        ("TEXTCOLOR",(2,0),(2,0), pal["amber"] if flags else pal["emerald"]),
    ]))
    story.append(stat_tbl)

    # ── SECTION 2: Metabolizer Status ─────────────────────────────────────
    _section_title(story, "02", "METABOLIZER STATUS EXPLANATION", st, pal, "#7c3aed")
    if result.gene_summary:
        for g in result.gene_summary:
            status = g.metabolizer_status or "Unknown"
            rows = [
                [Paragraph(f"<b>{g.gene}</b>", st["h3"]),         Paragraph(g.phenotype, st["body"])],
                [Paragraph("Metabolizer Class", st["body_small"]), Paragraph(f"<b>{status}</b>", st["body"])],
            ]
            if g.implications:
                imp_text = "<br/>".join(f"• {i}" for i in g.implications)
                rows.append([Paragraph("Drug Implications", st["body_small"]), Paragraph(imp_text, st["body"])])

            tbl = Table(rows, colWidths=[3.5*cm, W-3.5*cm])
            tbl.setStyle(TableStyle([
                ("FONTNAME",(0,0),(-1,-1),"Helvetica"),
                ("BACKGROUND",(0,0),(0,-1), pal["genomic_light"]),
                ("VALIGN",(0,0),(-1,-1),"TOP"),
                ("GRID",(0,0),(-1,-1), 0.3, pal["rule"]),
                ("TOPPADDING",(0,0),(-1,-1), 4),
                ("BOTTOMPADDING",(0,0),(-1,-1), 4),
                ("LEFTPADDING",(0,0),(-1,-1), 6),
            ]))
            story.append(tbl)
            story.append(Spacer(1, 5))
    else:
        story.append(Paragraph("No pharmacogene variants provided. Enter gene data to generate metabolizer classification.", st["body"]))

    # ── SECTION 3: Drug Response Summary ──────────────────────────────────
    _section_title(story, "03", "DRUG RESPONSE SUMMARY", st, pal, "#7c3aed")
    if result.drug_recommendations:
        sorted_drugs = sorted(result.drug_recommendations,
            key=lambda d: {"avoid":0,"consider_alternative":1,"use_with_caution":2,"use_as_directed":3}[d.classification])
        for d in sorted_drugs:
            cfg = DRUG_CLASS_CFG[d.classification]
            bg  = HexColor(cfg["bg"])
            bar = HexColor(cfg["bar"])
            fg  = HexColor(cfg["text"])

            rows = [
                [Paragraph(f"<b>{d.drug}</b>", st["h3"]),
                 Paragraph(f'<font color="{cfg["bar"]}"><b>{cfg["label"]}</b></font>', st["body"])],
                [Paragraph("Gene / Metabolizer", st["body_small"]),
                 Paragraph(f"{d.gene} — {d.metabolizer_status or d.phenotype}", st["body"])],
                [Paragraph("CPIC Level", st["body_small"]),
                 Paragraph(d.cpic_level or "N/A", st["body"])],
                [Paragraph("Response", st["body_small"]),
                 Paragraph(d.recommendation, st["body"])],
            ]
            tbl = Table(rows, colWidths=[3.5*cm, W-3.5*cm])
            tbl.setStyle(TableStyle([
                ("FONTNAME",(0,0),(-1,-1),"Helvetica"),
                ("BACKGROUND",(0,0),(-1,0), bg),
                ("BACKGROUND",(0,0),(0,-1), pal["grey_light"]),
                ("VALIGN",(0,0),(-1,-1),"TOP"),
                ("GRID",(0,0),(-1,-1), 0.3, pal["rule"]),
                ("LINEAFTER",(0,0),(0,-1), 2, bar),
                ("TOPPADDING",(0,0),(-1,-1), 4),
                ("BOTTOMPADDING",(0,0),(-1,-1), 4),
                ("LEFTPADDING",(0,0),(-1,-1), 6),
            ]))
            story.append(tbl)
            story.append(Spacer(1, 5))
    else:
        story.append(Paragraph("No drug interactions identified. Medications may not be in the CPIC knowledge base, or no gene variants were matched.", st["body"]))

    # ── SECTION 4: Adverse Reaction / Dosage Caution ──────────────────────
    _section_title(story, "04", "ADVERSE REACTION / DOSAGE CAUTION SUMMARY", st, pal, "#dc2626")
    risk_drugs = [d for d in result.drug_recommendations if d.classification != "use_as_directed"]
    if risk_drugs:
        for d in risk_drugs:
            cfg = DRUG_CLASS_CFG[d.classification]
            risk_level = {"avoid":"HIGH","consider_alternative":"MODERATE","use_with_caution":"MODERATE"}.get(d.classification,"LOW")
            rows = [
                [Paragraph(f"<b>{d.drug}</b>", st["h3"]),
                 Paragraph(f'Risk: <font color="{cfg["bar"]}"><b>{risk_level}</b></font>', st["body"])],
                [Paragraph("Adverse Risk", st["body_small"]),
                 Paragraph(d.adverse_risk or "Altered drug response expected.", st["body"])],
                [Paragraph("Dosage Action", st["body_small"]),
                 Paragraph(d.dosage_guidance or "Review dosing per CPIC guidelines.", st["body"])],
            ]
            tbl = Table(rows, colWidths=[3.5*cm, W-3.5*cm])
            tbl.setStyle(TableStyle([
                ("FONTNAME",(0,0),(-1,-1),"Helvetica"),
                ("BACKGROUND",(0,0),(-1,0), HexColor(cfg["bg"])),
                ("BACKGROUND",(0,0),(0,-1), pal["grey_light"]),
                ("LINEAFTER",(0,0),(0,-1), 2, HexColor(cfg["bar"])),
                ("VALIGN",(0,0),(-1,-1),"TOP"),
                ("GRID",(0,0),(-1,-1), 0.3, pal["rule"]),
                ("TOPPADDING",(0,0),(-1,-1), 4),
                ("BOTTOMPADDING",(0,0),(-1,-1), 4),
                ("LEFTPADDING",(0,0),(-1,-1), 6),
            ]))
            story.append(tbl)
            story.append(Spacer(1, 5))
    else:
        ok_msg = "No elevated adverse reaction risks identified." if result.drug_recommendations else "No medications assessed."
        ok_tbl = Table([[Paragraph(f"✓  {ok_msg}  Standard dosing applies.", st["body"])]], colWidths=[W])
        ok_tbl.setStyle(TableStyle([
            ("BACKGROUND",(0,0),(-1,-1), pal["emerald_light"]),
            ("BOX",(0,0),(-1,-1), 0.5, pal["emerald"]),
            ("TOPPADDING",(0,0),(-1,-1), 6),
            ("BOTTOMPADDING",(0,0),(-1,-1), 6),
            ("LEFTPADDING",(0,0),(-1,-1), 8),
        ]))
        story.append(ok_tbl)

    # ── SECTION 5: Nutrigenomics Findings ─────────────────────────────────
    _section_title(story, "05", "NUTRIGENOMICS FINDINGS", st, pal, "#059669")
    if result.nutrition_recommendations:
        for n in result.nutrition_recommendations:
            cfg = NUTRI_CLASS_CFG.get(n.classification, NUTRI_CLASS_CFG["monitor"])
            rows = [
                [Paragraph(f"<b>{n.trait}</b>", st["h3"]),
                 Paragraph(f'<font color="{cfg["bar"]}"><b>{cfg["label"]}</b></font>', st["body"])],
                [Paragraph("Gene / rsID", st["body_small"]),
                 Paragraph(f"{n.gene}{' (' + n.rsid + ')' if n.rsid else ''}", st["mono"])],
                [Paragraph("Finding", st["body_small"]),
                 Paragraph(n.recommendation, st["body"])],
            ]
            tbl = Table(rows, colWidths=[3.5*cm, W-3.5*cm])
            tbl.setStyle(TableStyle([
                ("FONTNAME",(0,0),(-1,-1),"Helvetica"),
                ("BACKGROUND",(0,0),(-1,0), HexColor(cfg["bg"])),
                ("BACKGROUND",(0,0),(0,-1), pal["grey_light"]),
                ("LINEAFTER",(0,0),(0,-1), 2, HexColor(cfg["bar"])),
                ("VALIGN",(0,0),(-1,-1),"TOP"),
                ("GRID",(0,0),(-1,-1), 0.3, pal["rule"]),
                ("TOPPADDING",(0,0),(-1,-1), 4),
                ("BOTTOMPADDING",(0,0),(-1,-1), 4),
                ("LEFTPADDING",(0,0),(-1,-1), 6),
            ]))
            story.append(tbl)
            story.append(Spacer(1, 5))
    else:
        story.append(Paragraph("No nutrigenomic data available. Select dietary focus areas and provide relevant gene variants.", st["body"]))

    # ── SECTION 6: Diet / Nutrition Recommendation Summary ────────────────
    _section_title(story, "06", "DIET / NUTRITION RECOMMENDATION SUMMARY", st, pal, "#059669")
    if result.nutrition_recommendations:
        adjust = [n for n in result.nutrition_recommendations if n.classification == "adjust"]
        monitor= [n for n in result.nutrition_recommendations if n.classification == "monitor"]
        optimal= [n for n in result.nutrition_recommendations if n.classification == "optimal"]

        action_n = 1
        def _rec_rows(items, heading, bg_hex):
            rows, n = [], action_n
            if items:
                rows.append([Paragraph(f"<b>{heading}</b>", st["body_small"]), Paragraph("", st["body_small"])])
                for item in items:
                    rows.append([
                        Paragraph(f"  {n}.", st["body_small"]),
                        Paragraph(f"[<b>{item.gene}</b>]  {item.dietary_implication}", st["body"]),
                    ])
                    n += 1
            return rows, n

        rows_a, n1 = _rec_rows(adjust,  "PRIORITY — Adjustment Recommended", "#fef3c7")
        rows_m, n2 = _rec_rows(monitor, "MONITOR — Worth Watching",           "#e0f2fe")
        rows_o, n3 = _rec_rows(optimal, "BASELINE — No Change Required",      "#d1fae5")

        all_rows = rows_a + rows_m + rows_o
        if all_rows:
            tbl = Table(all_rows, colWidths=[1.8*cm, W-1.8*cm])
            tbl.setStyle(TableStyle([
                ("FONTNAME",(0,0),(-1,-1),"Helvetica"),
                ("VALIGN",(0,0),(-1,-1),"TOP"),
                ("GRID",(0,0),(-1,-1), 0.2, pal["rule"]),
                ("TOPPADDING",(0,0),(-1,-1), 3),
                ("BOTTOMPADDING",(0,0),(-1,-1), 3),
                ("LEFTPADDING",(0,0),(-1,-1), 4),
            ]))
            story.append(tbl)
    else:
        story.append(Paragraph("No dietary recommendations available.", st["body"]))

    # ── SECTION 7: Clinical Actions + Disclaimer ──────────────────────────
    _section_title(story, "07", "CLINICAL ACTIONS AND DISCLAIMER", st, pal, "#0284c7")
    action_items = []
    for d in [x for x in result.drug_recommendations if x.classification in ("avoid","consider_alternative","use_with_caution")]:
        action_items.append(f"• {d.drug}: {d.dosage_guidance or 'Review in light of ' + d.gene + ' genotype'}")
    if [n for n in result.nutrition_recommendations if n.classification == "adjust"]:
        action_items.append("• Refer patient to registered dietitian with the nutrition summary above.")
    if action_items:
        story.append(Paragraph("<b>Recommended Physician Actions:</b>", st["body"]))
        for a in action_items:
            story.append(Paragraph(a, st["body"]))
        story.append(Spacer(1, 6))

    story.append(HRFlowable(width="100%", thickness=0.5, color=pal["rule"], spaceAfter=4))
    story.append(Paragraph("<b>DISCLAIMER</b>", st["disc"]))
    story.append(Paragraph(
        "This report is generated by iQnomics as a decision-support tool only. It does not constitute a "
        "prescription, clinical diagnosis, or substitute for clinical judgement. All recommendations must "
        "be reviewed in the context of the patient's complete clinical picture by a qualified clinician. "
        "Data sourced from: CPIC (cpicpgx.org) · PharmGKB (pharmgkb.org) · GWAS Catalog (ebi.ac.uk/gwas) · ClinVar (ncbi.nlm.nih.gov/clinvar).",
        st["disc"]
    ))


# ─────────────────────────────────────────────────────────────────────────────
# Patient PDF
# ─────────────────────────────────────────────────────────────────────────────
def _build_patient(story, result, st, pal):
    from reportlab.platypus import Paragraph, Spacer, Table, TableStyle, HRFlowable
    from reportlab.lib.colors import HexColor
    from reportlab.lib.units import cm

    W = 17.7 * cm
    today = date.today().strftime("%d %B %Y")
    first_name = result.patient_name.split()[0] if result.patient_name else "there"

    # Cover
    story.append(Paragraph("Your Personal Genetic Health Report", st["patient_h1"]))
    story.append(Paragraph(f"Prepared for {result.patient_name} · {today}", st["doc_sub"]))
    story.append(HRFlowable(width="100%", thickness=2, color=pal["brand"], spaceAfter=8))

    # If patient_report text exists (LLM-generated), render it and bail out
    if result.patient_report and len(result.patient_report) > 200:
        for para in result.patient_report.split("\n\n"):
            txt = para.strip()
            if not txt or txt.startswith("=") or txt.startswith("─") or txt.startswith("·"):
                continue
            if txt.isupper() or (len(txt) < 60 and txt.endswith(":")):
                story.append(Paragraph(txt, st["patient_h2"]))
            else:
                story.append(Paragraph(txt.replace("\n", "<br/>"), st["patient_body"]))
                story.append(Spacer(1, 2))
        _patient_disclaimer(story, st, pal, W)
        return

    # ── Template rendering ────────────────────────────────────────────────

    # Section 1 — Greeting
    story.append(Paragraph(f"Hello {first_name},", st["patient_h2"]))
    story.append(Paragraph(
        "Your genetic analysis is complete. This report explains, in plain language, what your genes "
        "tell us about how your body handles certain medicines and foods. Please share this with your doctor "
        "before making any changes. Remember: your genes are a guide, not a fixed outcome.",
        st["patient_body"]
    ))

    # Section 2 — Metabolizer Profile
    story.append(Paragraph("Your Metabolizer Profile", st["patient_h2"]))
    if result.gene_summary:
        rows = []
        for g in result.gene_summary:
            status = g.metabolizer_status or g.phenotype
            rows.append([
                Paragraph(f"<b>{g.gene}</b>", st["body"]),
                Paragraph(f"<b>{status}</b>", st["body"]),
            ])
        tbl = Table(rows, colWidths=[3*cm, W-3*cm])
        tbl.setStyle(TableStyle([
            ("FONTNAME",(0,0),(-1,-1),"Helvetica"),
            ("BACKGROUND",(0,0),(-1,-1), pal["brand_light"]),
            ("GRID",(0,0),(-1,-1), 0.3, pal["rule"]),
            ("TOPPADDING",(0,0),(-1,-1), 4),
            ("BOTTOMPADDING",(0,0),(-1,-1), 4),
            ("LEFTPADDING",(0,0),(-1,-1), 6),
        ]))
        story.append(tbl)
        story.append(Spacer(1, 4))
        story.append(Paragraph(
            "Each gene above controls enzymes that process certain medicines. The status above tells us "
            "whether your enzyme works faster, slower, or normally compared to average.",
            st["patient_note"]
        ))
    else:
        story.append(Paragraph("No gene variants were provided. Add your genetic data to get a metabolizer profile.", st["patient_body"]))

    # Section 3 — Your Medicines
    story.append(Paragraph("Your Medicines and Your Genes", st["patient_h2"]))
    if result.drug_recommendations:
        sorted_drugs = sorted(result.drug_recommendations,
            key=lambda d: {"avoid":0,"consider_alternative":1,"use_with_caution":2,"use_as_directed":3}[d.classification])
        for d in sorted_drugs:
            cfg = DRUG_CLASS_CFG[d.classification]
            status_phrases = {
                "avoid":               "Please discuss this urgently with your doctor",
                "consider_alternative":"Worth asking your doctor about an alternative",
                "use_with_caution":    "Generally usable — your doctor may want to check your dose",
                "use_as_directed":     "Looks genetically suitable for you",
            }
            rows = [
                [Paragraph(f"<b>{d.drug}</b>", st["body"]),
                 Paragraph(f'<font color="{cfg["bar"]}"><b>{status_phrases[d.classification]}</b></font>', st["body"])],
                [Paragraph("What this means:", st["body_small"]),
                 Paragraph(d.recommendation.split(".")[0] + ".", st["patient_body"])],
            ]
            tbl = Table(rows, colWidths=[3.5*cm, W-3.5*cm])
            tbl.setStyle(TableStyle([
                ("FONTNAME",(0,0),(-1,-1),"Helvetica"),
                ("BACKGROUND",(0,0),(-1,0), HexColor(cfg["bg"])),
                ("LINEAFTER",(0,0),(0,-1), 2, HexColor(cfg["bar"])),
                ("VALIGN",(0,0),(-1,-1),"TOP"),
                ("GRID",(0,0),(-1,-1), 0.3, pal["rule"]),
                ("TOPPADDING",(0,0),(-1,-1), 4),
                ("BOTTOMPADDING",(0,0),(-1,-1), 4),
                ("LEFTPADDING",(0,0),(-1,-1), 6),
            ]))
            story.append(tbl)
            story.append(Spacer(1, 4))
    else:
        story.append(Paragraph("No medications were assessed. Add your medications to get personalised medicine-gene insights.", st["patient_body"]))

    # Section 4 — Adverse Reactions
    story.append(Paragraph("Dose Notes and Possible Side Effects", st["patient_h2"]))
    risk_drugs = [d for d in result.drug_recommendations if d.classification != "use_as_directed"]
    if risk_drugs:
        story.append(Paragraph(
            "Your genes suggest the following medicines may behave differently in your body. "
            "This is not an emergency — it is information to discuss with your doctor:",
            st["patient_body"]
        ))
        for d in risk_drugs:
            adverse = (d.adverse_risk or "Altered drug processing is possible.").replace(
                "myelosuppression","bone marrow suppression (a blood condition)").replace(
                "rhabdomyolysis","a rare muscle condition").replace(
                "QTc prolongation","a heart rhythm effect")
            dosage = d.dosage_guidance or "Your doctor may wish to review the dose."
            story.append(Paragraph(f"<b>{d.drug}:</b>  {adverse}  {dosage}  Please discuss with your doctor.", st["patient_body"]))
            story.append(Spacer(1, 3))
    else:
        ok_tbl = Table([[Paragraph(
            "✓  Good news — none of your assessed medicines carry elevated genetic risk. Standard dosing is expected to be appropriate.",
            st["patient_body"]
        )]], colWidths=[W])
        ok_tbl.setStyle(TableStyle([
            ("BACKGROUND",(0,0),(-1,-1), pal["emerald_light"]),
            ("BOX",(0,0),(-1,-1), 0.5, pal["emerald"]),
            ("TOPPADDING",(0,0),(-1,-1), 6),
            ("BOTTOMPADDING",(0,0),(-1,-1), 6),
            ("LEFTPADDING",(0,0),(-1,-1), 8),
        ]))
        story.append(ok_tbl)

    # Section 5 — Diet and Nutrition
    story.append(Paragraph("Your Diet and Nutrition", st["patient_h2"]))
    if result.nutrition_recommendations:
        non_opt = [n for n in result.nutrition_recommendations if n.classification != "optimal"]
        if non_opt:
            for n in non_opt:
                label = {"adjust":"Dietary change recommended","monitor":"Worth being aware of"}.get(n.classification,"")
                story.append(Paragraph(f"<b>{n.trait}</b>  —  {label}", st["body"]))
                story.append(Paragraph(n.recommendation.split(".")[0] + ".", st["patient_body"]))
                story.append(Paragraph(f"Food suggestions: {n.dietary_implication}", st["patient_note"]))
                story.append(Spacer(1, 4))
        opt = [n for n in result.nutrition_recommendations if n.classification == "optimal"]
        if opt:
            story.append(Paragraph("Areas where your genetics look fine:", st["body"]))
            for n in opt:
                story.append(Paragraph(f"  ✓  {n.trait} — No specific changes needed based on your genes.", st["patient_note"]))
    else:
        story.append(Paragraph("No dietary areas were assessed. Select nutrition focus areas to get personalised recommendations.", st["patient_body"]))

    # Section 6 — What To Do Next
    story.append(Paragraph("What To Do Next", st["patient_h2"]))
    avoid_d = [d for d in result.drug_recommendations if d.classification == "avoid"]
    caution_d = [d for d in result.drug_recommendations if d.classification in ("use_with_caution","consider_alternative")]
    adjust_n = [n for n in result.nutrition_recommendations if n.classification == "adjust"]

    steps = []
    if avoid_d:
        steps.append(f"Contact your doctor urgently to discuss: {', '.join(d.drug for d in avoid_d)}.")
    elif caution_d:
        steps.append(f"At your next appointment, discuss: {', '.join(d.drug for d in caution_d)}.")
    else:
        steps.append("Share this report with your doctor at your next appointment.")
    if adjust_n:
        steps.append("Ask your doctor for a dietitian referral to action the nutrition recommendations.")
    steps.append("Do not stop or change any medicine on your own — always speak to your doctor first.")
    steps.append("Keep this report with your medical records for future appointments.")

    for i, s in enumerate(steps, 1):
        story.append(Paragraph(f"  {i}.  {s}", st["patient_body"]))

    story.append(Spacer(1, 8))
    story.append(Paragraph("With care and best wishes,<br/>The iQnomics Team", st["patient_note"]))

    _patient_disclaimer(story, st, pal, W)


def _patient_disclaimer(story, st, pal, W):
    from reportlab.platypus import Spacer, HRFlowable, Table, TableStyle
    story.append(Spacer(1, 12))
    story.append(HRFlowable(width="100%", thickness=0.5, color=pal["rule"], spaceAfter=4))
    story.append(Table([[__import__('reportlab').platypus.Paragraph(
        "This report is for informational and decision-support purposes only. It is not a substitute for "
        "professional medical advice. Always seek guidance from a qualified healthcare professional. "
        "Data: CPIC · PharmGKB · GWAS Catalog · ClinVar.",
        st["disc"]
    )]], colWidths=[W]))

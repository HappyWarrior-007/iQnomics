# iQnomics — Pharmacogenomics & Nutrigenomics MVP

A cloud-ready prototype that converts genomic/genetic data into personalised medication and dietary recommendations, generating professional clinical reports and plain-English patient reports.

## Architecture

```
frontend/          React 18 + TypeScript + TailwindCSS + Vite
backend/           Python 3.11+ FastAPI
```

## Data Sources (all public, no license fees)

| Source | What it provides | How used |
|---|---|---|
| **CPIC API** | Gene-drug guidelines (Level A/B) | Drug interaction lookup, metabolizer classification, dosage guidance |
| **PharmGKB** | Variant-drug annotations, FDA drug labels | Supplementary PGx evidence |
| **GWAS Catalog** | SNP-trait associations (nutrition, diet) | Nutrigenomics trait mapping |
| **ClinVar** | Variant clinical significance | rsID enrichment |

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- (Optional) OpenAI API key — for AI-written reports. Works without one using template reports.

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Mac/Linux

pip install -r requirements.txt

# Create .env from example
copy .env.example .env
# Edit .env and add OPENAI_API_KEY if you have one

python main.py
# API running at http://localhost:8000
# Docs at http://localhost:8000/docs
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# App running at http://localhost:5173
```

## What It Does

1. **Input** — Patient enters/uploads genetic variants (VCF, 23andMe, manual), medications, and selects nutrition focus areas
2. **PGx Analysis** — System matches gene variants + medications against CPIC knowledge base (poor/intermediate/normal/rapid/ultra-rapid metabolizer status)
3. **Nutrigenomics** — Maps SNPs (MTHFR, FTO, APOE, LCT, VDR, CYP1A2, etc.) to dietary implications
4. **ClinVar Enrichment** — Checks rsIDs for additional clinical significance data
5. **Report Generation** — LLM (GPT-4o) or template engine produces:
   - Clinical report: technical, doctor-facing, with CPIC levels and dosage guidance
   - Patient report: plain English, reassuring tone, no jargon
6. **PDF Export** — Both reports downloadable as professional PDFs

## Gene Coverage

### Pharmacogenomics (CPIC Level A/B)
CYP2D6, CYP2C19, CYP2C9, SLCO1B1, TPMT, DPYD, UGT1A1, VKORC1, G6PD, HLA-B

### Nutrigenomics
MTHFR, LCT, FTO, APOE, VDR, CYP1A2, TCF7L2, ALDH2, FADS1, HFE, SLC23A1, MTRR

## API Endpoints

```
POST /api/analyze              Main analysis endpoint
POST /api/parse-genetic-file   Parse VCF/TXT/CSV genetic file
POST /api/generate-pdf         Generate PDF report
GET  /api/health               Health check + data source status
```

## Important Disclaimer

This is a decision-support prototype for research and educational purposes.
It does not constitute medical advice, a prescription, or a clinical diagnosis.
All findings must be reviewed by a qualified physician before any clinical action.

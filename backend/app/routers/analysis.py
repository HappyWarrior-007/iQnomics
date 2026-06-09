from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import Response
import logging

from app.models import AnalysisRequest, AnalysisResult, ParsedGeneticFile, ReportDownloadRequest
from app.services.analysis_service import run_analysis
from app.services.llm_service import parse_genetic_text
from app.services.pdf_service import generate_pdf

router = APIRouter(prefix="/api")
logger = logging.getLogger(__name__)


@router.post("/analyze", response_model=AnalysisResult)
async def analyze(request: AnalysisRequest):
    """
    Main analysis endpoint.
    Takes genetic variants, medications, and diet focus areas.
    Returns pharmacogenomics + nutrigenomics analysis + two reports.
    """
    try:
        result = await run_analysis(request)
        return result
    except Exception as e:
        logger.error(f"Analysis failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@router.post("/parse-genetic-file", response_model=ParsedGeneticFile)
async def parse_genetic_file(file: UploadFile = File(...)):
    """
    Parse a genetic file (VCF, TXT, CSV) and extract gene variants.
    """
    try:
        content = await file.read()
        raw_text = content.decode("utf-8", errors="replace")

        variants_raw = await parse_genetic_text(raw_text)
        from app.models import GeneVariant
        variants = [GeneVariant(**v) for v in variants_raw if v.get("gene")]

        return ParsedGeneticFile(variants=variants, raw_text=raw_text[:5000])
    except Exception as e:
        logger.error(f"File parse failed: {e}", exc_info=True)
        raise HTTPException(status_code=400, detail=f"Could not parse file: {str(e)}")


@router.post("/generate-pdf")
async def generate_pdf_report(request: ReportDownloadRequest):
    """
    Generate a PDF report (clinical or patient-facing).
    Returns PDF bytes.
    """
    try:
        pdf_bytes = generate_pdf(request.result, request.report_type)
        filename = f"{request.result.patient_name.replace(' ', '_')}_{request.report_type}_report.pdf"
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'}
        )
    except Exception as e:
        logger.error(f"PDF generation failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {str(e)}")


@router.get("/health")
async def health():
    """Health check — also confirms public data sources are reachable."""
    import httpx
    sources_status = []

    checks = {
        "CPIC API": "https://api.cpicpgx.org/v1/gene?limit=1",
        "GWAS Catalog": "https://www.ebi.ac.uk/gwas/rest/api/studies?size=1",
        "ClinVar": "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/einfo.fcgi?db=clinvar&retmode=json",
    }

    for name, url in checks.items():
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(url)
                sources_status.append(f"{name}: {'OK' if resp.status_code < 400 else 'ERROR'}")
        except Exception:
            sources_status.append(f"{name}: UNREACHABLE")

    return {
        "status": "ok",
        "sources": sources_status,
    }

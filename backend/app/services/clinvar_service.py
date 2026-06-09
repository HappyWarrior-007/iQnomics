"""
ClinVar Service
Queries NCBI ClinVar via E-utilities API for variant clinical significance.
Public API — free, no key required (though NCBI_API_KEY speeds up rate limits).
"""
import httpx
import logging
from typing import Optional, Dict
from app.config import settings

logger = logging.getLogger(__name__)

EUTILS_BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
_clinvar_cache: Dict[str, Optional[Dict]] = {}


async def get_variant_significance(rsid: str) -> Optional[Dict]:
    """
    Look up a variant's clinical significance from ClinVar by rsID.
    Returns a dict with clinical_significance, condition, and review_status.
    """
    if not rsid or not rsid.startswith("rs"):
        return None

    cache_key = rsid.lower()
    if cache_key in _clinvar_cache:
        return _clinvar_cache[cache_key]

    try:
        params: Dict = {
            "db": "clinvar",
            "term": f"{rsid}[rs]",
            "retmax": "5",
            "retmode": "json",
        }
        if settings.NCBI_API_KEY:
            params["api_key"] = settings.NCBI_API_KEY

        async with httpx.AsyncClient(timeout=10.0) as client:
            # Step 1: search for IDs
            search_resp = await client.get(f"{EUTILS_BASE}/esearch.fcgi", params=params)
            if search_resp.status_code != 200:
                _clinvar_cache[cache_key] = None
                return None

            search_data = search_resp.json()
            ids = search_data.get("esearchresult", {}).get("idlist", [])
            if not ids:
                _clinvar_cache[cache_key] = None
                return None

            # Step 2: fetch summary for first ID
            summary_params: Dict = {
                "db": "clinvar",
                "id": ids[0],
                "retmode": "json",
            }
            if settings.NCBI_API_KEY:
                summary_params["api_key"] = settings.NCBI_API_KEY

            summary_resp = await client.get(f"{EUTILS_BASE}/esummary.fcgi", params=summary_params)
            if summary_resp.status_code != 200:
                _clinvar_cache[cache_key] = None
                return None

            summary_data = summary_resp.json()
            result_dict = summary_data.get("result", {})
            if ids[0] not in result_dict:
                _clinvar_cache[cache_key] = None
                return None

            record = result_dict[ids[0]]
            significance = record.get("clinical_significance", {})
            clinical_sig = significance.get("description", "Unknown") if isinstance(significance, dict) else str(significance)
            
            trait_set = record.get("trait_set", [])
            condition = "Not specified"
            if trait_set and isinstance(trait_set, list) and len(trait_set) > 0:
                condition = trait_set[0].get("trait_name", "Not specified")

            result = {
                "rsid": rsid,
                "clinical_significance": clinical_sig,
                "condition": condition,
                "review_status": record.get("review_status", "Unknown"),
                "variation_name": record.get("title", rsid),
            }
            _clinvar_cache[cache_key] = result
            return result

    except Exception as e:
        logger.debug(f"ClinVar lookup failed for {rsid}: {e}")
        _clinvar_cache[cache_key] = None
        return None

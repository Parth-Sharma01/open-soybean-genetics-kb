import json
import os
import re
import shutil

# Journals that are clearly animal feed, clinical medicine, food processing, or materials/wastewater
EXCLUDED_JOURNAL_PATTERNS = re.compile(
    r"\b("
    r"poultry|animal|animals|meat science|dairy|fish|shellfish|aquaculture|"
    r"clinical|nutrition|nutritional|parenteral|enteral|allergy|immunolog|"
    r"anatomical|toxicon|veterinary|tropical animal|livestock|swine|broiler|"
    r"hazardous materials|wastewater|water research|chemosphere|waste management|"
    r"food chemistry|food research|food microbiology|food control|food hydrocolloids|"
    r"food science|cryobiology|biomaterials|acs applied materials|acs nano|"
    r"carbohydrate polymers|biomacromolecules|biosensors|talanta|spectrochimica"
    r")\b",
    re.I,
)

# Strong plant genetics / genomics / molecular biology / breeding signals
PLANT_GENETICS_POS = re.compile(
    r"\b("
    r"qtl|quantitative trait|gwas|genome-wide association|snp|single nucleotide|"
    r"crispr|cas9|cas12|genome editing|gene editing|knockout|transgenic|"
    r"chromosome|haplotype|allele|locus|loci|linkage map|fine[- ]mapping|"
    r"transcriptom|rna-seq|pangenome|pan-genome|reference genome|t2t|"
    r"gene expression|transcription factor|promoter|methylation|epigenetic|"
    r"breeding|germplasm|cultivar|landrace|wild soybean|glycine soja|"
    r"nodulation|rhizobi|nitrogen fixation|symbiotic|soybean mosaic|cyst nematode|"
    r"phytophthora|rust|fusarium|sclerotinia|drought|salinity|salt stress|"
    r"flowering|photoperiod|maturity|glyma\.|gm[a-z]{2,}\d*"
    r")\b",
    re.I,
)

# Strong animal-feed / clinical / food-processing / adsorption signals in title/abstract
NON_PLANT_NEG = re.compile(
    r"\b("
    r"broiler|laying hen|chicken|piglet|weaned pig|cattle|dairy cow|sheep|goat|"
    r"tilapia|trout|salmon|shrimp|carp|catfish|zebrafish|mice|rat\b|rats\b|patients|"
    r"clinical trial|human serum|gut microbiota of|rumen|silage|fermented soybean meal|"
    r"soybean meal.*diet|dietary soybean|soymilk|tofu|okara|soy sauce|emulsion|"
    r"hydrogel|nanoparticle|adsorption|wastewater|biochar|activated carbon"
    r")\b",
    re.I,
)


def is_soybean_genetics_paper(rec: dict) -> tuple[bool, str]:
    journal = rec.get("journal") or ""
    title = rec.get("title") or ""
    abstract = rec.get("abstract") or ""
    text = f"{title} {abstract}"

    if NON_PLANT_NEG.search(text) and not re.search(r"\b(qtl|gwas|crispr|glyma\.|linkage map|pangenome)\b", text, re.I):
        return False, f"non-plant/animal/food/material topic in title/abstract ({journal})"

    if EXCLUDED_JOURNAL_PATTERNS.search(journal):
        # Only keep if it explicitly has strong plant genetics terms in title
        if not re.search(r"\b(qtl|gwas|crispr|gene|genome|genetics|breeding|soybean mosaic|nematode)\b", title, re.I):
            return False, f"non-plant-genetics journal ({journal})"

    if not PLANT_GENETICS_POS.search(text):
        return False, f"no plant genetics/genomics/breeding signal ({journal})"

    return True, "ok"


def main() -> None:
    with open("data/literature.json", encoding="utf-8") as f:
        recs = json.load(f)

    kept = []
    excluded = []
    for r in recs:
        ok, reason = is_soybean_genetics_paper(r)
        if ok:
            kept.append(r)
        else:
            r_copy = dict(r)
            r_copy["exclusion_reason"] = reason
            excluded.append(r_copy)

    os.makedirs("data/audit", exist_ok=True)
    with open("data/audit/excluded_non_genetics.json", "w", encoding="utf-8") as f:
        json.dump(
            {"reason": "Excluded non-plant-genetics (animal feed, food processing, clinical, materials) papers", "count": len(excluded), "records": excluded},
            f,
            indent=2,
            ensure_ascii=False,
        )

    with open("data/literature.json", "w", encoding="utf-8") as f:
        json.dump(kept, f, indent=2, ensure_ascii=False)
    shutil.copyfile("data/literature.json", "web/src/data/literature.json")

    from collections import Counter
    jc = Counter(r.get("journal") for r in kept)
    print(f"Kept {len(kept)} genuine soybean genetics papers; archived {len(excluded)} non-genetics papers.")
    print(f"Unique journals remaining: {len(jc)}")
    for j, c in jc.most_common(15):
        print(f"  {c:4d} | {j}")


if __name__ == "__main__":
    main()

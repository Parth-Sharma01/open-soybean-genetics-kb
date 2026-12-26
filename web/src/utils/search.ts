import literatureData from '../data/literature.json';
import qtlData from '../data/qtl.json';
import gwasData from '../data/gwas.json';
import { GLOSSARY_TERMS } from '../data/glossary';
import type { GWASRecord, LiteraturePaper, QTLRecord } from '../types';

export const papers = literatureData as LiteraturePaper[];
export const qtls = qtlData as QTLRecord[];
export const gwasList = gwasData as GWASRecord[];

export interface ParsedGeneRecord {
  geneId: string;
  symbol: string | null;
  displayName: string;
  chromosome: string;
  position: number;
  genomeBuild: string;
  traits: string[];
  traitCategories: string[];
  gwasIds: string[];
  overlappingQtlIds: string[];
  dois: string[];
}

export function extractCandidateGenes(): ParsedGeneRecord[] {
  const map = new Map<string, ParsedGeneRecord>();

  for (const g of gwasList) {
    const raw = (g.candidate_genes || '').trim();
    if (!raw) continue;
    // Matches "Glyma.15G049200 (GmSWEET10a)" or "Glyma.20G085100"
    const match = raw.match(/^([^\s(]+)(?:\s*\(([^)]+)\))?/);
    const geneId = match ? match[1] : raw;
    const symbol = match?.[2] ?? null;

    const overlappingQtls = qtls
      .filter(
        (q) =>
          q.chromosome === g.chromosome &&
          q.start_pos !== null &&
          q.end_pos !== null &&
          g.position !== null &&
          g.position >= q.start_pos &&
          g.position <= q.end_pos &&
          q.genome_build === g.genome_build,
      )
      .map((q) => q.qtl_id);

    const existing = map.get(geneId);
    if (existing) {
      if (!existing.traits.includes(g.trait)) existing.traits.push(g.trait);
      if (!existing.traitCategories.includes(g.trait_category))
        existing.traitCategories.push(g.trait_category);
      if (!existing.gwasIds.includes(g.gwas_id)) existing.gwasIds.push(g.gwas_id);
      if (g.doi && !existing.dois.includes(g.doi)) existing.dois.push(g.doi);
      for (const qId of overlappingQtls) {
        if (!existing.overlappingQtlIds.includes(qId)) existing.overlappingQtlIds.push(qId);
      }
    } else {
      map.set(geneId, {
        geneId,
        symbol,
        displayName: symbol ? `${geneId} (${symbol})` : geneId,
        chromosome: g.chromosome,
        position: g.position ?? 0,
        genomeBuild: g.genome_build,
        traits: [g.trait],
        traitCategories: [g.trait_category],
        gwasIds: [g.gwas_id],
        overlappingQtlIds: overlappingQtls,
        dois: g.doi ? [g.doi] : [],
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => a.chromosome.localeCompare(b.chromosome));
}

export const candidateGenes = extractCandidateGenes();

export interface TraitSummary {
  name: string;
  category: string;
  qtlRecords: QTLRecord[];
  gwasRecords: GWASRecord[];
  relatedPapers: LiteraturePaper[];
  chromosomes: string[];
  genes: string[];
  description: string;
}

const TRAIT_DESCRIPTIONS: Record<string, string> = {
  'Seed Quality':
    'Seed composition and physical traits including protein, oil, isoflavone content, and seed coat color—central to soybean nutrition and industrial value.',
  Yield:
    'Complex quantitative traits governing final grain productivity, including seed yield, pods per plant, and 100-seed weight.',
  'Disease Resistance':
    'Genetic resistance against major soybean pathogens such as soybean cyst nematode (SCN) and Asian soybean rust.',
  'Abiotic Stress':
    'Tolerance to environmental challenges including drought, salinity, and iron deficiency chlorosis (IDC).',
  Phenology:
    'Developmental timing traits such as flowering time (R1) and maturity (R8) that determine regional adaptation.',
  'Plant Architecture':
    'Structural traits including plant height and pod shattering that influence lodging resistance, harvestability, and yield stability.',
};

export function getTraitCategories(): string[] {
  return Array.from(
    new Set([...qtls.map((q) => q.trait_category), ...gwasList.map((g) => g.trait_category)]),
  ).sort();
}

export function getTraitSummaries(): TraitSummary[] {
  const categories = getTraitCategories();
  return categories.map((cat) => {
    const qtlRecords = qtls.filter((q) => q.trait_category === cat);
    const gwasRecords = gwasList.filter((g) => g.trait_category === cat);

    const keywords: Record<string, string[]> = {
      'Seed Quality': ['protein', 'oil', 'seed quality', 'isoflavone', 'seed coat', 'composition'],
      Yield: ['yield', 'seed weight', 'pod', 'grain', 'productivity'],
      'Disease Resistance': ['disease', 'nematode', 'rust', 'resistance', 'pathogen', 'scn'],
      'Abiotic Stress': ['drought', 'salt', 'salinity', 'stress', 'heat', 'chlorosis', 'tolerance'],
      Phenology: ['flowering', 'maturity', 'photoperiod', 'phenology'],
      'Plant Architecture': ['height', 'shattering', 'architecture', 'stem', 'branch'],
    };
    const kws = keywords[cat] || [cat.toLowerCase()];

    const relatedPapers = papers.filter((p) => {
      const hay = `${p.title} ${p.abstract} ${p.topics.join(' ')}`.toLowerCase();
      return kws.some((kw) => hay.includes(kw));
    });

    const chromosomes = Array.from(
      new Set([...qtlRecords.map((q) => q.chromosome), ...gwasRecords.map((g) => g.chromosome)]),
    ).sort();

    const genes = Array.from(
      new Set(gwasRecords.map((g) => g.candidate_genes).filter((x): x is string => Boolean(x))),
    );

    return {
      name: cat,
      category: cat,
      qtlRecords,
      gwasRecords,
      relatedPapers,
      chromosomes,
      genes,
      description:
        TRAIT_DESCRIPTIONS[cat] ||
        `Compiled soybean genetics records categorized under ${cat}.`,
    };
  });
}

export function findRelatedPapersForTrait(traitText: string, limit = 4): LiteraturePaper[] {
  const tokens = traitText
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 4 && !['seed', 'content', 'index', 'time', 'tolerance'].includes(t));
  if (tokens.length === 0) {
    const fallback = traitText.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
    tokens.push(...fallback);
  }
  return papers
    .filter((p) => {
      const hay = `${p.title} ${p.abstract} ${p.topics.join(' ')}`.toLowerCase();
      return tokens.some((tok) => hay.includes(tok));
    })
    .slice(0, limit);
}

export function getOverlapStatus(q: QTLRecord, g: GWASRecord): 'exact' | 'regional' | 'build-mismatch' | 'none' {
  if (q.chromosome !== g.chromosome) return 'none';
  if (q.start_pos === null || q.end_pos === null || g.position === null) return 'none';
  if (q.genome_build !== g.genome_build) {
    const inside = g.position >= q.start_pos && g.position <= q.end_pos;
    return inside ? 'build-mismatch' : 'none';
  }
  if (g.position >= q.start_pos && g.position <= q.end_pos) return 'exact';
  const dist = Math.min(Math.abs(g.position - q.start_pos), Math.abs(g.position - q.end_pos));
  if (dist <= 5_000_000) return 'regional';
  return 'none';
}

export interface AssistantReply {
  sourceType: 'database' | 'educational' | 'mixed';
  text: string;
  links: { label: string; to: string; meta?: string }[];
}

export function answerSoyGeneQuery(
  rawQuery: string,
  context?: { route: string; selectedChr?: string; activePaperTitle?: string },
): AssistantReply {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return {
      sourceType: 'educational',
      text: 'Ask me about a soybean term (like GWAS, QTL, LOD, MAF), a chromosome (e.g., Gm20), a trait (e.g., drought, protein, oil), or a specific paper in the archive.',
      links: [],
    };
  }

  // Chromosome check
  const chrMatch = q.match(/\bgm(0[1-9]|1[0-9]|20)\b/i);
  if (chrMatch) {
    const chr = `Gm${chrMatch[1]}`;
    const cQtls = qtls.filter((x) => x.chromosome === chr);
    const cGwas = gwasList.filter((x) => x.chromosome === chr);
    const links = [
      ...cQtls.map((x) => ({ label: `QTL ${x.qtl_id}: ${x.trait}`, to: '/qtl', meta: `LOD ${x.lod_score}` })),
      ...cGwas.map((x) => ({ label: `GWAS ${x.gwas_id}: ${x.trait}`, to: '/gwas', meta: `-log10(p) ${x.minus_log10_p}` })),
      { label: `Open ${chr} in Genome Explorer`, to: `/genome?chr=${chr}` },
    ];
    return {
      sourceType: 'database',
      text: `Database lookup for chromosome ${chr}: found ${cQtls.length} QTL record(s) and ${cGwas.length} GWAS locus/loci in the local dataset.`,
      links,
    };
  }

  // Check if user asks about a QTL ID or LOD score
  const qtlMatch = qtls.find((item) => q.includes(item.qtl_id.toLowerCase()));
  if (qtlMatch) {
    return {
      sourceType: 'database',
      text: `${qtlMatch.qtl_id} is a ${qtlMatch.trait} QTL on ${qtlMatch.chromosome} (${qtlMatch.start_pos?.toLocaleString()}–${qtlMatch.end_pos?.toLocaleString()} bp, ${qtlMatch.genome_build}). It has a LOD score of ${qtlMatch.lod_score} and explains ${qtlMatch.r2_percent}% of phenotypic variance (R²) in a ${qtlMatch.population} population (${qtlMatch.parents}).`,
      links: [
        { label: `View ${qtlMatch.qtl_id} in QTL Catalogue`, to: '/qtl' },
        { label: `Explore ${qtlMatch.chromosome} in Genome Explorer`, to: `/genome?chr=${qtlMatch.chromosome}` },
      ],
    };
  }

  // Check GWAS ID
  const gwasMatch = gwasList.find(
    (item) => q.includes(item.gwas_id.toLowerCase()) || q.includes(item.snp_id.toLowerCase()),
  );
  if (gwasMatch) {
    return {
      sourceType: 'database',
      text: `${gwasMatch.gwas_id} (SNP ${gwasMatch.snp_id}) is linked to ${gwasMatch.trait} on ${gwasMatch.chromosome} at ${gwasMatch.position !== null ? `${gwasMatch.position.toLocaleString()} bp` : 'Not reported'} (${gwasMatch.genome_build}). Its significance is -log₁₀(p) = ${gwasMatch.minus_log10_p ?? 'Not reported'} (p = ${gwasMatch.p_value ?? 'Not reported'}) with MAF = ${gwasMatch.maf ?? 'Not reported'} and reported candidate gene ${gwasMatch.candidate_genes || 'Not reported'}.`,
      links: [
        { label: `View ${gwasMatch.gwas_id} in GWAS Catalogue`, to: '/gwas' },
        { label: 'Open Candidate Gene Explorer', to: '/genes' },
      ],
    };
  }

  // Glossary explanation
  const matchedTerm = GLOSSARY_TERMS.find(
    (t) =>
      q === t.term.toLowerCase() ||
      q.includes(`what is ${t.term.toLowerCase()}`) ||
      q.includes(`explain ${t.term.toLowerCase()}`) ||
      q.includes(`what are ${t.term.toLowerCase()}`),
  );
  if (matchedTerm) {
    return {
      sourceType: 'educational',
      text: `${matchedTerm.term}${matchedTerm.fullName ? ` (${matchedTerm.fullName})` : ''}: ${matchedTerm.simple} Example: ${matchedTerm.example}${matchedTerm.formula ? ` Formula: ${matchedTerm.formula}` : ''}`,
      links: [
        { label: 'Open Scientific Glossary', to: '/glossary' },
        { label: 'Explore Related Lessons in Learning Hub', to: '/learning' },
      ],
    };
  }

  // General keyword search across papers, QTL, GWAS
  const keywords = q
    .replace(/(find|papers|related|to|about|show|me|what|is|are|the|in|for|explain|tell)/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  if (keywords.length > 0) {
    const pHits = papers.filter((p) => {
      const hay = `${p.title} ${p.abstract} ${p.topics.join(' ')} ${p.journal}`.toLowerCase();
      return keywords.some((k) => hay.includes(k));
    });
    const qHits = qtls.filter((x) => {
      const hay = `${x.qtl_id} ${x.trait} ${x.trait_category} ${x.chromosome} ${x.flanking_markers}`.toLowerCase();
      return keywords.some((k) => hay.includes(k));
    });
    const gHits = gwasList.filter((x) => {
      const hay = `${x.gwas_id} ${x.snp_id} ${x.trait} ${x.trait_category} ${x.chromosome} ${x.candidate_genes}`.toLowerCase();
      return keywords.some((k) => hay.includes(k));
    });

    if (pHits.length || qHits.length || gHits.length) {
      const links = [
        ...pHits.slice(0, 3).map((p) => ({ label: p.title, to: `/literature/${encodeURIComponent(p.id)}`, meta: `${p.journal} · ${p.year ?? 'n.d.'}` })),
        ...qHits.slice(0, 2).map((x) => ({ label: `QTL ${x.qtl_id}: ${x.trait}`, to: '/qtl', meta: `${x.chromosome} · LOD ${x.lod_score}` })),
        ...gHits.slice(0, 2).map((x) => ({ label: `GWAS ${x.gwas_id}: ${x.trait}`, to: '/gwas', meta: `${x.chromosome} · -log10(p) ${x.minus_log10_p}` })),
      ];
      return {
        sourceType: 'database',
        text: `Found ${pHits.length} paper(s), ${qHits.length} QTL record(s), and ${gHits.length} GWAS locus/loci matching "${keywords.join(', ')}" in the local database.`,
        links,
      };
    }
  }

  // Fallback mentioning current context
  if (q.includes('major') && q.includes('chromosome')) {
    return {
      sourceType: 'mixed',
      text: `Soybean (Glycine max) has 20 chromosome pairs (Gm01–Gm20, 2n = 40). In our local dataset, QTLs and GWAS loci span chromosomes including Gm18 (SCN resistance), Gm20 (seed protein), Gm15 (seed oil), Gm10/Gm19 (flowering & maturity), and Gm03/Gm06/Gm07 (stress tolerance).`,
      links: [{ label: 'Open Genome Explorer', to: '/genome' }],
    };
  }

  if (q.includes('compare')) {
    return {
      sourceType: 'educational',
      text: 'You can compare two or more QTL records, GWAS loci, or research papers side-by-side in the Research Comparison Tool. Remember that exact overlap requires matching chromosome AND genome build.',
      links: [{ label: 'Open Comparison Tool', to: '/compare' }],
    };
  }

  return {
    sourceType: 'educational',
    text: `I'm running on local rule-based search over the ${papers.length} papers, ${qtls.length} QTLs, ${gwasList.length} GWAS loci, and ${GLOSSARY_TERMS.length} glossary terms${context?.activePaperTitle ? ` (currently viewing "${context.activePaperTitle}")` : ''}. Try asking "What is GWAS?", "Explain LOD", "Show Gm20", or "Find drought papers".`,
    links: [
      { label: 'Browse Scientific Glossary', to: '/glossary' },
      { label: 'Visit Learning Hub', to: '/learning' },
    ],
  };
}

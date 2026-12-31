import type { LiteraturePaper } from '../types';

export const GLOSSARY_DEFINITIONS: Record<string, { full: string; desc: string }> = {
  QTL: {
    full: 'Quantitative Trait Locus',
    desc: 'A chromosome region linked to a measurable trait like seed weight, protein, or yield.',
  },
  GWAS: {
    full: 'Genome-Wide Association Study',
    desc: 'Scanning thousands of DNA markers across diverse soybean varieties to link SNPs with traits.',
  },
  SNP: {
    full: 'Single Nucleotide Polymorphism',
    desc: 'A single-letter DNA difference (e.g., A vs. G) used as a genetic marker.',
  },
  CRISPR: {
    full: 'CRISPR-Cas9 Gene Editing',
    desc: 'A precision tool that edits a targeted soybean gene to test or improve a trait.',
  },
  pangenome: {
    full: 'Soybean Pangenome',
    desc: 'The complete gene set across many wild and cultivated soybeans beyond one reference genome.',
  },
  haplotype: {
    full: 'Haplotype',
    desc: 'A group of nearby DNA variants inherited together on the same chromosome.',
  },
  'RNA-seq': {
    full: 'RNA Sequencing (Transcriptomics)',
    desc: 'Measures which soybean genes are turned on or off under specific conditions or tissues.',
  },
  LOD: {
    full: 'Logarithm of Odds (LOD Score)',
    desc: 'Statistical score measuring how strongly a chromosome region is linked to a trait (usually ≥ 3.0).',
  },
};

export function extractObjectiveAndFinding(abstract: string | null | undefined): {
  objective: string | null;
  finding: string | null;
} {
  if (!abstract || abstract.trim().length < 60) {
    return { objective: null, finding: null };
  }
  const sentences = abstract
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25);

  if (sentences.length < 2) {
    return { objective: null, finding: null };
  }

  const objective =
    sentences.find((s) =>
      /\b(aim|objective|investigate|explore|elucidate|understand|evaluate|identify|characterize|here we)\b/i.test(s),
    ) || sentences[0];

  const findingCandidates = sentences.filter((s) => s !== objective);
  const finding =
    [...findingCandidates]
      .reverse()
      .find((s) =>
        /\b(demonstrate|reveal|showed|indicated|suggested|conclude|found that|provide[sd]? insights|facilitate|confirm|establish)\b/i.test(
          s,
        ),
      ) || findingCandidates[findingCandidates.length - 1] || null;

  return { objective, finding };
}

export function detectGlossaryTerms(text: string): string[] {
  const found: string[] = [];
  for (const key of Object.keys(GLOSSARY_DEFINITIONS)) {
    const pat = new RegExp(`\\b${key.replace('-', '[- ]?')}\\b`, 'i');
    if (pat.test(text)) found.push(key);
  }
  return found;
}

export function getRelatedPapers(
  active: LiteraturePaper,
  allPapers: LiteraturePaper[],
  limit = 3,
): LiteraturePaper[] {
  const activeTopics = new Set(active.topics);
  const activeKws = new Set((active.keywords || []).map((k) => k.toLowerCase()));
  const scored: { paper: LiteraturePaper; score: number }[] = [];

  for (const p of allPapers) {
    if (p.id === active.id) continue;
    let score = 0;
    for (const t of p.topics) {
      if (activeTopics.has(t)) score += 2;
    }
    for (const k of p.keywords || []) {
      if (activeKws.has(k.toLowerCase())) score += 3;
    }
    if (score > 0) scored.push({ paper: p, score });
  }

  return scored
    .sort((a, b) => b.score - a.score || (b.paper.year ?? 0) - (a.paper.year ?? 0))
    .slice(0, limit)
    .map((x) => x.paper);
}

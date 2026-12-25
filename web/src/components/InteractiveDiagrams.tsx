import { useState } from 'react';
import type { DiagramId } from '../data/learning';

interface NodeInfo {
  id: string;
  label: string;
  detail: string;
}

const DIAGRAM_NOTES: Record<DiagramId, { title: string; subtitle: string; nodes: NodeInfo[] }> = {
  'dna-structure': {
    title: 'DNA Double Helix Structure',
    subtitle: 'Click a component to learn how genetic information is encoded.',
    nodes: [
      { id: 'backbone', label: 'Sugar-Phosphate Backbone', detail: 'Forms the structural outer rails holding complementary DNA strands together.' },
      { id: 'at', label: 'A–T Base Pair', detail: 'Adenine pairs with Thymine via 2 hydrogen bonds.' },
      { id: 'cg', label: 'C–G Base Pair', detail: 'Cytosine pairs with Guanine via 3 hydrogen bonds.' },
    ],
  },
  'chromosome-org': {
    title: 'Soybean Chromosome Organization (2n = 40)',
    subtitle: 'Click a level to trace DNA from cell nucleus to trait-linked gene.',
    nodes: [
      { id: 'chr', label: 'Chromosome (Gm01–Gm20)', detail: 'Soybean organizes its nuclear genome into 20 homologous pairs labeled Gm01–Gm20.' },
      { id: 'locus', label: 'Genomic Locus', detail: 'A specific physical address on a chromosome (e.g., Gm20: 31.87 Mb) carrying a gene or marker.' },
      { id: 'allele', label: 'Allele / Variant', detail: 'Alternative DNA states at a locus that can alter protein function or expression.' },
      { id: 'trait', label: 'Observable Phenotype', detail: 'Measurable plant traits like seed protein %, oil %, flowering time, or SCN resistance.' },
    ],
  },
  'snp-variation': {
    title: 'Single Nucleotide Polymorphism (SNP)',
    subtitle: 'Click a plant line to inspect the single-letter DNA difference.',
    nodes: [
      { id: 'ref', label: 'Reference Allele (A)', detail: 'Line A carries nucleotide A at coordinate Gm20_31874512.' },
      { id: 'alt', label: 'Alternate Allele (G)', detail: 'Line B carries nucleotide G at the same coordinate—a single-letter SNP difference.' },
      { id: 'maf', label: 'Minor Allele Frequency', detail: 'How common the less frequent base (A or G) is across the entire association panel.' },
    ],
  },
  'qtl-workflow': {
    title: 'QTL Mapping Workflow',
    subtitle: 'Click each step from experimental cross to breeding marker.',
    nodes: [
      { id: 'cross', label: '1. Parental Cross', detail: 'Cross two contrasting parents (e.g., Williams 82 × PI 468916).' },
      { id: 'pop', label: '2. Mapping Population', detail: 'Develop segregating progeny such as F2:3 families, RILs, or NAM lines.' },
      { id: 'scan', label: '3. Linkage Scan (LOD)', detail: 'Test markers across chromosomes; peaks above ~3.0 indicate significant QTL linkage.' },
      { id: 'var', label: '4. Interval & R²', detail: 'Identify flanking markers and estimate percentage of trait variance explained (R²).' },
    ],
  },
  'gwas-workflow': {
    title: 'GWAS Association Workflow',
    subtitle: 'Click each step from diverse panel to candidate gene prioritization.',
    nodes: [
      { id: 'panel', label: '1. Diverse Panel', detail: 'Assemble hundreds to thousands of diverse soybean accessions.' },
      { id: 'snp', label: '2. Genome-Wide SNPs', detail: 'Genotype dense SNPs across Gm01–Gm20 and filter rare/low-quality sites by MAF.' },
      { id: 'manhattan', label: '3. Manhattan Plot', detail: 'Plot -log₁₀(p) per SNP; tall peaks highlight significant trait associations.' },
      { id: 'cand', label: '4. Candidate Genes', detail: 'Inspect annotated genes within linkage disequilibrium (LD) of each significant SNP.' },
    ],
  },
  'gene-to-trait': {
    title: 'Gene → Trait Evidence Chain',
    subtitle: 'Click a layer to understand how bioinformatics connects evidence transparently.',
    nodes: [
      { id: 'gene', label: 'Gene (e.g. GmSWEET10a)', detail: 'Reported candidate gene ID linked to a genomic position and genome build.' },
      { id: 'gwas', label: 'GWAS / QTL Evidence', detail: 'Statistical locus evidence (p-value, LOD, R²) tied to the exact chromosome build.' },
      { id: 'paper', label: 'Source Publication', detail: 'Original DOI and peer-reviewed study documenting experimental conditions.' },
      { id: 'trait', label: 'Soybean Trait', detail: 'Phenotypic outcome such as seed oil content, protein %, or disease resistance.' },
    ],
  },
};

export function InteractiveDiagram({ diagramId }: { diagramId: DiagramId }) {
  const cfg = DIAGRAM_NOTES[diagramId];
  const [selectedId, setSelectedId] = useState<string>(cfg.nodes[0].id);
  const activeNode = cfg.nodes.find((n) => n.id === selectedId) ?? cfg.nodes[0];

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
      <div className="mb-4">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
          Interactive Diagram
        </p>
        <h4 className="mt-0.5 text-base font-bold text-[var(--text-primary)]">{cfg.title}</h4>
        <p className="text-xs text-[var(--text-muted)]">{cfg.subtitle}</p>
      </div>

      {/* Clickable visual nodes */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {cfg.nodes.map((node, idx) => {
          const active = node.id === selectedId;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedId(node.id)}
              className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                active
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-xs'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--accent)]/60'
              }`}
            >
              <span className="font-mono text-[10px] text-[var(--accent)]">0{idx + 1}</span>
              <p className="mt-1 text-xs font-bold text-[var(--text-primary)]">{node.label}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-[var(--accent)]/30 bg-[var(--bg-card)] p-4">
        <p className="text-xs font-bold text-[var(--accent)]">{activeNode.label}</p>
        <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">{activeNode.detail}</p>
      </div>
    </div>
  );
}

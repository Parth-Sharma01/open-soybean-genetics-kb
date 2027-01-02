import { ExternalLink, GitBranch, Layers } from 'lucide-react';

const SOYQTLDB_URL = 'https://soybeanqtldb.org/';

const SOYQTLDB_MODULES = [
  {
    title: 'Search QTL & GWAS Loci',
    desc: 'Filter all 7,674 QTL and 8,987 GWAS associations by trait, chromosome, PVE, genomic region, or Glyma gene ID.',
    path: 'search',
  },
  {
    title: 'Genome Map (Circos & Ideogram)',
    desc: 'Interactive whole-genome distribution across all 20 soybean chromosomes (Wm82.a4).',
    path: 'map',
  },
  {
    title: 'Manhattan Plot',
    desc: 'Explore 8,987 GWAS associations with adjustable significance thresholds.',
    path: 'manhattan',
  },
  {
    title: 'Meta-QTL (457)',
    desc: 'Consensus genomic intervals derived across independent mapping studies.',
    path: 'data/metaqtl',
  },
  {
    title: 'QTL Hotspots (49)',
    desc: 'Permutation-tested 1-Mb chromosomal windows enriched across studies.',
    path: 'hotspots',
  },
  {
    title: 'Gene Expression Atlas',
    desc: '29-tissue Wm82.a4 expression ranking of candidate genes inside QTL intervals.',
    path: 'expression',
  },
  {
    title: 'Cloned Genes (269)',
    desc: 'Soybean genes with established, functionally validated roles.',
    path: 'data/cloned-genes',
  },
  {
    title: 'Assembly Converter',
    desc: 'Convert genomic coordinates across Wm82.a1, Wm82.a2, Wm82.a4, and ZH13.',
    path: 'convert',
  },
  {
    title: 'Downloads & Source Data',
    desc: 'Download full CSV/JSON tables (qtl.csv, metaqtl.csv, hotspots.csv, publications.csv).',
    path: 'downloads',
  },
];

export function SoyQtlDbPortalSection() {
  return (
    <div className="space-y-4">
      <section className="panel-card botanical-bg overflow-hidden rounded-2xl px-6 py-8 sm:px-9">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--botanical)]">
              <GitBranch className="h-3.5 w-3.5" />
              Official Lohani Lab QTL &amp; GWAS Database
            </p>
            <h2 className="font-serif-heading mt-1.5 text-3xl font-bold text-[var(--text-primary)] sm:text-[2.2rem]">
              SoybeanQTLdb v1.0
            </h2>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
              All curated soybean QTL, GWAS, meta-QTL, hotspot, and cloned-gene data lives on Dr. Neeta Lohani&apos;s dedicated lab platform rather than being duplicated here. Use the links below to open SoybeanQTLdb or jump straight to any analysis module.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href={SOYQTLDB_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--forest)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--forest-hover)]"
              >
                Open SoybeanQTLdb v1.0
                <ExternalLink className="h-4 w-4" />
              </a>
              <a
                href={SOYQTLDB_URL}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs text-[var(--botanical)] hover:underline"
              >
                soybeanqtldb.org ↗
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div
              className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] backdrop-blur-md"
              style={{ backgroundColor: 'var(--stat-glass)' }}
            >
              <div className="px-3 py-3.5 text-center">
                <div className="font-serif-heading lining-tabular text-2xl font-bold text-[#17452B] dark:text-[#7ed4a0]">16,661</div>
                <div className="text-[11px] text-[var(--text-secondary)]">QTL &amp; GWAS Loci</div>
              </div>
              <div className="px-3 py-3.5 text-center">
                <div className="font-serif-heading lining-tabular text-2xl font-bold text-[#17452B] dark:text-[#7ed4a0]">457</div>
                <div className="text-[11px] text-[var(--text-secondary)]">Meta-QTL</div>
              </div>
              <div className="px-3 py-3.5 text-center">
                <div className="font-serif-heading lining-tabular text-2xl font-bold text-[#17452B] dark:text-[#7ed4a0]">269</div>
                <div className="text-[11px] text-[var(--text-secondary)]">Cloned Genes</div>
              </div>
              <div className="px-3 py-3.5 text-center">
                <div className="font-serif-heading lining-tabular text-2xl font-bold text-[#17452B] dark:text-[#7ed4a0]">1,888</div>
                <div className="text-[11px] text-[var(--text-secondary)]">Linked Studies</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="panel-card rounded-2xl p-6 sm:p-7">
        <div className="mb-4 flex items-center gap-2">
          <Layers className="h-4 w-4 text-[var(--botanical)]" />
          <h3 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
            Direct Links to SoybeanQTLdb Modules
          </h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SOYQTLDB_MODULES.map((m) => (
            <a
              key={m.path}
              href={`${SOYQTLDB_URL}${m.path}`}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--botanical)] hover:bg-[var(--surface-soft)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--forest)]">
                    {m.title}
                  </h4>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--botanical)]" />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{m.desc}</p>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

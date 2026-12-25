import { Download, FileJson, FileSpreadsheet, FileText } from 'lucide-react';
import { gwasList, papers, qtls } from '../utils/search';
import { downloadCsv, downloadJson, downloadTextFile, toBibtex } from '../utils/citations';

export function DownloadsPage() {
  const exportAllBibtex = () => {
    const content = papers.map(toBibtex).join('\n\n');
    downloadTextFile('soybean_literature_archive.bib', content, 'application/x-bibtex;charset=utf-8;');
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          Open Data Exports
        </p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Download Centre</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Download curated datasets directly in CSV, JSON, or BibTeX formats for reproducible analysis and citation management.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <DatasetCard
          icon={<FileText className="h-5 w-5" />}
          title="Literature Archive"
          count={`${papers.length} records`}
          version="v1.0"
          updated="December 2026"
          desc="OpenAlex-sourced soybean molecular biology, population genetics, QTL, and GWAS papers with abstracts, DOIs, and topics."
          actions={[
            { label: 'CSV', onClick: () => downloadCsv('soybean_literature.csv', papers as unknown as Record<string, unknown>[]) },
            { label: 'JSON', onClick: () => downloadJson('soybean_literature.json', papers) },
            { label: 'BibTeX', onClick: exportAllBibtex },
          ]}
        />

        <DatasetCard
          icon={<FileSpreadsheet className="h-5 w-5" />}
          title="QTL Catalogue"
          count={`${qtls.length} records`}
          version="v1.0"
          updated="December 2026"
          desc="Validated soybean QTL intervals with chromosome (Gm01–Gm20), flanking markers, LOD scores, R², populations, and DOIs."
          actions={[
            { label: 'CSV', onClick: () => downloadCsv('soybean_qtl.csv', qtls as unknown as Record<string, unknown>[]) },
            { label: 'JSON', onClick: () => downloadJson('soybean_qtl.json', qtls) },
          ]}
        />

        <DatasetCard
          icon={<FileJson className="h-5 w-5" />}
          title="GWAS Catalogue"
          count={`${gwasList.length} records`}
          version="v1.0"
          updated="December 2026"
          desc="Validated GWAS SNP associations with physical positions, p-values, -log₁₀(p), MAF, effect sizes, candidate genes, and DOIs."
          actions={[
            { label: 'CSV', onClick: () => downloadCsv('soybean_gwas.csv', gwasList as unknown as Record<string, unknown>[]) },
            { label: 'JSON', onClick: () => downloadJson('soybean_gwas.json', gwasList) },
          ]}
        />
      </div>

      <section className="surface-card mt-8 rounded-2xl p-6">
        <h2 className="text-lg font-bold">How to Reuse &amp; Cite These Datasets</h2>
        <div className="mt-4 grid gap-6 text-sm leading-relaxed text-[var(--text-secondary)] md:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Recommended Citation
            </h3>
            <p className="mt-2 rounded-xl bg-[var(--bg-elevated)] p-3.5 font-mono text-xs text-[var(--text-primary)]">
              Sharma, P., &amp; Lohani, N. (2026). Open Soybean Genetics Knowledge Base (v1.0): Glycine max Literature Archive, QTL Catalogue &amp; GWAS Catalogue. Thapar Institute of Engineering &amp; Technology.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Data Licence &amp; Attribution
            </h3>
            <p className="mt-2">
              Individual scientific publications, DOIs, and abstracts remain subject to their original publisher licences. Please always cite the primary DOI linked on each QTL, GWAS, or paper record when reusing specific findings.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function DatasetCard({
  icon,
  title,
  count,
  version,
  updated,
  desc,
  actions,
}: {
  icon: React.ReactNode;
  title: string;
  count: string;
  version: string;
  updated: string;
  desc: string;
  actions: { label: string; onClick: () => void }[];
}) {
  return (
    <div className="surface-card flex flex-col rounded-2xl p-6">
      <div className="flex items-start justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
          {icon}
        </span>
        <span className="rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
          {version}
        </span>
      </div>
      <h2 className="mt-4 text-lg font-bold">{title}</h2>
      <p className="mt-0.5 font-mono text-xs text-[var(--accent)]">
        {count} · Updated {updated}
      </p>
      <p className="mt-2.5 flex-1 text-xs leading-relaxed text-[var(--text-secondary)]">{desc}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={a.onClick}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}

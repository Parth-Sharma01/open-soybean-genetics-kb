import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Info, Search } from 'lucide-react';
import { candidateGenes } from '../utils/search';
import { formatBp } from '../utils/citations';

export function GeneExplorerPage() {
  const [query, setQuery] = useState('');
  const [selectedGeneId, setSelectedGeneId] = useState<string>(candidateGenes[0]?.geneId ?? '');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return candidateGenes;
    return candidateGenes.filter((g) =>
      `${g.geneId} ${g.symbol ?? ''} ${g.chromosome} ${g.traits.join(' ')} ${g.gwasIds.join(' ')}`
        .toLowerCase()
        .includes(q),
    );
  }, [query]);

  const active = useMemo(
    () => candidateGenes.find((g) => g.geneId === selectedGeneId) ?? filtered[0] ?? null,
    [selectedGeneId, filtered],
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          Candidate Gene Interface
        </p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Candidate Gene Explorer</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Explore candidate genes extracted strictly from reported GWAS records, tracing their connections across traits, overlapping QTL intervals, and source DOIs.
        </p>
      </div>

      {/* Explicit transparency notice */}
      <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[#F6AD55]/35 bg-[#F6AD55]/10 px-4 py-3 text-xs text-[var(--text-primary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F6AD55]" />
        <p>
          <strong>Awaiting standalone curated gene annotation table.</strong> Entries below are derived directly from the <code className="font-mono">candidate_genes</code> field of the {candidateGenes.length} curated GWAS loci. Functional descriptions and expression profiles are marked as &ldquo;Not reported&rdquo; until verified gene-level annotations are imported.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Searchable list */}
        <section className="surface-card rounded-2xl p-5 lg:col-span-5">
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search gene ID (Glyma...), symbol, trait, or chr..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {filtered.map((g) => {
              const isSelected = active?.geneId === g.geneId;
              return (
                <button
                  key={g.geneId}
                  type="button"
                  onClick={() => setSelectedGeneId(g.geneId)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent)]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                      {g.displayName}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--accent)]">{g.chromosome}</span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{g.traits.join(', ')}</p>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">No matching candidate genes.</p>
            )}
          </div>
        </section>

        {/* Relationship explorer */}
        <section className="surface-card rounded-2xl p-6 lg:col-span-7">
          {!active ? (
            <p className="text-sm text-[var(--text-muted)]">Select a candidate gene to view relationships.</p>
          ) : (
            <div>
              <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                {active.chromosome} · {active.genomeBuild}
              </span>
              <h2 className="mt-1 font-mono text-2xl font-bold">{active.geneId}</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Gene Name / Symbol: <strong>{active.symbol ?? 'Not reported'}</strong>
              </p>

              <div className="mt-5 grid gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
                  <p className="text-[var(--text-muted)]">Reported SNP Reference Position</p>
                  <p className="mt-0.5 font-mono font-semibold">{formatBp(active.position)}</p>
                </div>
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
                  <p className="text-[var(--text-muted)]">Reported Function</p>
                  <p className="mt-0.5 font-medium text-[var(--text-secondary)]">
                    Not reported (awaiting curated annotation)
                  </p>
                </div>
              </div>

              {/* Interactive Evidence Chain: Gene → Trait → QTL → GWAS → Paper */}
              <div className="mt-7">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Evidence Relationship Chain
                </h3>
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <ChainNode title="Gene" value={active.symbol ?? active.geneId} tone="accent" />
                  <ArrowRight className="hidden h-4 w-4 text-[var(--text-muted)] sm:block" />
                  <ChainNode title="Trait" value={active.traits.join(', ')} tone="mint" />
                  <ArrowRight className="hidden h-4 w-4 text-[var(--text-muted)] sm:block" />
                  <ChainNode
                    title="GWAS Locus"
                    value={active.gwasIds.join(', ')}
                    tone="cyan"
                    to={`/gwas?chr=${active.chromosome}`}
                  />
                  <ArrowRight className="hidden h-4 w-4 text-[var(--text-muted)] sm:block" />
                  <ChainNode
                    title="Overlapping QTL"
                    value={
                      active.overlappingQtlIds.length > 0
                        ? active.overlappingQtlIds.join(', ')
                        : 'None on same build'
                    }
                    tone="neutral"
                    to={active.overlappingQtlIds.length > 0 ? `/qtl?chr=${active.chromosome}` : undefined}
                  />
                </div>
              </div>

              <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Source Publication DOIs
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {active.dois.map((doi) => (
                    <a
                      key={doi}
                      href={`https://doi.org/${doi}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-xs text-[var(--accent-mint)] hover:border-[var(--accent)]"
                    >
                      {doi}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ChainNode({
  title,
  value,
  tone,
  to,
}: {
  title: string;
  value: string;
  tone: 'accent' | 'mint' | 'cyan' | 'neutral';
  to?: string;
}) {
  const styles = {
    accent: 'border-[#20C878]/45 bg-[#20C878]/12',
    mint: 'border-[#7BE6AF]/40 bg-[#7BE6AF]/10',
    cyan: 'border-[#4FD1C5]/40 bg-[#4FD1C5]/10',
    neutral: 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]',
  }[tone];

  const inner = (
    <div className={`min-w-[120px] rounded-xl border px-3 py-2.5 ${styles}`}>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        {title}
      </p>
      <p className="mt-0.5 font-mono text-xs font-semibold text-[var(--text-primary)]">{value}</p>
    </div>
  );

  return to ? <Link to={to} className="hover:opacity-90">{inner}</Link> : inner;
}

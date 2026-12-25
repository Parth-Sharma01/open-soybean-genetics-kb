import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertCircle, ExternalLink } from 'lucide-react';
import { getTraitSummaries } from '../utils/search';
import { formatMb } from '../utils/citations';

export function TraitExplorerPage() {
  const [params] = useSearchParams();
  const summaries = useMemo(() => getTraitSummaries(), []);
  const initialCat = params.get('category');
  const [selectedCat, setSelectedCat] = useState(
    initialCat && summaries.some((s) => s.category === initialCat)
      ? initialCat
      : summaries[0]?.category ?? '',
  );

  const active = useMemo(
    () => summaries.find((s) => s.category === selectedCat) ?? summaries[0],
    [summaries, selectedCat],
  );

  const chrChartData = useMemo(() => {
    if (!active) return [];
    const map = new Map<string, { chr: string; qtl: number; gwas: number }>();
    for (const q of active.qtlRecords) {
      const cur = map.get(q.chromosome) ?? { chr: q.chromosome, qtl: 0, gwas: 0 };
      cur.qtl += 1;
      map.set(q.chromosome, cur);
    }
    for (const g of active.gwasRecords) {
      const cur = map.get(g.chromosome) ?? { chr: g.chromosome, qtl: 0, gwas: 0 };
      cur.gwas += 1;
      map.set(g.chromosome, cur);
    }
    return Array.from(map.values()).sort((a, b) => a.chr.localeCompare(b.chr));
  }, [active]);

  if (!active) return null;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          Trait-Centric Discovery
        </p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Trait Explorer</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Select a supported soybean trait category to inspect its linked QTL intervals, GWAS loci, candidate genes, chromosome distribution, and archive publications.
        </p>
      </div>

      {/* Trait Selector */}
      <div className="mb-8 flex flex-wrap gap-2">
        {summaries.map((s) => (
          <button
            key={s.category}
            type="button"
            onClick={() => setSelectedCat(s.category)}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
              selectedCat === s.category
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[#041A10]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
            }`}
          >
            {s.name}
            <span className="ml-2 font-mono text-xs opacity-75">
              ({s.qtlRecords.length + s.gwasRecords.length})
            </span>
          </button>
        ))}
      </div>

      {/* Research Profile Header */}
      <section className="surface-card rounded-2xl p-6 sm:p-7">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs font-semibold text-[var(--accent)]">Trait Profile</p>
            <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">{active.name}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {active.description}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MiniStat label="QTL Intervals" value={active.qtlRecords.length} />
              <MiniStat label="GWAS Loci" value={active.gwasRecords.length} />
              <MiniStat label="Chromosomes" value={active.chromosomes.length} />
              <MiniStat label="Linked Papers" value={active.relatedPapers.length} />
            </div>
          </div>

          <div className="lg:col-span-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Chromosome Distribution
            </p>
            <div className="h-48 w-full rounded-xl bg-[var(--bg-elevated)] p-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chrChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,230,175,0.12)" />
                  <XAxis dataKey="chr" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-strong)',
                      borderRadius: 12,
                      color: 'var(--text-primary)',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="qtl" name="QTLs" fill="#20C878" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="gwas" name="GWAS" fill="#4FD1C5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* QTL & GWAS records */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="surface-card rounded-2xl p-5">
          <h3 className="text-base font-bold">Related QTL Records ({active.qtlRecords.length})</h3>
          {active.qtlRecords.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--text-muted)]">No QTL records in this category.</p>
          ) : (
            <div className="mt-3 space-y-2.5 text-xs">
              {active.qtlRecords.map((q) => (
                <div key={q.qtl_id} className="rounded-xl bg-[var(--bg-elevated)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#20C878]">{q.qtl_id}</span>
                    <span className="font-mono text-[var(--text-muted)]">{q.chromosome} · LOD {q.lod_score} · R² {q.r2_percent}%</span>
                  </div>
                  <p className="mt-1 font-semibold text-[var(--text-primary)]">{q.trait}</p>
                  <p className="mt-0.5 text-[var(--text-muted)]">
                    {formatMb(q.start_pos)}–{formatMb(q.end_pos)} · {q.population} · {q.genome_build}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="surface-card rounded-2xl p-5">
          <h3 className="text-base font-bold">Related GWAS Loci ({active.gwasRecords.length})</h3>
          {active.gwasRecords.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--text-muted)]">No GWAS loci in this category.</p>
          ) : (
            <div className="mt-3 space-y-2.5 text-xs">
              {active.gwasRecords.map((g) => (
                <div key={g.gwas_id} className="rounded-xl bg-[var(--bg-elevated)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#4FD1C5]">{g.gwas_id}</span>
                    <span className="font-mono text-[var(--text-muted)]">{g.chromosome} · -log₁₀(p) {g.minus_log10_p}</span>
                  </div>
                  <p className="mt-1 font-semibold text-[var(--text-primary)]">
                    {g.trait} ({g.snp_id})
                  </p>
                  <p className="mt-0.5 font-mono text-[var(--accent-mint)]">
                    Candidate: {g.candidate_genes || 'Not reported'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Candidate genes & related papers */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="surface-card rounded-2xl p-5 lg:col-span-4">
          <h3 className="text-base font-bold">Reported Candidate Genes</h3>
          {active.genes.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Not reported in the current QTL/GWAS rows for this category.
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {active.genes.map((gene) => (
                <Link
                  key={gene}
                  to="/genes"
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-xs text-[var(--accent-mint)] hover:border-[var(--accent)]"
                >
                  {gene}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-5 flex items-start gap-2 rounded-xl bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
            <p>
              <strong>Research limitations:</strong> Current entries represent an initial curated subset. Absence of a QTL/GWAS record on a chromosome does not mean no biological locus exists.
            </p>
          </div>
        </section>

        <section className="surface-card rounded-2xl p-5 lg:col-span-8">
          <h3 className="text-base font-bold">
            Related Research Papers ({active.relatedPapers.length})
          </h3>
          {active.relatedPapers.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--text-muted)]">No keyword-matched papers found in the local archive.</p>
          ) : (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {active.relatedPapers.slice(0, 6).map((p) => (
                <Link
                  key={p.id}
                  to={`/literature/${encodeURIComponent(p.id)}`}
                  className="rounded-xl bg-[var(--bg-elevated)] p-3.5 text-xs transition-colors hover:bg-[var(--accent-soft)]"
                >
                  <p className="line-clamp-2 font-semibold text-[var(--text-primary)]">{p.title}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[var(--text-muted)]">
                    <span>{p.journal} · {p.year ?? 'n.d.'}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5">
      <p className="font-[var(--font-heading)] text-xl font-bold text-[var(--accent)]">{value}</p>
      <p className="text-[11px] text-[var(--text-muted)]">{label}</p>
    </div>
  );
}

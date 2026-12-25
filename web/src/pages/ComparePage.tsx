import { Info, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getOverlapStatus, gwasList, papers, qtls } from '../utils/search';
import { formatBp } from '../utils/citations';

export function ComparePage() {
  const { compare, toggleCompare, clearCompare } = useApp();

  const selQtls = qtls.filter((q) => compare.qtlIds.includes(q.qtl_id));
  const selGwas = gwasList.filter((g) => compare.gwasIds.includes(g.gwas_id));
  const selPapers = papers.filter((p) => compare.paperIds.includes(p.id));

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            Side-by-Side Analysis
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Research Comparison Tool</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Compare QTL intervals, GWAS loci, and papers. Exact coordinate overlap requires matching chromosome and genome build.
          </p>
        </div>
        <button
          type="button"
          onClick={clearCompare}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-red-400 hover:text-red-400 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear All
        </button>
      </div>

      {/* Overlap Assessment between selected QTLs and GWAS */}
      {selQtls.length > 0 && selGwas.length > 0 && (
        <section className="surface-card mb-6 rounded-2xl p-5">
          <h2 className="text-sm font-bold">QTL × GWAS Genomic Overlap Check</h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {selQtls.flatMap((q) =>
              selGwas.map((g) => {
                const status = getOverlapStatus(q, g);
                const label = {
                  exact: 'Exact coordinate overlap (same build)',
                  regional: 'Approximate regional overlap (≤ 5 Mb)',
                  'build-mismatch': 'Positional overlap — genome build mismatch',
                  none: 'No direct coordinate overlap',
                }[status];
                const tone = {
                  exact: 'border-[#20C878]/45 bg-[#20C878]/12 text-[#20C878]',
                  regional: 'border-[#F6AD55]/45 bg-[#F6AD55]/10 text-[#F6AD55]',
                  'build-mismatch': 'border-[#F6AD55]/45 bg-[#F6AD55]/10 text-[#F6AD55]',
                  none: 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]',
                }[status];
                return (
                  <div key={`${q.qtl_id}-${g.gwas_id}`} className={`rounded-xl border p-3 text-xs ${tone}`}>
                    <p className="font-mono font-bold">
                      {q.qtl_id} ({q.chromosome}) ↔ {g.gwas_id} ({g.chromosome})
                    </p>
                    <p className="mt-0.5">{label}</p>
                  </div>
                );
              }),
            )}
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Info className="h-3.5 w-3.5" />
            Coordinate overlap alone does not prove two loci represent the same causal biological signal without LD and functional validation.
          </p>
        </section>
      )}

      {/* Selected QTL Table */}
      <section className="surface-card mb-6 rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">Selected QTLs ({selQtls.length})</h2>
          <Link to="/qtl" className="text-xs font-semibold text-[var(--accent)] hover:underline">Add from QTL Catalogue</Link>
        </div>
        {selQtls.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No QTLs selected for comparison.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2 pr-4">QTL ID</th>
                  <th className="py-2 pr-4">Trait</th>
                  <th className="py-2 pr-4">Chr</th>
                  <th className="py-2 pr-4">Interval</th>
                  <th className="py-2 pr-4">LOD</th>
                  <th className="py-2 pr-4">R²</th>
                  <th className="py-2 pr-4">Population</th>
                  <th className="py-2 pr-4">Build</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] font-mono">
                {selQtls.map((q) => (
                  <tr key={q.qtl_id}>
                    <td className="py-2.5 pr-4 font-bold text-[#20C878]">{q.qtl_id}</td>
                    <td className="py-2.5 pr-4 font-sans">{q.trait}</td>
                    <td className="py-2.5 pr-4">{q.chromosome}</td>
                    <td className="py-2.5 pr-4">{formatBp(q.start_pos)} – {formatBp(q.end_pos)}</td>
                    <td className="py-2.5 pr-4">{q.lod_score}</td>
                    <td className="py-2.5 pr-4">{q.r2_percent}%</td>
                    <td className="py-2.5 pr-4 font-sans">{q.population}</td>
                    <td className="py-2.5 pr-4">{q.genome_build}</td>
                    <td className="py-2.5">
                      <button type="button" onClick={() => toggleCompare('qtlIds', q.qtl_id)} className="text-red-400 hover:underline cursor-pointer">
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Selected GWAS Table */}
      <section className="surface-card mb-6 rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">Selected GWAS Loci ({selGwas.length})</h2>
          <Link to="/gwas" className="text-xs font-semibold text-[var(--accent)] hover:underline">Add from GWAS Catalogue</Link>
        </div>
        {selGwas.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No GWAS loci selected for comparison.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2 pr-4">GWAS ID</th>
                  <th className="py-2 pr-4">SNP ID</th>
                  <th className="py-2 pr-4">Trait</th>
                  <th className="py-2 pr-4">Chr</th>
                  <th className="py-2 pr-4">Position</th>
                  <th className="py-2 pr-4">-log₁₀(p)</th>
                  <th className="py-2 pr-4">MAF</th>
                  <th className="py-2 pr-4">Candidate</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] font-mono">
                {selGwas.map((g) => (
                  <tr key={g.gwas_id}>
                    <td className="py-2.5 pr-4 font-bold text-[#4FD1C5]">{g.gwas_id}</td>
                    <td className="py-2.5 pr-4">{g.snp_id}</td>
                    <td className="py-2.5 pr-4 font-sans">{g.trait}</td>
                    <td className="py-2.5 pr-4">{g.chromosome}</td>
                    <td className="py-2.5 pr-4">{formatBp(g.position)}</td>
                    <td className="py-2.5 pr-4">{g.minus_log10_p}</td>
                    <td className="py-2.5 pr-4">{g.maf}</td>
                    <td className="py-2.5 pr-4">{g.candidate_genes || 'Not reported'}</td>
                    <td className="py-2.5">
                      <button type="button" onClick={() => toggleCompare('gwasIds', g.gwas_id)} className="text-red-400 hover:underline cursor-pointer">
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Selected Papers */}
      <section className="surface-card rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">Selected Papers ({selPapers.length})</h2>
          <Link to="/literature" className="text-xs font-semibold text-[var(--accent)] hover:underline">Add from Literature Archive</Link>
        </div>
        {selPapers.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No papers selected for comparison.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {selPapers.map((p) => (
              <div key={p.id} className="rounded-xl bg-[var(--bg-elevated)] p-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-[var(--text-primary)]">{p.title}</p>
                  <button type="button" onClick={() => toggleCompare('paperIds', p.id)} className="text-red-400 hover:underline shrink-0 cursor-pointer">
                    Remove
                  </button>
                </div>
                <p className="mt-1 text-[var(--text-muted)]">{p.journal} · {p.year ?? 'n.d.'} · DOI: {p.doi || 'Not reported'}</p>
                <p className="mt-2 line-clamp-3 text-[var(--text-secondary)]">{p.abstract}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

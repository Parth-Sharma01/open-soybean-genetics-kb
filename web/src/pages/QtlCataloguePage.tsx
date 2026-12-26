import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, ExternalLink, GitCompare, HelpCircle, Search, X } from 'lucide-react';
import { Term } from '../components/GlossaryPopover';
import { useApp } from '../context/AppContext';
import { ALL_CHROMOSOMES } from '../data/chromosomes';
import { findRelatedPapersForTrait, gwasList, qtls } from '../utils/search';
import { downloadCsv, formatBp } from '../utils/citations';
import type { QTLRecord } from '../types';

export function QtlCataloguePage() {
  const [params] = useSearchParams();
  const { compare, toggleCompare, addRecentItem } = useApp();

  const [query, setQuery] = useState('');
  const [selectedChr, setSelectedChr] = useState(params.get('chr') ?? 'all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedPop, setSelectedPop] = useState('all');
  const [minLod, setMinLod] = useState('');
  const [activeQtl, setActiveQtl] = useState<QTLRecord | null>(null);

  const categories = useMemo(() => Array.from(new Set(qtls.map((q) => q.trait_category))).sort(), []);
  const populations = useMemo(() => Array.from(new Set(qtls.map((q) => q.population))).sort(), []);
  const chrCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const q of qtls) c[q.chromosome] = (c[q.chromosome] || 0) + 1;
    return c;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = minLod ? parseFloat(minLod) : null;
    return qtls.filter((item) => {
      if (selectedChr !== 'all' && item.chromosome !== selectedChr) return false;
      if (selectedCategory !== 'all' && item.trait_category !== selectedCategory) return false;
      if (selectedPop !== 'all' && item.population !== selectedPop) return false;
      if (min !== null && !Number.isNaN(min) && (item.lod_score ?? 0) < min) return false;
      if (!q) return true;
      return `${item.qtl_id} ${item.trait} ${item.trait_category} ${item.chromosome} ${item.flanking_markers} ${item.parents} ${item.doi}`
        .toLowerCase()
        .includes(q);
    });
  }, [query, selectedChr, selectedCategory, selectedPop, minLod]);

  const maxLod = useMemo(() => Math.max(...qtls.map((q) => q.lod_score ?? 0), 20), []);

  const selectQtl = (item: QTLRecord) => {
    setActiveQtl(item);
    addRecentItem({ id: item.qtl_id, type: 'qtl', label: `${item.qtl_id} — ${item.trait}`, to: `/qtl?chr=${item.chromosome}` });
  };

  const relatedForActive = useMemo(() => {
    if (!activeQtl) return { papers: [], gwas: [] };
    return {
      papers: findRelatedPapersForTrait(activeQtl.trait, 3),
      gwas: gwasList.filter(
        (g) =>
          g.chromosome === activeQtl.chromosome &&
          activeQtl.start_pos !== null &&
          activeQtl.end_pos !== null &&
          g.position !== null &&
          g.position >= activeQtl.start_pos &&
          g.position <= activeQtl.end_pos,
      ),
    };
  }, [activeQtl]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            Part 2 · Quantitative Trait Loci
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">QTL Catalogue</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Browse curated soybean <Term id="qtl">QTL</Term> mapping intervals across chromosomes Gm01–Gm20. Click any underlined term for a quick definition, or select a row to inspect full details.
          </p>
        </div>
        <button
          type="button"
          onClick={() => downloadCsv('soybean_qtl_filtered.csv', filtered as unknown as Record<string, unknown>[])}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[#041A10] hover:bg-[var(--accent-bright)] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV ({filtered.length})
        </button>
      </div>

      {/* Interactive Chromosome Explorer */}
      <section className="surface-card mb-6 rounded-2xl p-5" aria-label="Soybean Chromosome Explorer">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Interactive Chromosome Explorer (Gm01–Gm20)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">Click a chromosome to filter QTL intervals.</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" /> QTL Hits
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" /> No Hits
            </span>
            {selectedChr !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedChr('all')}
                className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-semibold text-[var(--accent)] cursor-pointer"
              >
                Clear ({selectedChr})
              </button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-10">
          {ALL_CHROMOSOMES.map((chr) => {
            const count = chrCounts[chr] || 0;
            const active = selectedChr === chr;
            return (
              <button
                key={chr}
                type="button"
                onClick={() => setSelectedChr(active ? 'all' : chr)}
                className={`flex flex-col items-center rounded-xl border px-2 py-2.5 transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[#041A10]'
                    : count > 0
                      ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span className="font-mono text-xs font-bold">{chr}</span>
                <span className="mt-0.5 text-[10px] font-medium opacity-85">{count} QTL</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filters */}
      <div className="surface-card mb-6 flex flex-wrap gap-2.5 rounded-2xl p-4">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search QTL ID, trait, flanking markers, parents, or DOI..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label="Filter by trait category"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
        >
          <option value="all">All Trait Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={selectedPop}
          onChange={(e) => setSelectedPop(e.target.value)}
          aria-label="Filter by mapping population"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
        >
          <option value="all">All Populations</option>
          {populations.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <input
          type="number"
          step="0.5"
          value={minLod}
          onChange={(e) => setMinLod(e.target.value)}
          placeholder="Min LOD"
          className="w-28 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="px-4 py-3">QTL ID</th>
                <th className="px-4 py-3">Trait</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Chr</th>
                <th className="px-4 py-3">Genomic Interval</th>
                <th className="px-4 py-3">
                  <Term id="flanking-markers" className="text-[var(--text-muted)]">Flanking Markers</Term>
                </th>
                <th className="px-4 py-3">
                  <span className="inline-flex items-center gap-1">
                    <Term id="lod" className="text-[var(--text-muted)]">LOD</Term>
                    <HelpCircle className="h-3 w-3 opacity-60" />
                  </span>
                </th>
                <th className="px-4 py-3">
                  <Term id="r2" className="text-[var(--text-muted)]">R² (%)</Term>
                </th>
                <th className="px-4 py-3">
                  <Term id="mapping-population" className="text-[var(--text-muted)]">Population</Term>
                </th>
                <th className="px-4 py-3">DOI</th>
                <th className="px-4 py-3 text-right">Compare</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((q) => {
                const isCompared = compare.qtlIds.includes(q.qtl_id);
                return (
                  <tr
                    key={q.qtl_id}
                    onClick={() => selectQtl(q)}
                    className="cursor-pointer transition-colors hover:bg-[var(--accent-soft)]/50"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--accent)] whitespace-nowrap">
                      {q.qtl_id}
                    </td>
                    <td className="px-4 py-3 font-medium text-[var(--text-primary)] whitespace-nowrap">{q.trait}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                        {q.trait_category}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{q.chromosome}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {q.start_pos !== null && q.end_pos !== null
                        ? `${q.start_pos.toLocaleString()}–${q.end_pos.toLocaleString()}`
                        : 'Not reported'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {q.flanking_markers || 'Not reported'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex min-w-[82px] flex-col gap-1">
                        <span className="font-mono text-xs font-semibold">{q.lod_score ?? 'Not reported'}</span>
                        {q.lod_score !== null && (
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#20C878] to-[#7BE6AF]"
                              style={{ width: `${Math.min(100, (q.lod_score / maxLod) * 100)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                      {q.r2_percent !== null ? `${q.r2_percent}%` : 'Not reported'}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {q.population || 'Not reported'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      {q.doi ? (
                        <a
                          href={`https://doi.org/${q.doi}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs text-[var(--accent-mint)] hover:underline"
                        >
                          DOI
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)]">Not reported</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => toggleCompare('qtlIds', q.qtl_id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                          isCompared
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--accent)]'
                        }`}
                      >
                        <GitCompare className="h-3 w-3" />
                        {isCompared ? 'Added' : 'Compare'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <p className="py-12 text-center text-sm text-[var(--text-muted)]">
            No QTL records match the active filters.
          </p>
        )}
      </div>

      {/* QTL Detail Drawer */}
      <AnimatePresence>
        {activeQtl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
            onClick={() => setActiveQtl(null)}
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                    {activeQtl.qtl_id} · {activeQtl.chromosome}
                  </span>
                  <h2 className="mt-1 text-2xl font-bold">{activeQtl.trait}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveQtl(null)}
                  className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                  aria-label="Close detail panel"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
                <DetailField label="Trait Category" value={activeQtl.trait_category} />
                <DetailField label="Genome Build" value={activeQtl.genome_build} mono />
                <DetailField label="Start Position" value={formatBp(activeQtl.start_pos)} mono />
                <DetailField label="End Position" value={formatBp(activeQtl.end_pos)} mono />
                <DetailField label="LOD Score" value={String(activeQtl.lod_score ?? 'Not reported')} mono />
                <DetailField label="R² (PVE)" value={activeQtl.r2_percent !== null ? `${activeQtl.r2_percent}%` : 'Not reported'} mono />
                <DetailField label="Population" value={activeQtl.population || 'Not reported'} />
                <DetailField label="Environment" value={activeQtl.environment || 'Not reported'} />
                <div className="col-span-2">
                  <DetailField label="Flanking Markers" value={activeQtl.flanking_markers || 'Not reported'} mono />
                </div>
                <div className="col-span-2">
                  <DetailField label="Parental Cross" value={activeQtl.parents || 'Not reported'} />
                </div>
              </div>

              <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Overlapping GWAS Loci ({activeQtl.chromosome})
                </h3>
                {relatedForActive.gwas.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    No GWAS SNP falls directly within this interval on the local dataset.
                  </p>
                ) : (
                  <div className="mt-2 space-y-2 text-xs">
                    {relatedForActive.gwas.map((g) => (
                      <Link key={g.gwas_id} to="/gwas" className="block rounded-xl bg-[var(--bg-elevated)] p-3 hover:border-[var(--accent)]">
                        <strong className="font-mono text-[var(--accent)]">{g.gwas_id}</strong> ({g.snp_id}) — {g.trait}
                        <p className="mt-0.5 text-[var(--text-muted)]">
                          Build: {g.genome_build} · Candidate: {g.candidate_genes || 'Not reported'}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Related Archive Papers
                </h3>
                {relatedForActive.papers.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">No keyword-matched papers found.</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {relatedForActive.papers.map((p) => (
                      <Link
                        key={p.id}
                        to={`/literature/${encodeURIComponent(p.id)}`}
                        onClick={() => setActiveQtl(null)}
                        className="block rounded-xl bg-[var(--bg-elevated)] p-3 text-xs hover:bg-[var(--accent-soft)]"
                      >
                        <p className="font-semibold text-[var(--text-primary)]">{p.title}</p>
                        <p className="mt-0.5 text-[var(--text-muted)]">{p.journal} · {p.year ?? 'n.d.'}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-auto flex flex-wrap gap-2.5 border-t border-[var(--border-subtle)] pt-5">
                {activeQtl.doi && (
                  <a
                    href={`https://doi.org/${activeQtl.doi}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#041A10]"
                  >
                    Original Publication
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <Link
                  to={`/genome?chr=${activeQtl.chromosome}`}
                  onClick={() => setActiveQtl(null)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  Open {activeQtl.chromosome} in Genome Explorer
                </Link>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DetailField({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
      <p className="text-[11px] text-[var(--text-muted)]">{label}</p>
      <p className={`mt-0.5 font-semibold text-[var(--text-primary)] ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
  );
}

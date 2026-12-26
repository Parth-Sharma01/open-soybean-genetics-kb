import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, ExternalLink, GitCompare, Search, X } from 'lucide-react';
import { Term } from '../components/GlossaryPopover';
import { useApp } from '../context/AppContext';
import { ALL_CHROMOSOMES } from '../data/chromosomes';
import { gwasList, qtls } from '../utils/search';
import { downloadCsv, formatBp } from '../utils/citations';
import type { GWASRecord } from '../types';

export function GwasCataloguePage() {
  const [params] = useSearchParams();
  const { compare, toggleCompare, addRecentItem } = useApp();

  const [query, setQuery] = useState('');
  const [selectedChr, setSelectedChr] = useState(params.get('chr') ?? 'all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [minLogP, setMinLogP] = useState('');
  const [minMaf, setMinMaf] = useState('');
  const [activeGwas, setActiveGwas] = useState<GWASRecord | null>(null);

  const categories = useMemo(() => Array.from(new Set(gwasList.map((g) => g.trait_category))).sort(), []);
  const chrCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const g of gwasList) c[g.chromosome] = (c[g.chromosome] || 0) + 1;
    return c;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minP = minLogP ? parseFloat(minLogP) : null;
    const minM = minMaf ? parseFloat(minMaf) : null;
    return gwasList.filter((item) => {
      if (selectedChr !== 'all' && item.chromosome !== selectedChr) return false;
      if (selectedCategory !== 'all' && item.trait_category !== selectedCategory) return false;
      if (minP !== null && !Number.isNaN(minP) && (item.minus_log10_p ?? -1) < minP) return false;
      if (minM !== null && !Number.isNaN(minM) && (item.maf ?? 0) < minM) return false;
      if (!q) return true;
      return `${item.gwas_id} ${item.snp_id} ${item.trait} ${item.trait_category} ${item.chromosome} ${item.candidate_genes} ${item.doi}`
        .toLowerCase()
        .includes(q);
    });
  }, [query, selectedChr, selectedCategory, minLogP, minMaf]);

  const maxLogP = useMemo(() => Math.max(...gwasList.map((g) => g.minus_log10_p ?? 0), 18), []);

  const selectGwas = (item: GWASRecord) => {
    setActiveGwas(item);
    addRecentItem({ id: item.gwas_id, type: 'gwas', label: `${item.gwas_id} (${item.snp_id})`, to: `/gwas?chr=${item.chromosome}` });
  };

  const overlappingQtls = useMemo(() => {
    if (!activeGwas) return [];
    return qtls.filter(
      (q) =>
        q.chromosome === activeGwas.chromosome &&
        q.start_pos !== null &&
        q.end_pos !== null &&
        activeGwas.position !== null &&
        activeGwas.position >= q.start_pos &&
        activeGwas.position <= q.end_pos,
    );
  }, [activeGwas]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            Part 2 · Association Mapping
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">GWAS Catalogue</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Explore significant <Term id="gwas">GWAS</Term> <Term id="snp">SNP</Term> associations across diverse soybean panels, including <Term id="neglogp">-log₁₀(p)</Term>, <Term id="maf">MAF</Term>, and reported <Term id="candidate-gene">candidate genes</Term>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => downloadCsv('soybean_gwas_filtered.csv', filtered as unknown as Record<string, unknown>[])}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[#041A10] hover:bg-[var(--accent-bright)] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV ({filtered.length})
        </button>
      </div>

      {/* Chromosome selector */}
      <section className="surface-card mb-6 rounded-2xl p-5" aria-label="Soybean Chromosome Explorer">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              GWAS Chromosome Distribution (Gm01–Gm20)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">Select a chromosome to inspect associated SNPs.</p>
          </div>
          {selectedChr !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedChr('all')}
              className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)] cursor-pointer"
            >
              Clear ({selectedChr})
            </button>
          )}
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
                      ? 'border-[var(--accent-cyan)]/45 bg-[var(--accent-soft)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                <span className="font-mono text-xs font-bold">{chr}</span>
                <span className="mt-0.5 text-[10px] font-medium opacity-85">{count} SNP</span>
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
            placeholder="Search GWAS ID, SNP ID, trait, candidate gene, or DOI..."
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
        <input
          type="number"
          step="0.5"
          value={minLogP}
          onChange={(e) => setMinLogP(e.target.value)}
          placeholder="Min -log10(p)"
          className="w-32 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
        <input
          type="number"
          step="0.05"
          min="0"
          max="0.5"
          value={minMaf}
          onChange={(e) => setMinMaf(e.target.value)}
          placeholder="Min MAF"
          className="w-28 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="px-4 py-3">GWAS ID</th>
                <th className="px-4 py-3"><Term id="snp" className="text-[var(--text-muted)]">SNP ID</Term></th>
                <th className="px-4 py-3">Trait</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Chr</th>
                <th className="px-4 py-3">Position</th>
                <th className="px-4 py-3"><Term id="neglogp" className="text-[var(--text-muted)]">-log₁₀(p)</Term></th>
                <th className="px-4 py-3"><Term id="maf" className="text-[var(--text-muted)]">MAF</Term></th>
                <th className="px-4 py-3"><Term id="candidate-gene" className="text-[var(--text-muted)]">Candidate Genes</Term></th>
                <th className="px-4 py-3">DOI</th>
                <th className="px-4 py-3 text-right">Compare</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((g) => {
                const isCompared = compare.gwasIds.includes(g.gwas_id);
                return (
                  <tr
                    key={g.gwas_id}
                    onClick={() => selectGwas(g)}
                    className="cursor-pointer transition-colors hover:bg-[var(--accent-soft)]/50"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--accent)] whitespace-nowrap">{g.gwas_id}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--text-primary)] whitespace-nowrap">{g.snp_id}</td>
                    <td className="px-4 py-3 font-medium whitespace-nowrap">{g.trait}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                        {g.trait_category}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{g.chromosome}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {g.position !== null ? g.position.toLocaleString() : 'Not reported'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex min-w-[84px] flex-col gap-1">
                        <span className="font-mono text-xs font-semibold">{g.minus_log10_p !== null ? g.minus_log10_p.toFixed(2) : 'Not reported'}</span>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#20C878] to-[#4FD1C5]"
                            style={{ width: `${Math.min(100, ((g.minus_log10_p ?? 0) / maxLogP) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{g.maf ?? 'Not reported'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--accent-mint)] whitespace-nowrap">
                      {g.candidate_genes || 'Not reported'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      {g.doi ? (
                        <a
                          href={`https://doi.org/${g.doi}`}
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
                        onClick={() => toggleCompare('gwasIds', g.gwas_id)}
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
            No GWAS records match the active filters.
          </p>
        )}
      </div>

      {/* GWAS Detail Drawer */}
      <AnimatePresence>
        {activeGwas && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
            onClick={() => setActiveGwas(null)}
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
                    {activeGwas.gwas_id} · {activeGwas.chromosome}
                  </span>
                  <h2 className="mt-1 text-2xl font-bold">{activeGwas.trait}</h2>
                  <p className="mt-0.5 font-mono text-xs text-[var(--text-secondary)]">{activeGwas.snp_id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveGwas(null)}
                  className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                  aria-label="Close panel"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
                <InfoBox label="Trait Category" value={activeGwas.trait_category} />
                <InfoBox label="Genome Build" value={activeGwas.genome_build} mono />
                <InfoBox label="Physical Position" value={formatBp(activeGwas.position)} mono />
                <InfoBox label="p-value" value={String(activeGwas.p_value)} mono />
                <InfoBox label="-log₁₀(p)" value={activeGwas.minus_log10_p !== null ? activeGwas.minus_log10_p.toFixed(2) : 'Not reported'} mono />
                <InfoBox label="MAF" value={String(activeGwas.maf ?? 'Not reported')} mono />
                <InfoBox label="Effect Size" value={String(activeGwas.effect_size ?? 'Not reported')} mono />
                <InfoBox label="Panel Size" value={activeGwas.panel_size !== null ? `${activeGwas.panel_size} lines` : 'Not reported'} mono />
                <div className="col-span-2">
                  <InfoBox label="Reported Candidate Gene(s)" value={activeGwas.candidate_genes || 'Not reported'} mono />
                </div>
              </div>

              <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Overlapping QTL Intervals ({activeGwas.chromosome})
                </h3>
                {overlappingQtls.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    No QTL interval in the local dataset directly encloses this SNP position.
                  </p>
                ) : (
                  <div className="mt-2 space-y-2 text-xs">
                    {overlappingQtls.map((q) => (
                      <Link key={q.qtl_id} to="/qtl" className="block rounded-xl bg-[var(--bg-elevated)] p-3">
                        <strong className="font-mono text-[var(--accent)]">{q.qtl_id}</strong> — {q.trait}
                        <p className="mt-0.5 text-[var(--text-muted)]">
                          {q.start_pos?.toLocaleString()}–{q.end_pos?.toLocaleString()} bp · Build: {q.genome_build}
                          {q.genome_build !== activeGwas.genome_build && ' (Build mismatch — verify via liftover)'}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-auto flex flex-wrap gap-2.5 border-t border-[var(--border-subtle)] pt-5">
                {activeGwas.doi && (
                  <a
                    href={`https://doi.org/${activeGwas.doi}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#041A10]"
                  >
                    Original Publication
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <Link
                  to={`/genome?chr=${activeGwas.chromosome}`}
                  onClick={() => setActiveGwas(null)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold hover:border-[var(--accent)]"
                >
                  Open {activeGwas.chromosome} in Genome Explorer
                </Link>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function InfoBox({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
      <p className="text-[11px] text-[var(--text-muted)]">{label}</p>
      <p className={`mt-0.5 font-semibold text-[var(--text-primary)] ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLink, Info, ZoomIn, ZoomOut } from 'lucide-react';
import { ALL_CHROMOSOMES, extractBasePairMax } from '../data/chromosomes';
import { gwasList, qtls } from '../utils/search';
import { formatMb } from '../utils/citations';
import type { GWASRecord, QTLRecord } from '../types';

export function GenomeExplorerPage() {
  const [params] = useSearchParams();
  const initialChr = params.get('chr');
  const [selectedChr, setSelectedChr] = useState<string>(
    initialChr && ALL_CHROMOSOMES.includes(initialChr) ? initialChr : 'Gm20',
  );
  const [showQtl, setShowQtl] = useState(true);
  const [showGwas, setShowGwas] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [hovered, setHovered] = useState<
    { kind: 'qtl'; rec: QTLRecord } | { kind: 'gwas'; rec: GWASRecord } | null
  >(null);

  const maxBpAll = useMemo(
    () =>
      extractBasePairMax([
        ...qtls.map((q) => q.end_pos),
        ...gwasList.map((g) => g.position),
      ]),
    [],
  );

  const chrQtls = useMemo(
    () => qtls.filter((q) => q.chromosome === selectedChr),
    [selectedChr],
  );
  const chrGwas = useMemo(
    () => gwasList.filter((g) => g.chromosome === selectedChr),
    [selectedChr],
  );

  const trackMax = maxBpAll / zoom;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            Interactive Visualization
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Soybean Genome Explorer</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Inspect reported QTL intervals and GWAS SNP positions across all 20 soybean chromosomes (Gm01–Gm20). Coordinates reflect only values present in the local curated datasets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowQtl((v) => !v)}
            className={`rounded-full border px-3 py-1.5 font-semibold cursor-pointer ${
              showQtl
                ? 'border-[#20C878] bg-[#20C878]/15 text-[#20C878]'
                : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            QTL Intervals
          </button>
          <button
            type="button"
            onClick={() => setShowGwas((v) => !v)}
            className={`rounded-full border px-3 py-1.5 font-semibold cursor-pointer ${
              showGwas
                ? 'border-[#4FD1C5] bg-[#4FD1C5]/15 text-[#4FD1C5]'
                : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            GWAS SNPs
          </button>
        </div>
      </div>

      {/* Transparency note */}
      <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
        <p>
          Axis scaling uses the maximum reported coordinate across the local dataset (~{formatMb(maxBpAll)}). Exact reference chromosome lengths are not bundled in the current static JSON export, so intervals are displayed strictly relative to reported coordinates.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Karyotype Overview */}
        <section className="surface-card rounded-2xl p-5 lg:col-span-5">
          <h2 className="mb-3 text-sm font-bold">All 20 Chromosomes (Click to Inspect)</h2>
          <div className="space-y-2">
            {ALL_CHROMOSOMES.map((chr) => {
              const cQtls = qtls.filter((q) => q.chromosome === chr);
              const cGwas = gwasList.filter((g) => g.chromosome === chr);
              const active = selectedChr === chr;
              return (
                <button
                  key={chr}
                  type="button"
                  onClick={() => {
                    setSelectedChr(chr);
                    setHovered(null);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-1.5 transition-colors cursor-pointer ${
                    active ? 'bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]' : 'hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span className="w-11 shrink-0 font-mono text-xs font-bold text-[var(--text-primary)]">
                    {chr}
                  </span>
                  <div className="relative h-3.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    {showQtl &&
                      cQtls.map((q) => {
                        if (q.start_pos === null || q.end_pos === null) return null;
                        const left = (q.start_pos / maxBpAll) * 100;
                        const width = Math.max(((q.end_pos - q.start_pos) / maxBpAll) * 100, 2);
                        return (
                          <div
                            key={q.qtl_id}
                            className="absolute top-0 bottom-0 rounded-xs bg-[#20C878]/75"
                            style={{ left: `${left}%`, width: `${width}%` }}
                            title={`${q.qtl_id}: ${q.trait}`}
                          />
                        );
                      })}
                    {showGwas &&
                      cGwas.map((g) => {
                        if (g.position === null) return null;
                        const left = (g.position / maxBpAll) * 100;
                        return (
                          <div
                            key={g.gwas_id}
                            className="absolute top-0 bottom-0 w-1.5 -translate-x-1/2 rounded-full bg-[#4FD1C5]"
                            style={{ left: `${left}%` }}
                            title={`${g.gwas_id}: ${g.snp_id}`}
                          />
                        );
                      })}
                  </div>
                  <span className="w-14 shrink-0 text-right font-mono text-[10px] text-[var(--text-muted)]">
                    {cQtls.length}Q · {cGwas.length}G
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Detailed Selected Chromosome Track View */}
        <section className="space-y-5 lg:col-span-7">
          <div className="surface-card rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-semibold text-[var(--accent)]">
                  Selected Chromosome
                </p>
                <h2 className="text-2xl font-extrabold">{selectedChr}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 hover:border-[var(--accent)] cursor-pointer"
                  title="Zoom out"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="w-12 text-center font-mono text-xs text-[var(--text-secondary)]">
                  {zoom.toFixed(1)}×
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(1))))}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 hover:border-[var(--accent)] cursor-pointer"
                  title="Zoom in"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Linear Chromosome Track */}
            <div className="mt-6 overflow-x-auto pb-2">
              <div className="relative min-w-[520px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
                {/* Ruler ticks */}
                <div className="mb-3 flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
                    <span key={frac}>{formatMb(trackMax * frac)}</span>
                  ))}
                </div>

                {/* Backbone */}
                <div className="relative h-5 rounded-full bg-[var(--bg-card)] border border-[var(--border-strong)]">
                  {showQtl &&
                    chrQtls.map((q) => {
                      if (q.start_pos === null || q.end_pos === null) return null;
                      const left = (q.start_pos / trackMax) * 100;
                      const width = Math.max(((q.end_pos - q.start_pos) / trackMax) * 100, 2.5);
                      if (left > 100) return null;
                      return (
                        <button
                          key={q.qtl_id}
                          type="button"
                          onMouseEnter={() => setHovered({ kind: 'qtl', rec: q })}
                          onClick={() => setHovered({ kind: 'qtl', rec: q })}
                          className="absolute top-0 bottom-0 rounded-full bg-[#20C878]/80 ring-1 ring-[#7BE6AF] transition-opacity hover:opacity-100 cursor-pointer"
                          style={{ left: `${Math.max(0, left)}%`, width: `${Math.min(100 - left, width)}%` }}
                          title={`${q.qtl_id}: ${q.trait}`}
                        />
                      );
                    })}
                </div>

                {/* GWAS Pin Row */}
                <div className="relative mt-4 h-12">
                  <div className="absolute top-1/2 right-0 left-0 h-px bg-[var(--border-subtle)]" />
                  {showGwas &&
                    chrGwas.map((g) => {
                      if (g.position === null) return null;
                      const left = (g.position / trackMax) * 100;
                      if (left > 100) return null;
                      return (
                        <button
                          key={g.gwas_id}
                          type="button"
                          onMouseEnter={() => setHovered({ kind: 'gwas', rec: g })}
                          onClick={() => setHovered({ kind: 'gwas', rec: g })}
                          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#061A14] bg-[#4FD1C5] p-2 shadow transition-transform hover:scale-125 cursor-pointer"
                          style={{ left: `${left}%` }}
                          title={`${g.gwas_id}: ${g.snp_id}`}
                        />
                      );
                    })}
                  {chrQtls.length === 0 && chrGwas.length === 0 && (
                    <p className="absolute inset-0 flex items-center justify-center text-xs text-[var(--text-muted)]">
                      No QTL intervals or GWAS SNPs recorded on {selectedChr} in the current dataset.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Active marker inspector */}
            <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs">
              {!hovered ? (
                <p className="text-[var(--text-muted)]">
                  Hover or click any green QTL interval or cyan GWAS marker above to inspect its genomic coordinates and candidate gene annotation.
                </p>
              ) : hovered.kind === 'qtl' ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#20C878]">QTL · {hovered.rec.qtl_id}</span>
                    <span className="font-mono text-[var(--text-muted)]">{hovered.rec.genome_build}</span>
                  </div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{hovered.rec.trait}</p>
                  <p className="font-mono text-[var(--text-secondary)]">
                    Interval: {hovered.rec.start_pos?.toLocaleString()}–{hovered.rec.end_pos?.toLocaleString()} bp · LOD {hovered.rec.lod_score} · R² {hovered.rec.r2_percent}%
                  </p>
                  <p className="text-[var(--text-muted)]">Markers: {hovered.rec.flanking_markers}</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#4FD1C5]">GWAS · {hovered.rec.gwas_id}</span>
                    <span className="font-mono text-[var(--text-muted)]">{hovered.rec.genome_build}</span>
                  </div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {hovered.rec.trait} ({hovered.rec.snp_id})
                  </p>
                  <p className="font-mono text-[var(--text-secondary)]">
                    Position: {hovered.rec.position !== null ? `${hovered.rec.position.toLocaleString()} bp` : 'Not reported'} · -log₁₀(p) {hovered.rec.minus_log10_p ?? 'Not reported'} · MAF {hovered.rec.maf ?? 'Not reported'}
                  </p>
                  <p className="font-mono text-[var(--accent-mint)]">
                    Candidate gene: {hovered.rec.candidate_genes || 'Not reported'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Records list on selected chromosome */}
          <div className="surface-card rounded-2xl p-5">
            <h3 className="text-sm font-bold">
              Records on {selectedChr} ({chrQtls.length} QTL, {chrGwas.length} GWAS)
            </h3>
            <div className="mt-3 space-y-2.5 text-xs">
              {chrQtls.map((q) => (
                <div key={q.qtl_id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] p-3">
                  <div>
                    <span className="font-mono font-bold text-[#20C878]">{q.qtl_id}</span>
                    <span className="mx-2 text-[var(--text-muted)]">·</span>
                    <span className="font-medium">{q.trait}</span>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                      {formatMb(q.start_pos)}–{formatMb(q.end_pos)} · {q.genome_build}
                    </p>
                  </div>
                  <a href={`https://doi.org/${q.doi}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--accent-mint)] hover:underline">
                    DOI <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
              {chrGwas.map((g) => (
                <div key={g.gwas_id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] p-3">
                  <div>
                    <span className="font-mono font-bold text-[#4FD1C5]">{g.gwas_id}</span>
                    <span className="mx-2 text-[var(--text-muted)]">·</span>
                    <span className="font-medium">{g.trait}</span>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                      {formatMb(g.position)} · Candidate: {g.candidate_genes || 'Not reported'}
                    </p>
                  </div>
                  <a href={`https://doi.org/${g.doi}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--accent-mint)] hover:underline">
                    DOI <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
              {chrQtls.length === 0 && chrGwas.length === 0 && (
                <p className="text-[var(--text-muted)]">
                  No loci curated on {selectedChr} yet. Try selecting Gm03, Gm06, Gm08, Gm10, Gm15, Gm18, Gm19, or Gm20.
                </p>
              )}
            </div>
            <div className="mt-4 flex gap-3 text-xs font-semibold">
              <Link to={`/qtl?chr=${selectedChr}`} className="text-[var(--accent)] hover:underline">
                Open in QTL Catalogue
              </Link>
              <Link to={`/gwas?chr=${selectedChr}`} className="text-[var(--accent-cyan)] hover:underline">
                Open in GWAS Catalogue
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

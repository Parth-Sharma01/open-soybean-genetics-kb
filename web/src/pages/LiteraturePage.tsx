import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Check, Copy, ExternalLink, FileText, GitCompare, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { gwasList, papers, qtls } from '../utils/search';
import { toBibtex, toRis } from '../utils/citations';
import type { LiteraturePaper } from '../types';

export function LiteraturePage() {
  const [params, setParams] = useSearchParams();
  const { bookmarks, toggleBookmark, addRecentItem, compare, toggleCompare } = useApp();

  const [query, setQuery] = useState(params.get('q') ?? '');
  const [selectedYear, setSelectedYear] = useState(params.get('year') ?? 'all');
  const [selectedTopic, setSelectedTopic] = useState(params.get('topic') ?? 'all');
  const [selectedJournal, setSelectedJournal] = useState('all');
  const [oaOnly, setOaOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(params.get('saved') === '1');
  const [sortBy, setSortBy] = useState<'year_desc' | 'year_asc' | 'title'>('year_desc');
  const [modalPaper, setModalPaper] = useState<LiteraturePaper | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const years = useMemo(
    () => Array.from(new Set(papers.map((p) => p.year).filter((y): y is number => y !== null))).sort((a, b) => b - a),
    [],
  );
  const topics = useMemo(() => Array.from(new Set(papers.flatMap((p) => p.topics))).sort(), []);
  const journals = useMemo(() => Array.from(new Set(papers.map((p) => p.journal).filter(Boolean))).sort(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = papers.filter((p) => {
      if (savedOnly && !bookmarks.includes(p.id)) return false;
      if (oaOnly && !p.open_access_url) return false;
      if (selectedYear !== 'all' && String(p.year) !== selectedYear) return false;
      if (selectedTopic !== 'all' && !p.topics.includes(selectedTopic)) return false;
      if (selectedJournal !== 'all' && p.journal !== selectedJournal) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.abstract ?? '').toLowerCase().includes(q) ||
        p.authors.some((a) => a.toLowerCase().includes(q)) ||
        p.journal.toLowerCase().includes(q) ||
        (p.doi ?? '').toLowerCase().includes(q) ||
        p.topics.some((t) => t.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'year_desc') return (b.year ?? 0) - (a.year ?? 0);
      if (sortBy === 'year_asc') return (a.year ?? 0) - (b.year ?? 0);
      return a.title.localeCompare(b.title);
    });
  }, [query, selectedYear, selectedTopic, selectedJournal, oaOnly, savedOnly, bookmarks, sortBy]);

  const handleCopyBibtex = (paper: LiteraturePaper) => {
    navigator.clipboard.writeText(toBibtex(paper));
    setCopiedId(paper.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const openModal = (paper: LiteraturePaper) => {
    setModalPaper(paper);
    addRecentItem({
      id: paper.id,
      type: 'paper',
      label: paper.title,
      to: `/literature/${encodeURIComponent(paper.id)}`,
    });
  };

  const relatedInModal = useMemo(() => {
    if (!modalPaper) return { qtls: [], gwas: [] };
    return {
      qtls: qtls.filter((x) => x.doi && modalPaper.doi && x.doi.toLowerCase() === modalPaper.doi.toLowerCase()),
      gwas: gwasList.filter((x) => x.doi && modalPaper.doi && x.doi.toLowerCase() === modalPaper.doi.toLowerCase()),
    };
  }, [modalPaper]);

  const clearFilters = () => {
    setQuery('');
    setSelectedYear('all');
    setSelectedTopic('all');
    setSelectedJournal('all');
    setOaOnly(false);
    setSavedOnly(false);
    setParams({});
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            Part 1 · Knowledge Base
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Literature Archive</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Searchable archive of {papers.length} soybean molecular biology, population genetics, QTL, and GWAS publications with citations, abstracts, and bookmarks.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-mono font-semibold text-[var(--accent)]">
            {filtered.length} / {papers.length} shown
          </span>
        </div>
      </div>

      {/* Filters bar */}
      <div className="surface-card mb-6 space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap gap-2.5">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, authors, abstract, DOI, or topic..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            aria-label="Filter by publication year"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">All Years</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>{y}</option>
            ))}
          </select>

          <select
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            aria-label="Filter by research topic"
            className="max-w-[220px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">All Topics</option>
            {topics.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select
            value={selectedJournal}
            onChange={(e) => setSelectedJournal(e.target.value)}
            aria-label="Filter by journal"
            className="max-w-[220px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">All Journals</option>
            {journals.map((j) => (
              <option key={j} value={j}>{j}</option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'year_desc' | 'year_asc' | 'title')}
            aria-label="Sort papers"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="year_desc">Newest first</option>
            <option value="year_asc">Oldest first</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setOaOnly((v) => !v)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              oaOnly
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
            }`}
          >
            Open Access only
          </button>
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              savedOnly
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
            }`}
          >
            <Bookmark className="h-3 w-3" />
            Saved ({bookmarks.length})
          </button>
          {(query || selectedYear !== 'all' || selectedTopic !== 'all' || selectedJournal !== 'all' || oaOnly || savedOnly) && (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Cards grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {filtered.map((paper) => {
          const isSaved = bookmarks.includes(paper.id);
          const isCompared = compare.paperIds.includes(paper.id);
          return (
            <article
              key={paper.id}
              className="surface-card flex flex-col rounded-2xl p-5 transition-colors hover:border-[var(--accent)]/60"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--accent)]">{paper.journal || 'Not reported'}</span>
                <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                  {paper.year ?? 'Not reported'}
                </span>
                {paper.open_access_url && (
                  <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                    Open Access
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => toggleBookmark(paper.id)}
                  className={`ml-auto inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    isSaved
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Bookmark className="h-3 w-3" fill={isSaved ? 'currentColor' : 'none'} />
                  {isSaved ? 'Saved' : 'Save'}
                </button>
              </div>

              <h2 className="mt-2.5 text-base font-bold leading-snug text-[var(--text-primary)] sm:text-lg">
                <Link
                  to={`/literature/${encodeURIComponent(paper.id)}`}
                  className="hover:text-[var(--accent)]"
                >
                  {paper.title}
                </Link>
              </h2>

              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                {paper.authors.length > 0
                  ? `${paper.authors.slice(0, 6).join(', ')}${paper.authors.length > 6 ? ' et al.' : ''}`
                  : 'Authors not reported'}
              </p>

              <p className="mt-2.5 flex-1 line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {paper.abstract || 'Abstract not reported.'}
              </p>

              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {paper.topics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setSelectedTopic(topic)}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    {topic}
                  </button>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3.5">
                <button
                  type="button"
                  onClick={() => openModal(paper)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Read Abstract
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyBibtex(paper)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {copiedId === paper.id ? <Check className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === paper.id ? 'Copied' : 'BibTeX'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompare('paperIds', paper.id)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    isCompared
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--accent)]'
                  }`}
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  {isCompared ? 'Added' : 'Compare'}
                </button>

                <div className="ml-auto flex items-center gap-3 text-xs font-semibold">
                  {paper.open_access_url && (
                    <a
                      href={paper.open_access_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                    >
                      Full Text
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {paper.doi && (
                    <a
                      href={`https://doi.org/${paper.doi}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--accent-mint)] hover:underline"
                    >
                      DOI
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="surface-card mt-6 rounded-2xl p-12 text-center">
          <p className="text-base font-semibold text-[var(--text-primary)]">No matching papers found</p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Try clearing one or more filters or broadening your search query.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#041A10] cursor-pointer"
          >
            Reset all filters
          </button>
        </div>
      )}

      {/* Abstract modal */}
      <AnimatePresence>
        {modalPaper && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
            onClick={() => setModalPaper(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="surface-card relative max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6"
              role="dialog"
              aria-modal="true"
            >
              <button
                type="button"
                onClick={() => setModalPaper(null)}
                className="absolute top-4 right-4 rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4.5 w-4.5" />
              </button>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {modalPaper.open_access_url && (
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-semibold text-[var(--accent)]">
                    Open Access
                  </span>
                )}
                <span className="font-semibold text-[var(--accent-mint)]">{modalPaper.journal}</span>
                <span className="font-mono text-[var(--text-muted)]">{modalPaper.year ?? 'Not reported'}</span>
              </div>

              <h2 className="mt-3 text-xl font-bold leading-snug text-[var(--text-primary)]">
                {modalPaper.title}
              </h2>
              <p className="mt-2 text-xs text-[var(--text-muted)]">{modalPaper.authors.join(', ')}</p>

              <div className="mt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Abstract
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {modalPaper.abstract || 'Not reported.'}
                </p>
              </div>

              {(relatedInModal.qtls.length > 0 || relatedInModal.gwas.length > 0) && (
                <div className="mt-5 rounded-xl bg-[var(--bg-elevated)] p-3.5 text-xs">
                  <p className="font-semibold text-[var(--text-primary)]">Linked Catalogue Records</p>
                  <p className="mt-1 text-[var(--text-secondary)]">
                    {relatedInModal.qtls.length} QTL(s), {relatedInModal.gwas.length} GWAS locus/loci linked by DOI.
                  </p>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() => handleCopyBibtex(modalPaper)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedId === modalPaper.id ? 'Copied BibTeX!' : 'Copy BibTeX'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(toRis(modalPaper));
                    setCopiedId(`${modalPaper.id}-ris`);
                    setTimeout(() => setCopiedId(null), 1800);
                  }}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] cursor-pointer"
                >
                  {copiedId === `${modalPaper.id}-ris` ? 'Copied RIS!' : 'Copy RIS'}
                </button>
                <Link
                  to={`/literature/${encodeURIComponent(modalPaper.id)}`}
                  onClick={() => setModalPaper(null)}
                  className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#041A10]"
                >
                  Full Paper Details
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

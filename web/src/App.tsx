import { useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Home,
  Info,
  Landmark,
  Link2,
  Lock,
  Moon,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Tag,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import literatureData from './data/literature.json';
import { HomeSection } from './components/HomeSection';
import { SoyGeneAssistant } from './components/SoyGeneAssistant';
import type { LiteraturePaper } from './types';

const papers = (literatureData as LiteraturePaper[]).filter(
  (p) => p.verification_status === 'VERIFIED',
);

const SOYQTLDB_URL = 'https://lohanilab.github.io/soyQTLdb/';
const SOYQTLDB_REPO = 'https://github.com/lohanilab/soyQTLdb';
const LOHANILAB_URL = 'https://lohanilab.com';
const OPENTALEFFECTORS_URL = 'https://kamounlab.dreamhosters.com/openTALeffectors/';

const PAPERS_PER_PAGE = 6;

type ActiveView = 'home' | 'literature' | 'soyqtldb' | 'methodology' | 'about';

function SoybeanLeafLogo() {
  return (
    <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="20" cy="20" r="19" fill="#e9f1e4" stroke="#b9cfb5" strokeWidth="1.2" />
      <path
        d="M20 31V16M20 22C13 22 9 17 10 10C16 10 20 14 20 22ZM20 19C26 19 30 14.5 29.5 8.5C24 8.5 20 12.5 20 19Z"
        stroke="#17452B"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="rgba(46, 125, 79, 0.25)"
      />
      <path d="M13 13L18 19M27 12L21.5 17.5" stroke="#17452B" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

function toBibtex(paper: LiteraturePaper): string {
  const firstAuthor =
    (paper.authors[0] || 'Unknown').split(/\s+/).pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'Unknown';
  const key = `${firstAuthor}${paper.year ?? 'nd'}`;
  return [
    `@article{${key},`,
    `  title = {${paper.title}},`,
    `  author = {${paper.authors.join(' and ')}},`,
    `  journal = {${paper.journal}},`,
    `  year = {${paper.year ?? ''}},`,
    paper.doi ? `  doi = {${paper.doi}},` : null,
    paper.source_url ? `  url = {${paper.source_url}},` : null,
    `}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function toRis(paper: LiteraturePaper): string {
  return [
    'TY  - JOUR',
    `TI  - ${paper.title}`,
    ...paper.authors.map((a) => `AU  - ${a}`),
    `JO  - ${paper.journal}`,
    paper.year ? `PY  - ${paper.year}` : null,
    paper.doi ? `DO  - ${paper.doi}` : null,
    paper.source_url ? `UR  - ${paper.source_url}` : null,
    'ER  - ',
  ]
    .filter(Boolean)
    .join('\n');
}

function shortAuthors(authors: string[]): string {
  if (!authors || authors.length === 0) return 'Not reported';
  const last = authors[0].split(/\s+/).pop() || authors[0];
  return authors.length > 1 ? `${last} et al.` : last;
}

function formatDateBadge(paper: LiteraturePaper): { primary: string; note?: string } {
  const onlineYr = paper.date_published_online?.slice(0, 4);
  const issueYr = paper.date_issue?.slice(0, 4);
  if (onlineYr && issueYr && Number(issueYr) > Number(onlineYr)) {
    return { primary: onlineYr, note: `Ahead of Print (${issueYr} issue)` };
  }
  if (onlineYr && issueYr && onlineYr !== issueYr) {
    return { primary: onlineYr, note: `${issueYr} issue` };
  }
  return { primary: String(paper.year ?? 'n.d.') };
}

export function App() {
  const [dark, setDark] = useState(false);
  const [activeNav, setActiveNav] = useState<ActiveView>('home');

  // Literature state
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [selectedJournal, setSelectedJournal] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'title'>('newest');
  const [oaOnly, setOaOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('soybean_bookmarks') || '[]');
    } catch {
      return [];
    }
  });
  const [activePaper, setActivePaper] = useState<LiteraturePaper | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showSuggestModal, setShowSuggestModal] = useState(false);
  const [suggestText, setSuggestText] = useState('');
  const [suggestCopied, setSuggestCopied] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const importSavedRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem('soybean_bookmarks', JSON.stringify(bookmarks));
    } catch {
      // ignore storage errors
    }
  }, [bookmarks]);

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const copyCitation = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const exportSavedList = () => {
    const blob = new Blob([JSON.stringify(bookmarks, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'soybean_saved_papers.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importSavedList = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          const validIds = parsed.filter((x): x is string => typeof x === 'string');
          setBookmarks((prev) => Array.from(new Set([...prev, ...validIds])));
        }
      } catch {
        // ignore invalid JSON
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const exportAllBibtex = () => {
    const content = filteredPapers.map(toBibtex).join('\n\n');
    const blob = new Blob([content], { type: 'application/x-bibtex;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'soybean_verified_literature.bib';
    a.click();
    URL.revokeObjectURL(url);
  };

  const years = useMemo(
    () =>
      Array.from(new Set(papers.map((p) => p.year).filter((y): y is number => y !== null))).sort(
        (a, b) => b - a,
      ),
    [],
  );
  const topics = useMemo(() => Array.from(new Set(papers.flatMap((p) => p.topics))).sort(), []);
  const journals = useMemo(() => Array.from(new Set(papers.map((p) => p.journal).filter(Boolean))).sort(), []);
  const oaCount = useMemo(() => papers.filter((p) => p.open_access_verified).length, []);

  const filteredPapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = papers.filter((p) => {
      if (savedOnly && !bookmarks.includes(p.id)) return false;
      if (oaOnly && !p.open_access_verified) return false;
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
        (p.pmid ?? '').toLowerCase().includes(q) ||
        p.topics.some((t) => t.toLowerCase().includes(q)) ||
        (p.keywords ?? []).some((k) => k.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'newest') {
        return (b.date_published_online || String(b.year ?? '')).localeCompare(
          a.date_published_online || String(a.year ?? ''),
        );
      }
      if (sortBy === 'oldest') {
        return (a.date_published_online || String(a.year ?? '')).localeCompare(
          b.date_published_online || String(b.year ?? ''),
        );
      }
      return a.title.localeCompare(b.title);
    });
  }, [searchQuery, savedOnly, oaOnly, bookmarks, selectedYear, selectedTopic, selectedJournal, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredPapers.length / PAPERS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagePapers = filteredPapers.slice(
    (safePage - 1) * PAPERS_PER_PAGE,
    safePage * PAPERS_PER_PAGE,
  );

  const pageNumbers = useMemo(() => {
    const maxButtons = 5;
    let start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [safePage, totalPages]);

  const openLiteratureWithTopic = (topic?: string) => {
    if (topic) {
      setSelectedTopic(topic);
      setPage(1);
    }
    setActiveNav('literature');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--page-bg)] p-2.5 text-[var(--text-primary)] sm:p-4">
        <div className="mx-auto max-w-[1440px] space-y-4">
          {/* TOP HEADER */}
          <section className="panel-card overflow-hidden rounded-2xl">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--nav-bg)] px-5 py-3">
              <button
                type="button"
                onClick={() => setActiveNav('home')}
                className="flex items-center gap-3 text-left cursor-pointer"
              >
                <SoybeanLeafLogo />
                <div className="leading-tight">
                  <h1 className="font-serif-heading text-[17px] font-bold text-[var(--text-primary)]">
                    Open Soybean Genetics Knowledge Base
                  </h1>
                  <p className="text-[11px] italic text-[var(--text-muted)]">
                    Glycine max Verified Literature Archive · Linked with SoybeanQTLdb v1.0
                  </p>
                </div>
              </button>

              <nav className="flex flex-wrap items-center gap-1.5" aria-label="Primary navigation">
                <NavButton
                  active={activeNav === 'home'}
                  onClick={() => setActiveNav('home')}
                  icon={<Home className="h-3.5 w-3.5" />}
                  label="Home"
                />
                <NavButton
                  active={activeNav === 'literature'}
                  onClick={() => setActiveNav('literature')}
                  icon={<BookOpen className="h-3.5 w-3.5" />}
                  label={`Literature (${papers.length})`}
                />
                <NavButton
                  active={activeNav === 'soyqtldb'}
                  onClick={() => setActiveNav('soyqtldb')}
                  icon={<GitBranch className="h-3.5 w-3.5" />}
                  label="QTL & GWAS (soyQTLdb)"
                />
                <NavButton
                  active={activeNav === 'methodology'}
                  onClick={() => setActiveNav('methodology')}
                  icon={<ShieldCheck className="h-3.5 w-3.5" />}
                  label="Methodology"
                />
                <NavButton
                  active={activeNav === 'about'}
                  onClick={() => setActiveNav('about')}
                  icon={<Info className="h-3.5 w-3.5" />}
                  label="About"
                />
              </nav>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav('literature');
                    setTimeout(() => searchRef.current?.focus(), 60);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                  aria-label="Focus literature search"
                >
                  <Search className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDark((d) => !d)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--forest)] text-white hover:bg-[var(--forest-hover)] cursor-pointer"
                  aria-label="Toggle theme"
                >
                  {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
            </header>
          </section>

          {/* HOME VIEW */}
          {activeNav === 'home' && (
            <HomeSection
              papers={papers}
              onOpenLiterature={openLiteratureWithTopic}
              onOpenSoyQtlDb={() => {
                setActiveNav('soyqtldb');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenMethodology={() => {
                setActiveNav('methodology');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenAbout={() => {
                setActiveNav('about');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onReadPaper={(paper) => setActivePaper(paper)}
            />
          )}

          {/* LITERATURE ARCHIVE VIEW */}
          {activeNav === 'literature' && (
            <section className="panel-card overflow-hidden rounded-2xl">
              <div className="botanical-bg px-5 pt-7 pb-5 sm:px-7">
                <div className="grid items-end gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <h2 className="font-serif-heading text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[2.25rem]">
                      Verified Soybean Literature Archive
                    </h2>
                    <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                      {papers.length} <em>Glycine max</em> publications cross-verified via NCBI PubMed XML and Crossref DOI metadata. Unverified and rejected records are excluded from public view.
                    </p>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setSearchQuery(searchInput);
                        setPage(1);
                      }}
                      className="mt-5 flex overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--surface)] shadow-xs"
                    >
                      <div className="flex flex-1 items-center gap-2.5 px-4">
                        <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                        <input
                          ref={searchRef}
                          type="text"
                          value={searchInput}
                          onChange={(e) => {
                            setSearchInput(e.target.value);
                            setSearchQuery(e.target.value);
                            setPage(1);
                          }}
                          placeholder="Search title, author, abstract, DOI, PMID, topic, or keyword..."
                          className="w-full bg-transparent py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="bg-[var(--forest)] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--forest-hover)] cursor-pointer"
                      >
                        Search
                      </button>
                    </form>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      <FilterSelect
                        icon={<Calendar className="h-3.5 w-3.5" />}
                        value={selectedYear}
                        onChange={(v) => {
                          setSelectedYear(v);
                          setPage(1);
                        }}
                        defaultLabel="Year: All"
                        options={years.map((y) => ({ value: String(y), label: `Year: ${y}` }))}
                      />
                      <FilterSelect
                        icon={<Tag className="h-3.5 w-3.5" />}
                        value={selectedTopic}
                        onChange={(v) => {
                          setSelectedTopic(v);
                          setPage(1);
                        }}
                        defaultLabel="Topic: All"
                        options={topics.map((t) => ({ value: t, label: t }))}
                      />
                      <FilterSelect
                        icon={<Landmark className="h-3.5 w-3.5" />}
                        value={selectedJournal}
                        onChange={(v) => {
                          setSelectedJournal(v);
                          setPage(1);
                        }}
                        defaultLabel="Journal: All"
                        options={journals.map((j) => ({ value: j, label: j }))}
                      />
                      <FilterSelect
                        icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                        value={sortBy}
                        onChange={(v) => setSortBy(v as 'newest' | 'oldest' | 'title')}
                        defaultLabel="Sort: Newest"
                        includeDefault={false}
                        options={[
                          { value: 'newest', label: 'Sort: Newest' },
                          { value: 'oldest', label: 'Sort: Oldest' },
                          { value: 'title', label: 'Sort: Title (A–Z)' },
                        ]}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setOaOnly((v) => !v);
                          setPage(1);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                          oaOnly
                            ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]'
                        }`}
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        PMC Open Access
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSavedOnly((v) => !v);
                          setPage(1);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                          savedOnly
                            ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" fill={savedOnly ? 'currentColor' : 'none'} />
                        Saved ({bookmarks.length})
                      </button>
                      <button
                        type="button"
                        disabled={bookmarks.length === 0}
                        onClick={exportSavedList}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] disabled:opacity-40 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export Saved
                      </button>
                      <button
                        type="button"
                        onClick={() => importSavedRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Import Saved
                      </button>
                      <input
                        ref={importSavedRef}
                        type="file"
                        accept=".json,application/json"
                        onChange={importSavedList}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={exportAllBibtex}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export BibTeX
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowSuggestModal(true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--forest)] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--forest-hover)] cursor-pointer"
                      >
                        + Suggest Record
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    <div
                      className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] backdrop-blur-md sm:grid-cols-3 sm:divide-y-0"
                      style={{ backgroundColor: 'var(--stat-glass)' }}
                    >
                      <StatCell icon={<CheckCircle2 className="h-5 w-5" />} value={papers.length} label="VERIFIED Papers" />
                      <StatCell icon={<Unlock className="h-5 w-5" />} value={oaCount} label="PMC Open Access" />
                      <StatCell icon={<Tag className="h-5 w-5" />} value={topics.length} label="Controlled Topics" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 pt-2 pb-4 sm:px-7">
                <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                  <table className="w-full min-w-[1120px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--table-head)] text-[11px] font-semibold text-[var(--text-primary)]">
                        <th className="w-10 px-3 py-2.5 text-center">#</th>
                        <th className="w-20 px-3 py-2.5">Date</th>
                        <th className="w-[21%] px-3 py-2.5">Title</th>
                        <th className="w-[10%] px-3 py-2.5">Authors</th>
                        <th className="w-[11%] px-3 py-2.5">Journal</th>
                        <th className="w-[13%] px-3 py-2.5">Topics</th>
                        <th className="w-[12%] px-3 py-2.5">Sources</th>
                        <th className="w-[10%] px-3 py-2.5">Status</th>
                        <th className="w-[11%] px-3 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {pagePapers.map((paper, idx) => {
                        const rowNum = (safePage - 1) * PAPERS_PER_PAGE + idx + 1;
                        const isSaved = bookmarks.includes(paper.id);
                        const dateInfo = formatDateBadge(paper);
                        return (
                          <tr key={paper.id} className="align-middle transition-colors hover:bg-[var(--table-hover)]">
                            <td className="px-3 py-3 text-center text-[var(--text-muted)]">{rowNum}</td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <span className="font-semibold text-[var(--text-primary)]">{dateInfo.primary}</span>
                              {dateInfo.note && (
                                <span className="block text-[10px] text-[var(--text-muted)]">{dateInfo.note}</span>
                              )}
                            </td>
                            <td className="px-3 py-3 font-semibold leading-snug text-[var(--text-primary)]">
                              {paper.title}
                            </td>
                            <td className="px-3 py-3 text-[var(--text-secondary)]">
                              {shortAuthors(paper.authors)}
                            </td>
                            <td className="px-3 py-3 italic text-[var(--text-secondary)]">
                              {paper.journal || 'Not reported'}
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex flex-wrap gap-1">
                                {paper.topics.slice(0, 2).map((t) => (
                                  <button
                                    key={t}
                                    type="button"
                                    onClick={() => {
                                      setSelectedTopic(t);
                                      setPage(1);
                                    }}
                                    className="rounded-full bg-[var(--badge-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--badge-text)] hover:opacity-85 cursor-pointer"
                                  >
                                    {t}
                                  </button>
                                ))}
                              </div>
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <div className="flex flex-col gap-1">
                                {paper.doi && (
                                  <a
                                    href={`https://doi.org/${paper.doi}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    title={paper.doi}
                                    className="inline-flex w-fit items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--link)] hover:border-[var(--botanical)] hover:underline"
                                  >
                                    <Link2 className="h-3 w-3 shrink-0" />
                                    DOI ↗
                                  </a>
                                )}
                                {paper.source_url && (
                                  <a
                                    href={paper.source_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex w-fit items-center gap-1 text-[10px] font-semibold text-[var(--botanical)] hover:underline"
                                  >
                                    {paper.source_database || 'Source'} {paper.source_id} ↗
                                  </a>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <div className="flex flex-col gap-1">
                                <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[var(--oa-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--oa-text)]">
                                  <CheckCircle2 className="h-2.5 w-2.5" />
                                  VERIFIED
                                </span>
                                {paper.open_access_verified && paper.open_access_url ? (
                                  <a
                                    href={paper.open_access_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex w-fit items-center gap-1 text-[10px] font-medium text-[var(--botanical)] hover:underline"
                                  >
                                    <Unlock className="h-2.5 w-2.5" />
                                    PMC Full Text
                                  </a>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                                    <Lock className="h-2.5 w-2.5" />
                                    Publisher
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => copyCitation(paper.id, toBibtex(paper))}
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--botanical)] cursor-pointer"
                                  title="Copy BibTeX"
                                  aria-label="Copy BibTeX"
                                >
                                  {copiedId === paper.id ? (
                                    <Check className="h-3.5 w-3.5 text-[var(--botanical)]" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleBookmark(paper.id)}
                                  className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                                    isSaved
                                      ? 'border-[var(--forest)] bg-[var(--badge-bg)] text-[var(--forest)]'
                                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--botanical)]'
                                  }`}
                                  title={isSaved ? 'Remove bookmark' : 'Bookmark paper'}
                                  aria-label="Bookmark paper"
                                >
                                  <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActivePaper(paper)}
                                  className="rounded-md bg-[var(--forest)] px-2.5 py-1.5 text-[11px] font-semibold text-white whitespace-nowrap hover:bg-[var(--forest-hover)] cursor-pointer"
                                >
                                  View Abstract
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {pagePapers.length === 0 && (
                        <tr>
                          <td colSpan={9} className="py-10 text-center text-sm text-[var(--text-muted)]">
                            No verified papers match your current search or filter settings.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <p>
                    {filteredPapers.length === 0
                      ? 'Showing 0 papers'
                      : `Showing ${(safePage - 1) * PAPERS_PER_PAGE + 1}–${Math.min(
                          safePage * PAPERS_PER_PAGE,
                          filteredPapers.length,
                        )} of ${filteredPapers.length} verified papers`}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] disabled:opacity-40 cursor-pointer"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    {pageNumbers.map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        className={`flex h-7 min-w-7 items-center justify-center rounded-md border px-2 text-xs font-semibold cursor-pointer ${
                          num === safePage
                            ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--botanical)]'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] disabled:opacity-40 cursor-pointer"
                      aria-label="Next page"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* PART 2: SOYQTLDB COORDINATION & INTEGRATION VIEW */}
          {activeNav === 'soyqtldb' && (
            <div className="space-y-4">
              <section className="panel-card botanical-bg rounded-2xl p-6 sm:p-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--botanical)]">
                  Part 2 · Coordinated Lab Database
                </p>
                <h2 className="font-serif-heading mt-1 text-3xl font-bold text-[var(--text-primary)]">
                  QTL &amp; GWAS Catalogue — Integrated with SoybeanQTLdb v1.0
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                  To respect ongoing work and avoid duplicating records, this platform coordinates directly with Lohani Lab&apos;s live, curated{' '}
                  <strong>SoybeanQTLdb v1.0</strong> rather than maintaining a separate copy of QTL and GWAS tables.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href={SOYQTLDB_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-[var(--forest)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--forest-hover)]"
                  >
                    Launch SoybeanQTLdb v1.0
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <a
                    href={SOYQTLDB_REPO}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)]"
                  >
                    Inspect soyQTLdb Repository
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </section>

              {/* Honest Audit Quarantine Notice */}
              <section className="rounded-2xl border border-amber-600/35 bg-amber-50/90 p-5 text-xs leading-relaxed text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
                  <div>
                    <h3 className="text-sm font-bold">Audit Disclosure: Legacy Prototype Rows Quarantined</h3>
                    <p className="mt-1">
                      During our Crossref DOI verification audit on <strong>2026-12-26</strong>, the 44 legacy prototype rows previously held in local <code>qtl.csv</code> (22 rows) and <code>gwas.csv</code> (22 rows) were found to contain <strong>12 HTTP 404 DOIs</strong> and <strong>16 DOIs resolving to unrelated non-soybean articles</strong> (only 2 DOIs matched soybean studies, with unverified numeric statistics). Under our zero-hallucination policy, all 44 rows were quarantined to <code>data/audit/rejected_legacy_qtl_gwas/</code> and removed from public display.
                    </p>
                  </div>
                </div>
              </section>

              {/* Verified SoybeanQTLdb Coverage */}
              <section className="panel-card rounded-2xl p-6">
                <h3 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
                  Verified Coverage of SoybeanQTLdb v1.0 (from lohanilab/soyQTLdb README)
                </h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ['7,674', 'Published QTL records'],
                    ['8,987', 'GWAS associations'],
                    ['1,888', 'Screened / linked publications'],
                    ['457 / 49', 'Meta-QTL / QTL hotspots'],
                    ['269', 'Cloned soybean genes'],
                    ['26 / 8,685', 'Genetic maps / marker positions'],
                    ['16', 'Trait categories (1990–2026)'],
                    ['Wm82.a4', 'Unified reference assembly'],
                  ].map(([val, lbl]) => (
                    <div key={lbl} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                      <p className="font-serif-heading text-2xl font-bold text-[var(--forest)]">{val}</p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{lbl}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* METHODOLOGY & TRANSPARENCY VIEW */}
          {activeNav === 'methodology' && (
            <section className="panel-card space-y-6 rounded-2xl p-6 sm:p-8">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--botanical)]">
                  Scientific Transparency
                </p>
                <h2 className="font-serif-heading mt-1 text-3xl font-bold text-[var(--text-primary)]">
                  Curation Methodology &amp; Verification Policy
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                  Every public entry in this database must be traceable to an authentic publication or authoritative scientific database. AI is never treated as a scientific source.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <MethodCard
                  title="1. Official Data Sources"
                  body="Literature is retrieved strictly via documented APIs: NCBI PubMed E-utilities (esearch + efetch XML), Europe PMC REST API, and Crossref REST API for independent DOI metadata verification."
                />
                <MethodCard
                  title="2. Four-Tier Verification Status"
                  body="Every record is labeled VERIFIED, PARTIALLY VERIFIED, REQUIRES REVIEW, or REJECTED. Only VERIFIED records appear in the public archive. Partially verified and review-flagged items remain in data/review_queue.json."
                />
                <MethodCard
                  title="3. Online vs. Issue Publication Dates"
                  body="Online-ahead-of-print papers published in late 2026 may carry a 2027 print issue year. Both dates are preserved separately (date_published_online and date_issue) so recency is never distorted."
                />
                <MethodCard
                  title="4. Automated Discovery + Human Review Gate"
                  body="A weekly GitHub Actions workflow runs pipeline/ingest_literature.py --mode discover using a dynamic year window. Newly discovered papers enter the human review queue and are never auto-published."
                />
                <MethodCard
                  title="5. Duplicate & Relevance Filtering"
                  body="Records are deduplicated by normalized DOI, PMID, and normalized title. Off-target categories (dietary studies, animal feed/broiler trials, insect pest papers, corrigenda, and editorials) are rejected or queued for review."
                />
                <MethodCard
                  title="6. Audit Trail & Corrections"
                  body="Every rejection, quarantine, and approval is logged in data/audit/audit_log.json with timestamps, reasons, and source evidence. Historical records are never silently deleted."
                />
              </div>
            </section>
          )}

          {/* ABOUT VIEW */}
          {activeNav === 'about' && (
            <section className="panel-card rounded-2xl p-6 sm:p-8">
              <div className="grid items-center gap-6 md:grid-cols-12">
                <div className="flex flex-col items-center text-center md:col-span-4">
                  <img
                    src="/parth.jpg"
                    alt="Parth Sharma"
                    className="h-36 w-36 rounded-full border-4 border-[var(--forest)] object-cover shadow-md"
                  />
                  <h2 className="font-serif-heading mt-4 text-xl font-bold text-[var(--text-primary)]">
                    Parth Sharma
                  </h2>
                  <p className="text-xs font-semibold text-[var(--botanical)]">
                    Intern / Project Developer
                  </p>
                </div>
                <div className="space-y-3 md:col-span-8">
                  <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
                    About This Knowledge Base
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    The <strong>Open Soybean Genetics Knowledge Base</strong> currently hosts <strong>{papers.length} independently verified</strong> <em>Glycine max</em> research papers sourced from NCBI PubMed and cross-checked with Crossref.
                  </p>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    Developed under the academic guidance of <strong>Dr. Neeta Lohani</strong>, Department of Biotechnology, Thapar Institute of Engineering &amp; Technology, Patiala, Punjab, India.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2 text-xs font-semibold">
                    <a href={LOHANILAB_URL} target="_blank" rel="noreferrer" className="text-[var(--botanical)] hover:underline">
                      Lohani Lab ↗
                    </a>
                    <a href={SOYQTLDB_URL} target="_blank" rel="noreferrer" className="text-[var(--botanical)] hover:underline">
                      SoybeanQTLdb v1.0 ↗
                    </a>
                    <a href={OPENTALEFFECTORS_URL} target="_blank" rel="noreferrer" className="text-[var(--botanical)] hover:underline">
                      openTALeffectors (Reference Model) ↗
                    </a>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* ABSTRACT & PROVENANCE MODAL */}
        {activePaper && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setActivePaper(null)}
          >
            <div
              className="panel-card relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setActivePaper(null)}
                className="absolute top-4 right-4 rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
                aria-label="Close abstract"
              >
                <X className="h-4.5 w-4.5" />
              </button>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--oa-bg)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--oa-text)]">
                  <CheckCircle2 className="h-3 w-3" />
                  VERIFIED
                </span>
                <span className="italic text-[var(--text-secondary)]">{activePaper.journal}</span>
                <span className="font-semibold text-[var(--text-muted)]">· {activePaper.year ?? 'n.d.'}</span>
              </div>
              <h3 className="font-serif-heading mt-2 text-xl font-bold text-[var(--text-primary)]">
                {activePaper.title}
              </h3>
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">{activePaper.authors.join(', ')}</p>

              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3 text-[11px] sm:grid-cols-3">
                <div>
                  <span className="text-[var(--text-muted)]">Source:</span>{' '}
                  <strong>{activePaper.source_database || 'Not reported'}</strong>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">Accession:</span>{' '}
                  <strong>{activePaper.source_id || 'Not reported'}</strong>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">Last Verified:</span>{' '}
                  <strong>{activePaper.last_verified || 'Not reported'}</strong>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">Online Date:</span>{' '}
                  <strong>{activePaper.date_published_online || 'Not reported'}</strong>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">Issue Date:</span>{' '}
                  <strong>{activePaper.date_issue || 'Not reported'}</strong>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">Crossref Match:</span>{' '}
                  <strong>
                    {activePaper.evidence?.crossref_title_match != null
                      ? `${activePaper.evidence.crossref_title_match}`
                      : 'Not reported'}
                  </strong>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                {activePaper.abstract || 'Abstract not reported.'}
              </p>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => copyCitation(`${activePaper.id}-bib`, toBibtex(activePaper))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedId === `${activePaper.id}-bib` ? 'Copied BibTeX!' : 'Copy BibTeX'}
                </button>
                <button
                  type="button"
                  onClick={() => copyCitation(`${activePaper.id}-ris`, toRis(activePaper))}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                >
                  {copiedId === `${activePaper.id}-ris` ? 'Copied RIS!' : 'Copy RIS'}
                </button>
                {activePaper.doi && (
                  <a
                    href={`https://doi.org/${activePaper.doi}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-[var(--forest)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Open DOI ↗
                  </a>
                )}
                {activePaper.source_url && (
                  <a
                    href={activePaper.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--botanical)]"
                  >
                    View on {activePaper.source_database || 'Source'} ↗
                  </a>
                )}
                {activePaper.open_access_verified && activePaper.open_access_url && (
                  <a
                    href={activePaper.open_access_url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    PMC Open Access ↗
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SUGGEST RECORD MODAL */}
        {showSuggestModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowSuggestModal(false)}
          >
            <div
              className="panel-card relative w-full max-w-lg rounded-2xl p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowSuggestModal(false)}
                className="absolute top-4 right-4 rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
                aria-label="Close suggest modal"
              >
                <X className="h-4.5 w-4.5" />
              </button>
              <h3 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
                Suggest a Verified Soybean Publication
              </h3>
              <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                Provide the PMID or DOI and a short note explaining its relevance to <em>Glycine max</em> genetics. Submissions enter human review before publishing.
              </p>
              <textarea
                rows={4}
                value={suggestText}
                onChange={(e) => setSuggestText(e.target.value)}
                placeholder="e.g., PMID / DOI, title, and why it is relevant to soybean molecular biology, QTL, or GWAS..."
                className="mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--text-primary)] focus:outline-none"
              />
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(suggestText);
                    setSuggestCopied(true);
                    setTimeout(() => setSuggestCopied(false), 1800);
                  }}
                  className="rounded-lg bg-[var(--forest)] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  {suggestCopied ? 'Copied!' : 'Copy Submission'}
                </button>
              </div>
            </div>
          </div>
        )}

        <SoyGeneAssistant
          papers={papers}
          onNavigateLiterature={(q) => {
            if (q) {
              setSearchInput(q);
              setSearchQuery(q);
              setPage(1);
            }
            setActiveNav('literature');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNavigateSoyQtlDb={() => {
            setActiveNav('soyqtldb');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNavigateMethodology={() => {
            setActiveNav('methodology');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </div>
    </MotionConfig>
  );
}

function NavButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
        active
          ? 'bg-[var(--forest)] text-white'
          : 'text-[var(--text-primary)] hover:bg-[var(--surface-soft)]'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function StatCell({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-3 py-3 text-center">
      <div className="mb-1 text-[var(--forest)]">{icon}</div>
      <div className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">{value}</div>
      <div className="mt-0.5 text-[11px] leading-tight text-[var(--text-secondary)]">{label}</div>
    </div>
  );
}

function MethodCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4.5">
      <h3 className="text-sm font-bold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{body}</p>
    </div>
  );
}

function FilterSelect({
  icon,
  value,
  onChange,
  defaultLabel,
  options,
  includeDefault = true,
}: {
  icon: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  defaultLabel: string;
  options: { value: string; label: string }[];
  includeDefault?: boolean;
}) {
  return (
    <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]">
      <span className="text-[var(--text-muted)]">{icon}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="max-w-[160px] bg-transparent font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer"
      >
        {includeDefault && <option value="all">{defaultLabel}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default App;

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart2,
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Dna,
  GitBranch,
  GitCompare,
  Home,
  Info,
  Landmark,
  Link2,
  Lock,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  Tag,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import literatureData from './data/literature.json';
import qtlData from './data/qtl.json';
import gwasData from './data/gwas.json';
import { HomeSection } from './components/HomeSection';
import { SoyGeneAssistant } from './components/SoyGeneAssistant';
import type { GWASRecord, LiteraturePaper, QTLRecord } from './types';

const papers = literatureData as LiteraturePaper[];
const qtls = qtlData as QTLRecord[];
const gwasList = gwasData as GWASRecord[];

const ALL_CHROMOSOMES = Array.from(
  { length: 20 },
  (_, i) => `Gm${String(i + 1).padStart(2, '0')}`,
);

const PAPERS_PER_PAGE = 4;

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

function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const val = String(r[h] ?? '');
          return val.includes(',') || val.includes('"') ? `"${val.replace(/"/g, '""')}"` : val;
        })
        .join(','),
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function toBibtex(paper: LiteraturePaper): string {
  const firstAuthor = (paper.authors[0] || 'Unknown').split(/\s+/).pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'Unknown';
  const key = `${firstAuthor}${paper.year ?? 'nd'}`;
  return [
    `@article{${key},`,
    `  title = {${paper.title}},`,
    `  author = {${paper.authors.join(' and ')}},`,
    `  journal = {${paper.journal}},`,
    `  year = {${paper.year ?? ''}},`,
    paper.doi ? `  doi = {${paper.doi}},` : null,
    `}`,
  ].filter(Boolean).join('\n');
}

function toRis(paper: LiteraturePaper): string {
  return [
    'TY  - JOUR',
    `TI  - ${paper.title}`,
    ...paper.authors.map((a) => `AU  - ${a}`),
    `JO  - ${paper.journal}`,
    paper.year ? `PY  - ${paper.year}` : null,
    paper.doi ? `DO  - ${paper.doi}` : null,
    'ER  - ',
  ].filter(Boolean).join('\n');
}

function extractGeneId(raw: string): string | null {
  const m = raw.trim().match(/^(Glyma\.[0-9A-Za-z.]+)/);
  return m ? m[1] : null;
}

function shortAuthors(authors: string[]): string {
  if (!authors || authors.length === 0) return 'Not reported';
  const last = authors[0].split(/\s+/).pop() || authors[0];
  return authors.length > 1 ? `${last} et al.` : last;
}

export function App() {
  const [dark, setDark] = useState(false);
  const [activeNav, setActiveNav] = useState<'home' | 'literature' | 'qtl' | 'gwas' | 'about'>('home');

  // Literature state
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [selectedJournal, setSelectedJournal] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'title'>('newest');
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

  // QTL & GWAS Catalogue state
  const [catTab, setCatTab] = useState<'qtl' | 'gwas'>('qtl');
  const [selectedChr, setSelectedChr] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [minScore, setMinScore] = useState('');
  const [compareQtlIds, setCompareQtlIds] = useState<string[]>([]);
  const [compareGwasIds, setCompareGwasIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showSuggestModal, setShowSuggestModal] = useState(false);
  const [suggestText, setSuggestText] = useState('');
  const [suggestCopied, setSuggestCopied] = useState(false);

  // Genome Explorer state
  const [genomeChr, setGenomeChr] = useState('Gm01');

  const searchRef = useRef<HTMLInputElement>(null);
  const importSavedRef = useRef<HTMLInputElement>(null);
  const litSectionRef = useRef<HTMLElement>(null);
  const catSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    localStorage.setItem('soybean_bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const copyCitation = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const toggleCompareQtl = (id: string) => {
    setCompareQtlIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-3)));
  };

  const toggleCompareGwas = (id: string) => {
    setCompareGwasIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-3)));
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

  const exportAllBibtex = () => {
    const content = filteredPapers.map(toBibtex).join('\n\n');
    const blob = new Blob([content], { type: 'application/x-bibtex;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'soybean_literature.bib';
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

  const years = useMemo(
    () => Array.from(new Set(papers.map((p) => p.year).filter((y): y is number => y !== null))).sort((a, b) => b - a),
    [],
  );
  const topics = useMemo(() => Array.from(new Set(papers.flatMap((p) => p.topics))).sort(), []);
  const journals = useMemo(() => Array.from(new Set(papers.map((p) => p.journal).filter(Boolean))).sort(), []);
  const categories = useMemo(
    () =>
      Array.from(
        new Set([...qtls.map((q) => q.trait_category), ...gwasList.map((g) => g.trait_category)]),
      ).sort(),
    [],
  );

  const filteredPapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = papers.filter((p) => {
      if (savedOnly && !bookmarks.includes(p.id)) return false;
      if (selectedYear !== 'all' && String(p.year) !== selectedYear) return false;
      if (selectedTopic !== 'all' && !p.topics.includes(selectedTopic)) return false;
      if (selectedJournal !== 'all' && p.journal !== selectedJournal) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.abstract.toLowerCase().includes(q) ||
        p.authors.some((a) => a.toLowerCase().includes(q)) ||
        p.journal.toLowerCase().includes(q) ||
        p.doi.toLowerCase().includes(q) ||
        p.topics.some((t) => t.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'newest') return (b.year ?? 0) - (a.year ?? 0);
      if (sortBy === 'oldest') return (a.year ?? 0) - (b.year ?? 0);
      return a.title.localeCompare(b.title);
    });
  }, [searchQuery, savedOnly, bookmarks, selectedYear, selectedTopic, selectedJournal, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredPapers.length / PAPERS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagePapers = filteredPapers.slice(
    (safePage - 1) * PAPERS_PER_PAGE,
    safePage * PAPERS_PER_PAGE,
  );

  const filteredQtls = useMemo(() => {
    const min = minScore ? parseFloat(minScore) : null;
    return qtls.filter((q) => {
      if (selectedChr !== 'all' && q.chromosome !== selectedChr) return false;
      if (selectedCategory !== 'all' && q.trait_category !== selectedCategory) return false;
      if (min !== null && !Number.isNaN(min) && (q.lod_score ?? 0) < min) return false;
      return true;
    });
  }, [selectedChr, selectedCategory, minScore]);

  const filteredGwas = useMemo(() => {
    const min = minScore ? parseFloat(minScore) : null;
    return gwasList.filter((g) => {
      if (selectedChr !== 'all' && g.chromosome !== selectedChr) return false;
      if (selectedCategory !== 'all' && g.trait_category !== selectedCategory) return false;
      if (min !== null && !Number.isNaN(min) && g.minus_log10_p < min) return false;
      return true;
    });
  }, [selectedChr, selectedCategory, minScore]);

  const maxCoord = useMemo(() => {
    const vals = [
      ...qtls.map((q) => q.end_pos ?? 0),
      ...gwasList.map((g) => g.position),
    ];
    return Math.max(...vals, 52_000_000);
  }, []);

  const genomeQtls = useMemo(() => qtls.filter((q) => q.chromosome === genomeChr), [genomeChr]);
  const genomeGwas = useMemo(() => gwasList.filter((g) => g.chromosome === genomeChr), [genomeChr]);
  const notableTrait = genomeQtls[0]?.trait ?? genomeGwas[0]?.trait ?? 'None reported';
  const notableLocation = genomeQtls[0]
    ? `${((genomeQtls[0].start_pos ?? 0) / 1e6).toFixed(2)} – ${((genomeQtls[0].end_pos ?? 0) / 1e6).toFixed(2)} Mb`
    : genomeGwas[0]
      ? `${(genomeGwas[0].position / 1e6).toFixed(2)} Mb`
      : 'Not reported';

  const openCatalogue = (tab: 'qtl' | 'gwas', chr = 'all') => {
    setCatTab(tab);
    setSelectedChr(chr);
    setActiveNav(tab);
  };

  const pageNumbers = useMemo(() => {
    const maxButtons = 5;
    let start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [safePage, totalPages]);

  return (
    <div className="min-h-screen bg-[var(--page-bg)] p-2.5 text-[var(--text-primary)] sm:p-4">
      <div className="mx-auto max-w-[1440px] space-y-4">
        {/* TOP HEADER */}
        <section className="panel-card overflow-hidden rounded-2xl">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--nav-bg)] px-5 py-3">
            <div className="flex items-center gap-3">
              <SoybeanLeafLogo />
              <div className="leading-tight">
                <h1 className="font-serif-heading text-[17px] font-bold text-[var(--text-primary)]">
                  Open Soybean Genetics Knowledge Base
                </h1>
                <p className="text-[11px] italic text-[var(--text-muted)]">
                  Glycine max Literature Archive, QTL Catalogue &amp; GWAS Catalogue
                </p>
              </div>
            </div>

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
                active={activeNav === 'qtl'}
                onClick={() => openCatalogue('qtl', selectedChr)}
                icon={<GitBranch className="h-3.5 w-3.5" />}
                label={`QTL Catalogue (${qtls.length})`}
              />
              <NavButton
                active={activeNav === 'gwas'}
                onClick={() => openCatalogue('gwas', selectedChr)}
                icon={<BarChart2 className="h-3.5 w-3.5" />}
                label={`GWAS Catalogue (${gwasList.length})`}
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
                  setTimeout(() => searchRef.current?.focus(), 50);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                aria-label="Focus search"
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
            qtls={qtls}
            gwasList={gwasList}
            onOpenLiterature={(topic) => {
              if (topic) {
                setSelectedTopic(topic);
                setPage(1);
              }
              setActiveNav('literature');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenCatalogue={(tab, chr = 'all') => {
              openCatalogue(tab, chr);
              if (chr !== 'all') setGenomeChr(chr);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAbout={() => {
              setActiveNav('about');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onReadPaper={(paper) => setActivePaper(paper)}
          />
        )}

        {/* LITERATURE VIEW */}
        {activeNav === 'literature' && (
        <section
          ref={litSectionRef}
          className="panel-card overflow-hidden rounded-2xl"
        >

          {/* Botanical Hero + Search + Filters + Stats Panel */}
          <div className="botanical-bg px-5 pt-7 pb-5 sm:px-7">
            <div className="grid items-end gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h2 className="font-serif-heading text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[2.4rem]">
                  Soybean Literature Archive
                </h2>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                  Explore {papers.length} curated research papers on <em>Glycine max</em> genetics, molecular biology and more.
                </p>

                {/* Wide Search Bar */}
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
                      placeholder="Search by title, author, abstract, DOI or topic..."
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

                {/* Horizontal Filter Row */}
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
                      setSavedOnly((v) => !v);
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      savedOnly
                        ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" fill={savedOnly ? 'currentColor' : 'none'} />
                    <span>Saved Only</span>
                    <span
                      className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                        savedOnly ? 'bg-white/30 justify-end' : 'bg-[var(--border-strong)] justify-start'
                      }`}
                    >
                      <span className="h-3 w-3 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={bookmarks.length === 0}
                    onClick={exportSavedList}
                    title="Export saved paper IDs as JSON"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export Saved</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => importSavedRef.current?.click()}
                    title="Import saved paper IDs from JSON"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Import Saved</span>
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
                    title="Download filtered papers as BibTeX (.bib)"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export BibTeX</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSuggestModal(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--forest)] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--forest-hover)] cursor-pointer"
                  >
                    <span>+ Suggest Record</span>
                  </button>
                </div>
              </div>

              {/* Right Statistics Panel over botanical background */}
              <div className="lg:col-span-5">
                <div
                  className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] backdrop-blur-md sm:grid-cols-4 sm:divide-y-0"
                  style={{ backgroundColor: 'var(--stat-glass)' }}
                >
                  <StatCell icon={<BookOpen className="h-5 w-5" />} value={papers.length} label="Curated Papers" />
                  <StatCell icon={<Dna className="h-5 w-5" />} value={qtls.length} label="QTL Records" />
                  <StatCell icon={<BarChart2 className="h-5 w-5" />} value={gwasList.length} label="GWAS Loci" />
                  <StatCell icon={<GitBranch className="h-5 w-5" />} value={20} label="Chromosomes (2n = 40)" />
                </div>
              </div>
            </div>
          </div>

          {/* LITERATURE DATA TABLE (Exact 10 columns) */}
          <div className="px-5 pt-2 pb-4 sm:px-7">
            <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
              <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--table-head)] text-[11px] font-semibold text-[var(--text-primary)]">
                    <th className="w-10 px-3 py-2.5 text-center">#</th>
                    <th className="w-14 px-3 py-2.5">Year</th>
                    <th className="w-[18%] px-3 py-2.5">Title</th>
                    <th className="w-[9%] px-3 py-2.5">Authors</th>
                    <th className="w-[10%] px-3 py-2.5">Journal</th>
                    <th className="w-[19%] px-3 py-2.5">Abstract</th>
                    <th className="w-[13%] px-3 py-2.5">Topics</th>
                    <th className="w-[11%] px-3 py-2.5">DOI</th>
                    <th className="w-[9%] px-3 py-2.5">Access</th>
                    <th className="w-[11%] px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {pagePapers.map((paper, idx) => {
                    const rowNum = (safePage - 1) * PAPERS_PER_PAGE + idx + 1;
                    const isSaved = bookmarks.includes(paper.id);
                    const isOA = Boolean(paper.open_access_url);
                    return (
                      <tr key={paper.id} className="align-middle transition-colors hover:bg-[var(--table-hover)]">
                        <td className="px-3 py-3 text-center text-[var(--text-muted)]">{rowNum}</td>
                        <td className="px-3 py-3 font-medium text-[var(--text-secondary)]">
                          {paper.year ?? '—'}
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
                        <td className="px-3 py-3 leading-relaxed text-[var(--text-secondary)]">
                          {paper.abstract
                            ? paper.abstract.length > 78
                              ? `${paper.abstract.slice(0, 78)}…`
                              : paper.abstract
                            : 'Not reported'}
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
                                {t.length > 18 ? `${t.slice(0, 18)}…` : t}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          {paper.doi ? (
                            <a
                              href={`https://doi.org/${paper.doi}`}
                              target="_blank"
                              rel="noreferrer"
                              title={paper.doi}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--link)] hover:border-[var(--botanical)] hover:underline"
                            >
                              <Link2 className="h-3 w-3 shrink-0" />
                              <span>Open DOI ↗</span>
                            </a>
                          ) : (
                            <span className="text-[var(--text-muted)]">Not reported</span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          {isOA ? (
                            <a
                              href={paper.open_access_url!}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full bg-[var(--oa-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--oa-text)] whitespace-nowrap"
                            >
                              <Unlock className="h-2.5 w-2.5" />
                              Open Access
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                              <Lock className="h-2.5 w-2.5" />
                              Publisher
                            </span>
                          )}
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
                              {copiedId === paper.id ? <Check className="h-3.5 w-3.5 text-[var(--botanical)]" /> : <Copy className="h-3.5 w-3.5" />}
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
                      <td colSpan={10} className="py-10 text-center text-sm text-[var(--text-muted)]">
                        No papers match your current search or filter settings.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
              <p>
                {filteredPapers.length === 0
                  ? 'Showing 0 papers'
                  : `Showing ${(safePage - 1) * PAPERS_PER_PAGE + 1}–${Math.min(
                      safePage * PAPERS_PER_PAGE,
                      filteredPapers.length,
                    )} of ${filteredPapers.length} papers`}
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

        {/* QTL & GWAS CATALOGUE + GENOME EXPLORER VIEW */}
        {(activeNav === 'qtl' || activeNav === 'gwas') && (
        <div className="space-y-4">
          {/* QTL & GWAS CATALOGUE */}
          <section ref={catSectionRef} className="panel-card overflow-hidden rounded-2xl">
            <div className="botanical-bg px-5 pt-5 pb-4">
              <div className="grid gap-4 sm:grid-cols-12">
                <div className="sm:col-span-8">
                  <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
                    QTL &amp; GWAS Catalogue
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Explore mapped QTLs and GWAS loci for key soybean traits.
                  </p>

                  {/* Chromosome buttons */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedChr('all')}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        selectedChr === 'all'
                          ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]'
                      }`}
                    >
                      All
                    </button>
                    {ALL_CHROMOSOMES.map((chr) => (
                      <button
                        key={chr}
                        type="button"
                        onClick={() => {
                          setSelectedChr(chr === selectedChr ? 'all' : chr);
                          setGenomeChr(chr);
                        }}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                          selectedChr === chr
                            ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--botanical)]'
                        }`}
                      >
                        {chr}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right Quick Filters Panel */}
                <div className="sm:col-span-4">
                  <div
                    className="space-y-2.5 rounded-xl border border-[var(--border)] p-3 backdrop-blur-md"
                    style={{ backgroundColor: 'var(--stat-glass)' }}
                  >
                    <p className="text-xs font-bold text-[var(--text-primary)]">Quick Filters</p>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      aria-label="Trait Category"
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                    >
                      <option value="all">Trait Category</option>
                      {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.5"
                      value={minScore}
                      onChange={(e) => setMinScore(e.target.value)}
                      placeholder="Min LOD / -log10(p)"
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        catTab === 'qtl'
                          ? downloadCsv('soybean_qtl_filtered.csv', filteredQtls as unknown as Record<string, unknown>[])
                          : downloadCsv('soybean_gwas_filtered.csv', filteredGwas as unknown as Record<string, unknown>[])
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--forest)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--forest-hover)] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export CSV
                    </button>
                    {((catTab === 'qtl' && compareQtlIds.length >= 2) || (catTab === 'gwas' && compareGwasIds.length >= 2)) && (
                      <button
                        type="button"
                        onClick={() => setShowCompareModal(true)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--botanical)] bg-[var(--badge-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--badge-text)] cursor-pointer"
                      >
                        <GitCompare className="h-3.5 w-3.5" />
                        Compare ({catTab === 'qtl' ? compareQtlIds.length : compareGwasIds.length})
                      </button>
                    )}
                    {(selectedChr !== 'all' || selectedCategory !== 'all' || minScore !== '') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedChr('all');
                          setSelectedCategory('all');
                          setMinScore('');
                        }}
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--botanical)] cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Catalogue Tabs */}
              <div className="mt-4 flex gap-1">
                <button
                  type="button"
                  onClick={() => setCatTab('qtl')}
                  className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-4 py-2 text-xs font-semibold cursor-pointer ${
                    catTab === 'qtl'
                      ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]'
                  }`}
                >
                  <Dna className="h-3.5 w-3.5" />
                  QTL Catalogue ({qtls.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCatTab('gwas')}
                  className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-4 py-2 text-xs font-semibold cursor-pointer ${
                    catTab === 'gwas'
                      ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]'
                  }`}
                >
                  <BarChart2 className="h-3.5 w-3.5" />
                  GWAS Catalogue ({gwasList.length})
                </button>
              </div>
            </div>

            <div className="px-5 pb-5">
              <div className="overflow-x-auto rounded-b-xl rounded-tr-xl border border-[var(--border)] bg-[var(--surface)]">
                {catTab === 'qtl' ? (
                  <table className="w-full min-w-[780px] border-collapse text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--table-head)] font-semibold text-[var(--text-primary)]">
                        <th className="px-2.5 py-2">#</th>
                        <th className="px-2.5 py-2">QTL ID</th>
                        <th className="px-2.5 py-2">Trait</th>
                        <th className="px-2.5 py-2">Category</th>
                        <th className="px-2.5 py-2">Chr</th>
                        <th className="px-2.5 py-2">Interval (bp)</th>
                        <th className="px-2.5 py-2">Flanking Markers</th>
                        <th className="px-2.5 py-2">LOD</th>
                        <th className="px-2.5 py-2">R² (%)</th>
                        <th className="px-2.5 py-2">Population</th>
                        <th className="px-2.5 py-2">DOI</th>
                        <th className="px-2.5 py-2 text-right">Compare</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {filteredQtls.map((q, i) => {
                        const isCmp = compareQtlIds.includes(q.qtl_id);
                        return (
                        <tr key={q.qtl_id} className="hover:bg-[var(--table-hover)]">
                          <td className="px-2.5 py-2 text-[var(--text-muted)]">{i + 1}</td>
                          <td className="px-2.5 py-2 font-semibold text-[var(--text-primary)] whitespace-nowrap">{q.qtl_id}</td>
                          <td className="px-2.5 py-2">{q.trait}</td>
                          <td className="px-2.5 py-2 whitespace-nowrap">{q.trait_category}</td>
                          <td className="px-2.5 py-2 font-medium">{q.chromosome}</td>
                          <td className="px-2.5 py-2 whitespace-nowrap">
                            {q.start_pos?.toLocaleString()} – {q.end_pos?.toLocaleString()}
                          </td>
                          <td className="px-2.5 py-2">{q.flanking_markers}</td>
                          <td className="px-2.5 py-2">
                            <div className="flex items-center gap-1.5 whitespace-nowrap">
                              <span className="font-semibold">{q.lod_score}</span>
                              <div className="h-1.5 w-10 overflow-hidden rounded-full bg-[var(--badge-bg)]">
                                <div
                                  className="h-full rounded-full bg-[var(--botanical)]"
                                  style={{ width: `${Math.min(100, ((q.lod_score ?? 0) / 20) * 100)}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-2.5 py-2">{q.r2_percent}</td>
                          <td className="px-2.5 py-2 whitespace-nowrap">{q.population}</td>
                          <td className="px-2.5 py-2 whitespace-nowrap">
                            {q.doi && (
                              <a
                                href={`https://doi.org/${q.doi}`}
                                target="_blank"
                                rel="noreferrer"
                                title={q.doi}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--link)] hover:border-[var(--botanical)] hover:underline"
                              >
                                <Link2 className="h-3 w-3 shrink-0" />
                                <span>Open DOI ↗</span>
                              </a>
                            )}
                          </td>
                          <td className="px-2.5 py-2 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => toggleCompareQtl(q.qtl_id)}
                              className={`rounded border px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                isCmp
                                  ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {isCmp ? 'Selected' : 'Compare'}
                            </button>
                          </td>
                        </tr>
                      );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full min-w-[780px] border-collapse text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--table-head)] font-semibold text-[var(--text-primary)]">
                        <th className="px-2.5 py-2">#</th>
                        <th className="px-2.5 py-2">GWAS ID</th>
                        <th className="px-2.5 py-2">SNP ID</th>
                        <th className="px-2.5 py-2">Trait</th>
                        <th className="px-2.5 py-2">Category</th>
                        <th className="px-2.5 py-2">Chr</th>
                        <th className="px-2.5 py-2">Position</th>
                        <th className="px-2.5 py-2">-log₁₀(p)</th>
                        <th className="px-2.5 py-2">MAF</th>
                        <th className="px-2.5 py-2">Candidate Genes</th>
                        <th className="px-2.5 py-2">DOI</th>
                        <th className="px-2.5 py-2 text-right">Compare</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {filteredGwas.map((g, i) => {
                        const geneId = g.candidate_genes ? extractGeneId(g.candidate_genes) : null;
                        const isCmp = compareGwasIds.includes(g.gwas_id);
                        return (
                        <tr key={g.gwas_id} className="hover:bg-[var(--table-hover)]">
                          <td className="px-2.5 py-2 text-[var(--text-muted)]">{i + 1}</td>
                          <td className="px-2.5 py-2 font-semibold whitespace-nowrap">
                            {g.gwas_id}
                            {qtls.some(
                              (q) =>
                                q.chromosome === g.chromosome &&
                                q.genome_build === g.genome_build &&
                                q.start_pos !== null &&
                                q.end_pos !== null &&
                                g.position >= q.start_pos &&
                                g.position <= q.end_pos,
                            ) && (
                              <span
                                className="ml-1.5 rounded bg-[var(--badge-bg)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--badge-text)]"
                                title="Falls inside a curated QTL interval on the same chromosome and genome build"
                              >
                                QTL Overlap
                              </span>
                            )}
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap">{g.snp_id}</td>
                          <td className="px-2.5 py-2">{g.trait}</td>
                          <td className="px-2.5 py-2 whitespace-nowrap">{g.trait_category}</td>
                          <td className="px-2.5 py-2 font-medium">{g.chromosome}</td>
                          <td className="px-2.5 py-2 whitespace-nowrap">{g.position.toLocaleString()}</td>
                          <td className="px-2.5 py-2">
                            <div className="flex items-center gap-1.5 whitespace-nowrap">
                              <span className="font-semibold">{g.minus_log10_p.toFixed(2)}</span>
                              <div className="h-1.5 w-10 overflow-hidden rounded-full bg-[var(--badge-bg)]">
                                <div
                                  className="h-full rounded-full bg-[#2b6cb0]"
                                  style={{ width: `${Math.min(100, (g.minus_log10_p / 18) * 100)}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-2.5 py-2">{g.maf}</td>
                          <td className="px-2.5 py-2">
                            {geneId ? (
                              <a
                                href={`https://www.soybase.org/tools/search/index.php?search_term=${encodeURIComponent(geneId)}`}
                                target="_blank"
                                rel="noreferrer"
                                title={`Search ${geneId} on SoyBase`}
                                className="font-mono text-[11px] text-[var(--botanical)] hover:underline"
                              >
                                {g.candidate_genes} ↗
                              </a>
                            ) : (
                              g.candidate_genes || 'Not reported'
                            )}
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap">
                            {g.doi && (
                              <a
                                href={`https://doi.org/${g.doi}`}
                                target="_blank"
                                rel="noreferrer"
                                title={g.doi}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--link)] hover:border-[var(--botanical)] hover:underline"
                              >
                                <Link2 className="h-3 w-3 shrink-0" />
                                <span>Open DOI ↗</span>
                              </a>
                            )}
                          </td>
                          <td className="px-2.5 py-2 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => toggleCompareGwas(g.gwas_id)}
                              className={`rounded border px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                isCmp
                                  ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {isCmp ? 'Selected' : 'Compare'}
                            </button>
                          </td>
                        </tr>
                      );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </section>

          {/* SOYBEAN GENOME EXPLORER */}
          <section className="panel-card botanical-bg rounded-2xl p-5">
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
              Soybean Genome Explorer
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Visualize QTLs and GWAS loci across 20 chromosomes.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-12">
              {/* Legend */}
              <div className="flex flex-wrap gap-3 text-[11px] font-medium text-[var(--text-secondary)] sm:col-span-2 sm:flex-col sm:gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2e7d4f]" /> QTL
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2b6cb0]" /> GWAS
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#d9822b]" /> Genes
                </span>
              </div>

              {/* Two-row 20 rounded vertical chromosomes */}
              <div className="sm:col-span-6">
                <div className="grid grid-cols-10 gap-1.5">
                  {ALL_CHROMOSOMES.map((chr, idx) => {
                    const cQtl = qtls.filter((q) => q.chromosome === chr);
                    const cGwas = gwasList.filter((g) => g.chromosome === chr);
                    const active = genomeChr === chr;
                    return (
                      <button
                        key={chr}
                        type="button"
                        onClick={() => setGenomeChr(chr)}
                        className="group flex flex-col items-center cursor-pointer"
                        title={`${chr}: ${cQtl.length} QTL · ${cGwas.length} GWAS`}
                      >
                        <span className={`mb-1 text-[9px] font-semibold ${active ? 'text-[var(--forest)]' : 'text-[var(--text-muted)]'}`}>
                          {idx === 0 || idx === 10 ? chr : String(idx + 1).padStart(2, '0')}
                        </span>
                        <div
                          className={`relative h-20 w-3.5 overflow-hidden rounded-full border transition-all ${
                            active
                              ? 'border-[var(--forest)] ring-2 ring-[var(--botanical)]/40 bg-[#d5e8d0]'
                              : 'border-[#9db897] bg-[#e5efe1] group-hover:border-[var(--botanical)]'
                          }`}
                        >
                          {/* QTL bands */}
                          {cQtl.map((q) => {
                            if (q.start_pos === null || q.end_pos === null) return null;
                            const top = (q.start_pos / maxCoord) * 100;
                            const height = Math.max(((q.end_pos - q.start_pos) / maxCoord) * 100, 12);
                            return (
                              <div
                                key={q.qtl_id}
                                className="absolute inset-x-0 bg-[#2e7d4f]/80"
                                style={{ top: `${Math.min(88, top)}%`, height: `${height}%` }}
                              />
                            );
                          })}
                          {/* GWAS markers */}
                          {cGwas.map((g) => (
                            <div
                              key={g.gwas_id}
                              className="absolute inset-x-0 h-1.5 bg-[#2b6cb0]"
                              style={{ top: `${Math.min(92, (g.position / maxCoord) * 100)}%` }}
                            />
                          ))}
                          {/* Candidate gene dot indicator when reported */}
                          {cGwas.some((g) => g.candidate_genes) && (
                            <div
                              className="absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#d9822b]"
                              style={{
                                top: `${Math.min(
                                  90,
                                  ((cGwas.find((g) => g.candidate_genes)?.position ?? 0) / maxCoord) * 100 + 4,
                                )}%`,
                              }}
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Selected Chromosome Info Card */}
              <div className="sm:col-span-4">
                <div
                  className="flex h-full flex-col justify-between rounded-xl border border-[var(--border)] p-3.5 backdrop-blur-md"
                  style={{ backgroundColor: 'var(--stat-glass)' }}
                >
                  <div className="space-y-2.5 text-xs">
                    <div>
                      <h3 className="text-lg font-bold text-[var(--text-primary)]">{genomeChr}</h3>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {genomeQtls.length} QTL · {genomeGwas.length} GWAS
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">Notable Trait:</p>
                      <p className="text-[var(--text-secondary)]">{notableTrait}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">Location:</p>
                      <p className="text-[var(--text-secondary)]">{notableLocation}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCatalogue(genomeQtls.length > 0 ? 'qtl' : 'gwas', genomeChr)}
                    className="mt-4 w-full rounded-lg bg-[var(--forest)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--forest-hover)] cursor-pointer"
                  >
                    View Details →
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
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
                  The <strong>Open Soybean Genetics Knowledge Base</strong> integrates {papers.length} curated <em>Glycine max</em> research papers, {qtls.length} QTL intervals, and {gwasList.length} GWAS loci across chromosomes Gm01–Gm20.
                </p>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  Developed under the academic guidance of <strong>Dr. Neeta Lohani</strong>, Department of Biotechnology, Thapar Institute of Engineering &amp; Technology, Patiala, Punjab, India.
                </p>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* ABSTRACT MODAL */}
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
              <span className="italic text-[var(--text-secondary)]">{activePaper.journal}</span>
              <span className="font-semibold text-[var(--text-muted)]">· {activePaper.year ?? 'n.d.'}</span>
            </div>
            <h3 className="font-serif-heading mt-2 text-xl font-bold text-[var(--text-primary)]">
              {activePaper.title}
            </h3>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">{activePaper.authors.join(', ')}</p>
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
              {activePaper.open_access_url && (
                <a
                  href={activePaper.open_access_url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
                >
                  Open Access Full Text ↗
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SIDE-BY-SIDE COMPARISON MODAL */}
      {showCompareModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowCompareModal(false)}
        >
          <div
            className="panel-card relative max-h-[85vh] w-full max-w-4xl overflow-y-auto rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowCompareModal(false)}
              className="absolute top-4 right-4 rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
              aria-label="Close comparison"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            <h3 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
              Side-by-Side {catTab === 'qtl' ? 'QTL' : 'GWAS'} Comparison
            </h3>
            <div className="mt-4 overflow-x-auto">
              {catTab === 'qtl' ? (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                      <th className="py-2 pr-4">QTL ID</th>
                      <th className="py-2 pr-4">Trait</th>
                      <th className="py-2 pr-4">Chr</th>
                      <th className="py-2 pr-4">Interval (bp)</th>
                      <th className="py-2 pr-4">LOD</th>
                      <th className="py-2 pr-4">R² (%)</th>
                      <th className="py-2 pr-4">Population</th>
                      <th className="py-2">Build</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {qtls.filter((q) => compareQtlIds.includes(q.qtl_id)).map((q) => (
                      <tr key={q.qtl_id}>
                        <td className="py-2.5 pr-4 font-bold">{q.qtl_id}</td>
                        <td className="py-2.5 pr-4">{q.trait}</td>
                        <td className="py-2.5 pr-4">{q.chromosome}</td>
                        <td className="py-2.5 pr-4">{q.start_pos?.toLocaleString()}–{q.end_pos?.toLocaleString()}</td>
                        <td className="py-2.5 pr-4">{q.lod_score}</td>
                        <td className="py-2.5 pr-4">{q.r2_percent}%</td>
                        <td className="py-2.5 pr-4">{q.population}</td>
                        <td className="py-2.5">{q.genome_build}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                      <th className="py-2 pr-4">GWAS ID</th>
                      <th className="py-2 pr-4">SNP ID</th>
                      <th className="py-2 pr-4">Trait</th>
                      <th className="py-2 pr-4">Chr</th>
                      <th className="py-2 pr-4">Position</th>
                      <th className="py-2 pr-4">-log₁₀(p)</th>
                      <th className="py-2 pr-4">MAF</th>
                      <th className="py-2">Candidate Genes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {gwasList.filter((g) => compareGwasIds.includes(g.gwas_id)).map((g) => (
                      <tr key={g.gwas_id}>
                        <td className="py-2.5 pr-4 font-bold">{g.gwas_id}</td>
                        <td className="py-2.5 pr-4">{g.snp_id}</td>
                        <td className="py-2.5 pr-4">{g.trait}</td>
                        <td className="py-2.5 pr-4">{g.chromosome}</td>
                        <td className="py-2.5 pr-4">{g.position.toLocaleString()}</td>
                        <td className="py-2.5 pr-4">{g.minus_log10_p.toFixed(2)}</td>
                        <td className="py-2.5 pr-4">{g.maf}</td>
                        <td className="py-2.5">{g.candidate_genes || 'Not reported'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
              Suggest a Paper, QTL, or GWAS Record
            </h3>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Enter the DOI, trait, chromosome (Gm01–Gm20), and key findings below, then copy and send to the lab maintainer.
            </p>
            <textarea
              rows={4}
              value={suggestText}
              onChange={(e) => setSuggestText(e.target.value)}
              placeholder="e.g., DOI: 10.1007/..., Trait: Seed protein, Chr: Gm20, LOD: 12.4..."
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
        qtls={qtls}
        gwasList={gwasList}
        onNavigateLiterature={(q) => {
          if (q) {
            setSearchInput(q);
            setSearchQuery(q);
            setPage(1);
          }
          setActiveNav('literature');
        }}
        onNavigateCatalogue={(tab, chr = 'all') => openCatalogue(tab, chr)}
      />
      {/* SIDE-BY-SIDE COMPARISON MODAL */}
      {showCompareModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowCompareModal(false)}
        >
          <div
            className="panel-card relative max-h-[85vh] w-full max-w-4xl overflow-y-auto rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowCompareModal(false)}
              className="absolute top-4 right-4 rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)] cursor-pointer"
              aria-label="Close comparison"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            <h3 className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">
              Side-by-Side {catTab === 'qtl' ? 'QTL' : 'GWAS'} Comparison
            </h3>
            <div className="mt-4 overflow-x-auto">
              {catTab === 'qtl' ? (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                      <th className="py-2 pr-4">QTL ID</th>
                      <th className="py-2 pr-4">Trait</th>
                      <th className="py-2 pr-4">Chr</th>
                      <th className="py-2 pr-4">Interval (bp)</th>
                      <th className="py-2 pr-4">LOD</th>
                      <th className="py-2 pr-4">R² (%)</th>
                      <th className="py-2 pr-4">Population</th>
                      <th className="py-2">Build</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {qtls.filter((q) => compareQtlIds.includes(q.qtl_id)).map((q) => (
                      <tr key={q.qtl_id}>
                        <td className="py-2.5 pr-4 font-bold">{q.qtl_id}</td>
                        <td className="py-2.5 pr-4">{q.trait}</td>
                        <td className="py-2.5 pr-4">{q.chromosome}</td>
                        <td className="py-2.5 pr-4">{q.start_pos?.toLocaleString()}–{q.end_pos?.toLocaleString()}</td>
                        <td className="py-2.5 pr-4">{q.lod_score}</td>
                        <td className="py-2.5 pr-4">{q.r2_percent}%</td>
                        <td className="py-2.5 pr-4">{q.population}</td>
                        <td className="py-2.5">{q.genome_build}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                      <th className="py-2 pr-4">GWAS ID</th>
                      <th className="py-2 pr-4">SNP ID</th>
                      <th className="py-2 pr-4">Trait</th>
                      <th className="py-2 pr-4">Chr</th>
                      <th className="py-2 pr-4">Position</th>
                      <th className="py-2 pr-4">-log₁₀(p)</th>
                      <th className="py-2 pr-4">MAF</th>
                      <th className="py-2">Candidate Genes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {gwasList.filter((g) => compareGwasIds.includes(g.gwas_id)).map((g) => (
                      <tr key={g.gwas_id}>
                        <td className="py-2.5 pr-4 font-bold">{g.gwas_id}</td>
                        <td className="py-2.5 pr-4">{g.snp_id}</td>
                        <td className="py-2.5 pr-4">{g.trait}</td>
                        <td className="py-2.5 pr-4">{g.chromosome}</td>
                        <td className="py-2.5 pr-4">{g.position.toLocaleString()}</td>
                        <td className="py-2.5 pr-4">{g.minus_log10_p.toFixed(2)}</td>
                        <td className="py-2.5 pr-4">{g.maf}</td>
                        <td className="py-2.5">{g.candidate_genes || 'Not reported'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
              Suggest a Paper, QTL, or GWAS Record
            </h3>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Enter the DOI, trait, chromosome (Gm01–Gm20), and key findings below, then copy and send to the lab maintainer.
            </p>
            <textarea
              rows={4}
              value={suggestText}
              onChange={(e) => setSuggestText(e.target.value)}
              placeholder="e.g., DOI: 10.1007/..., Trait: Seed protein, Chr: Gm20, LOD: 12.4..."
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
        qtls={qtls}
        gwasList={gwasList}
        onNavigateLiterature={(q) => {
          if (q) {
            setSearchInput(q);
            setSearchQuery(q);
            setPage(1);
          }
          setActiveNav('literature');
        }}
        onNavigateCatalogue={(tab, chr = 'all') => openCatalogue(tab, chr)}
      />
    </div>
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
        className="max-w-[140px] bg-transparent font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer"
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

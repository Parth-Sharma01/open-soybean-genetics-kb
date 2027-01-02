import { useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  AlertCircle,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  GitBranch,
  Landmark,
  Link2,
  Lock,
  Menu,
  Moon,
  Search,
  Share2,
  SlidersHorizontal,
  Sun,
  Tag,
  Unlock,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import reviewQueueData from './data/review_queue.json';
import rejectedRecordsData from './data/rejected_records.json';
import auditSummaryData from './data/audit_summary.json';
import { HomeSection } from './components/HomeSection';
import { BotanicalNavOverlay } from './components/BotanicalNavOverlay';
import { MethodologySection } from './components/MethodologySection';
import { SoyQtlDbPortalSection } from './components/SoyQtlDbPortalSection';
import { EasyToUnderstandGuide } from './components/EasyToUnderstandGuide';
import { extractGeneMentions, toAPA } from './utils/citations';
import {
  GLOSSARY_DEFINITIONS,
  detectGlossaryTerms,
  extractObjectiveAndFinding,
  getRelatedPapers,
} from './utils/abstractHighlights';
import { SoyGeneAssistant } from './components/SoyGeneAssistant';
import { GENETICS_GLOSSARY } from './utils/genetics';
import type {
  AuditSummary,
  LiteraturePaper,
  RejectedLiteraturePaper,
} from './types';

function printPaperSummary(p: LiteraturePaper) {
  const { objective, finding } = extractObjectiveAndFinding(p.abstract);
  const win = window.open('', '_blank', 'width=820,height=700');
  if (!win) return;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  win.document.write(`<!doctype html><html><head><title>${esc(p.title)}</title>
  <style>body{font-family:system-ui,sans-serif;max-width:740px;margin:32px auto;padding:0 20px;color:#17271d;line-height:1.55}
  h1{font-size:20px;margin-bottom:6px} .meta{color:#4a6052;font-size:13px;margin-bottom:16px}
  .box{background:#f3f7f2;border:1px solid #c9dccb;border-radius:8px;padding:12px;margin:10px 0}
  .label{font-size:11px;font-weight:700;text-transform:uppercase;color:#17452b;margin-bottom:4px}
  a{color:#17452b}</style></head><body>
  <h1>${esc(p.title)}</h1>
  <div class="meta"><strong>${esc(p.authors.slice(0, 6).join(', '))}${p.authors.length > 6 ? ' et al.' : ''}</strong> · <em>${esc(p.journal)}</em> (${p.year ?? 'n.d.'})<br/>
  ${p.doi ? `DOI: <a href="https://doi.org/${esc(p.doi)}">${esc(p.doi)}</a>` : ''} ${p.pmid ? `· PubMed: ${esc(p.pmid)}` : ''}</div>
  ${objective ? `<div class="box"><div class="label">Objective (From Verified Abstract)</div><div>${esc(objective)}</div></div>` : ''}
  ${finding ? `<div class="box"><div class="label">Key Finding (From Verified Abstract)</div><div>${esc(finding)}</div></div>` : ''}
  <div class="label" style="margin-top:16px">Full Abstract</div>
  <p>${esc(p.abstract || 'Abstract not reported.')}</p>
  <script>window.onload=()=>window.print();</script></body></html>`);
  win.document.close();
}
const pendingPapers = reviewQueueData as LiteraturePaper[];
const rejectedPapers = rejectedRecordsData as RejectedLiteraturePaper[];
const auditSummary = auditSummaryData as AuditSummary;

type ResearchThemeKey =
  | 'all'
  | 'sequencing'
  | 'abiotic'
  | 'biotic'
  | 'validated_genes'
  | 'qtl'
  | 'gwas'
  | 'seed_quality'
  | 'yield_architecture'
  | 'flowering_maturity'
  | 'genomic_selection'
  | 'symbiosis_nitrogen'
  | 'epigenetics_ncrna'
  | 'hormone_signaling'
  | 'domestication_evolution';

const RESEARCH_THEMES: { key: ResearchThemeKey; label: string; pattern: RegExp | null }[] = [
  { key: 'all', label: 'All Verified', pattern: null },
  {
    key: 'sequencing',
    label: 'Sequencing & Genomes',
    pattern: /\b(pangenome|pan-genome|reference genome|genome assembly|t2t|telomere-to-telomere|whole[- ]genome re[- ]?sequencing|\bwgr\b|structural variation|genome sequencing|williams 82|soybase|transcriptom|rna-seq|single-cell)\b/i,
  },
  {
    key: 'abiotic',
    label: 'Abiotic Stress',
    pattern: /\b(drought|salt|salin|alkal|flood|waterlog|cold|chilling|heat|iron deficiency|cadmium|aluminum|heavy metal|abiotic stress|oxidative stress|osmotic)\b/i,
  },
  {
    key: 'biotic',
    label: 'Biotic Stress',
    pattern: /\b(nematode|scn|heterodera|rhg1|rhg4|smv|mosaic virus|phytophthora|rust|fusarium|sclerotinia|rot|blight|anthracnose|biotic stress|pathogen|disease resistance|aphid resistance|defense|defence)\b/i,
  },
  {
    key: 'validated_genes',
    label: 'Validated Genes & CRISPR',
    pattern: /\b(cloned gene|map-based cloning|positional cloning|functional validation|functionally validated|functional characterization|complementation|knockout|crispr|cas9|cas12|genome editing|gene editing|overexpression|mutant)\b/i,
  },
  {
    key: 'qtl',
    label: 'QTL Mapping',
    pattern: /\b(qtl|quantitative trait loc|linkage map|fine[- ]mapping|meta-qtl|bsa-seq)\b/i,
  },
  {
    key: 'gwas',
    label: 'GWAS',
    pattern: /\b(gwas|genome-wide association|association mapping|association study|manhattan)\b/i,
  },
  {
    key: 'seed_quality',
    label: 'Seed Quality & Composition',
    pattern: /\b(protein|oil content|fatty acid|isoflavone|saponin|vitamin e|tocopherol|phytic acid|sucrose|amino acid|seed quality|seed composition)\b/i,
  },
  {
    key: 'yield_architecture',
    label: 'Yield & Architecture',
    pattern: /\b(seed weight|100-seed|pod number|plant height|branching|leaf shape|nodulation|nitrogen fixation|symbiotic|root architecture|grain yield|seed yield)\b/i,
  },
  {
    key: 'flowering_maturity',
    label: 'Flowering & Maturity',
    pattern: /\b(flowering|photoperiod|maturity|gmft2a|gmft5a|circadian|early maturity|heading date)\b/i,
  },
  {
    key: 'genomic_selection',
    label: 'Genomic Selection & AI',
    pattern: /\b(genomic selection|genomic prediction|machine learning|deep learning|marker-assisted selection|\bmas\b|breeding value|multi-omics|ai-ready)\b/i,
  },
  {
    key: 'symbiosis_nitrogen',
    label: 'Symbiosis & N-Fixation',
    pattern: /\b(nodulation|nodule|rhizobi|bradyrhizobium|symbiotic|nitrogen fixation|leghemoglobin)\b/i,
  },
  {
    key: 'epigenetics_ncrna',
    label: 'Epigenetics & ncRNA',
    pattern: /\b(methylation|epigenetic|histone|chromatin|microrna|mirna|lncrna|sirna|small rna|acetylation)\b/i,
  },
  {
    key: 'hormone_signaling',
    label: 'Hormone Signaling',
    pattern: /\b(auxin|abscisic acid|\baba\b|jasmonate|gibberellin|cytokinin|ethylene|brassinosteroid|salicylic acid|strigolactone)\b/i,
  },
  {
    key: 'domestication_evolution',
    label: 'Domestication & Evolution',
    pattern: /\b(domestication|wild soybean|glycine soja|selection sweep|polyploid|paleopolyploid|duplication|phylogen|evolution)\b/i,
  },
];

function matchesTheme(paper: LiteraturePaper, theme: ResearchThemeKey): boolean {
  if (theme === 'all') return true;
  const def = RESEARCH_THEMES.find((t) => t.key === theme);
  if (!def || !def.pattern) return true;
  const hay = `${paper.title} ${paper.abstract ?? ''} ${(paper.keywords ?? []).join(' ')}`;
  return def.pattern.test(hay);
}

const SOYQTLDB_URL = 'https://soybeanqtldb.org/';
const LOHANILAB_URL = 'https://lohanilab.com';
const OPENTALEFFECTORS_URL = 'https://kamounlab.dreamhosters.com/openTALeffectors/';


type ActiveView = 'home' | 'literature' | 'soyqtldb' | 'methodology' | 'about';
type LitTab = 'verified' | 'pending' | 'rejected' | 'easy_guide';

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

function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const val = String(r[h] ?? '');
          return val.includes(',') || val.includes('"') || val.includes('\n')
            ? `"${val.replace(/"/g, '""')}"`
            : val;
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

function stripHtml(text: string): string {
  return (text || '').replace(/<\/?[a-zA-Z][^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function humanizeReason(raw: string): string {
  return raw
    .split(';')
    .map((p) => p.trim())
    .filter((p) => p && !p.includes('differs from issue date'))
    .map((p) => {
      const m = p.match(/^(Off-target\/non-primary|Editorial or tangential) topic pattern in title:\s*(.+)$/);
      if (m) {
        const term = m[2]
          .replace(/\\b/g, '')
          .replace(/\\(.)/g, '$1')
          .replace(/[\^$]/g, '')
          .trim()
          .replace(/:$/, '');
        return `${m[1]}: "${term}"`;
      }
      return p.replace(/\\b/g, '').replace(/\\(.)/g, '$1').replace(/\^/g, '');
    })
    .join(' · ');
}

function pendingReason(paper: LiteraturePaper): string {
  const ev = paper.evidence;
  const parts: string[] = [];
  if (paper.verification_status === 'PARTIALLY VERIFIED') {
    parts.push('Partially verified — incomplete metadata or Crossref DOI mismatch');
  }
  if (ev?.relevance_passed === false && ev.relevance_reason) {
    parts.push(humanizeReason(ev.relevance_reason));
  }
  if (ev?.crossref_checked && ev.crossref_status && ev.crossref_status !== 'ok') {
    parts.push(`Crossref: ${ev.crossref_status}`);
  }
  if (ev?.crossref_title_match != null && ev.crossref_title_match < 0.72) {
    parts.push(`Low Crossref title match (${Math.round(ev.crossref_title_match * 100)}%)`);
  }
  for (const n of ev?.notes ?? []) {
    const hn = humanizeReason(n);
    if (hn && !parts.includes(hn)) parts.push(hn);
  }
  return parts.length > 0 ? parts.join(' · ') : 'Flagged for supervisor relevance & metadata cross-check';
}

function readInitialParams(): {
  view: ActiveView;
  litTab: LitTab;
  theme: ResearchThemeKey;
  topic: string;
  year: string;
  query: string;
} {
  try {
    const sp = new URLSearchParams(window.location.search);
    const v = sp.get('view');
    const view: ActiveView =
      v === 'literature' || v === 'soyqtldb' || v === 'methodology' || v === 'about' || v === 'home'
        ? v
        : 'home';
    const t = sp.get('tab');
    const litTab: LitTab =
      t === 'pending' || t === 'rejected' || t === 'easy_guide' || t === 'verified' ? t : 'verified';
    const th = sp.get('theme') as ResearchThemeKey | null;
    const validTheme = RESEARCH_THEMES.some((x) => x.key === th) ? (th as ResearchThemeKey) : 'all';
    return {
      view,
      litTab,
      theme: validTheme,
      topic: sp.get('topic') || 'all',
      year: sp.get('year') || 'all',
      query: sp.get('q') || '',
    };
  } catch {
    return { view: 'home', litTab: 'verified', theme: 'all', topic: 'all', year: 'all', query: '' };
  }
}

export function App() {
  const init = useMemo(() => readInitialParams(), []);
  const [dark, setDark] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<ActiveView>(init.view);

  // Literature state
  const [papers, setPapers] = useState<LiteraturePaper[]>([]);
  const [loadingPapers, setLoadingPapers] = useState(true);
  const [abstractsMap, setAbstractsMap] = useState<Record<string, string> | null>(null);
  const [collections, setCollections] = useState<Record<string, string[]>>(() => {
    try {
      const raw = localStorage.getItem('soybean_kb_collections');
      return raw ? JSON.parse(raw) : { 'Drought Review': [], 'CRISPR Targets': [] };
    } catch {
      return { 'Drought Review': [], 'CRISPR Targets': [] };
    }
  });
  const [newCollectionName, setNewCollectionName] = useState('');

  useEffect(() => {
    fetch('/data/literature_index.json')
      .then((r) => (r.ok ? r.json() : fetch('/data/literature.json').then((r2) => r2.json())))
      .then((data) => {
        const list = (Array.isArray(data) ? data : []).filter(
          (p: LiteraturePaper) => p.verification_status === 'VERIFIED',
        );
        setPapers(list);
      })
      .catch(() => {})
      .finally(() => setLoadingPapers(false));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('soybean_kb_collections', JSON.stringify(collections));
    } catch {
      // ignore storage quota errors
    }
  }, [collections]);

  const togglePaperInCollection = (colName: string, paperId: string) => {
    setCollections((prev) => {
      const cur = prev[colName] || [];
      const next = cur.includes(paperId) ? cur.filter((id) => id !== paperId) : [...cur, paperId];
      return { ...prev, [colName]: next };
    });
  };

  const [litTab, setLitTab] = useState<LitTab>(init.litTab);
  const [selectedTheme, setSelectedTheme] = useState<ResearchThemeKey>(init.theme);
  const [searchInput, setSearchInput] = useState(init.query);
  const [searchQuery, setSearchQuery] = useState(init.query);
  const [selectedYear, setSelectedYear] = useState(init.year);
  const [selectedTopic, setSelectedTopic] = useState(init.topic);
  const [selectedJournal, setSelectedJournal] = useState('all');
  const [soyMatchFilter, setSoyMatchFilter] = useState<'all' | 'indexed' | 'new'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'title'>('newest');
  const [oaOnly, setOaOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('soybean_bookmarks') || '[]');
    } catch {
      return [];
    }
  });
  const [activePaper, setActivePaper] = useState<LiteraturePaper | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [showSuggestModal, setShowSuggestModal] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activePaper) setActivePaper(null);
        if (showSuggestModal) setShowSuggestModal(false);
      } else if (
        e.key === '/' &&
        activeNav === 'literature' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePaper, showSuggestModal, activeNav]);
  const [suggestText, setSuggestText] = useState('');
  const [suggestCopied, setSuggestCopied] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const importSavedRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  // Keep shareable URL synced cleanly (inspired by SoybeanQTLdb)
  useEffect(() => {
    try {
      const sp = new URLSearchParams();
      if (activeNav !== 'home') sp.set('view', activeNav);
      if (activeNav === 'literature') {
        if (litTab !== 'verified') sp.set('tab', litTab);
        if (selectedTheme !== 'all') sp.set('theme', selectedTheme);
        if (selectedYear !== 'all') sp.set('year', selectedYear);
        if (selectedTopic !== 'all') sp.set('topic', selectedTopic);
        if (searchQuery.trim()) sp.set('q', searchQuery.trim());
      }
      const next = sp.toString() ? `${window.location.pathname}?${sp.toString()}` : window.location.pathname;
      window.history.replaceState({}, '', next);
    } catch {
      // ignore history errors
    }
  }, [activeNav, litTab, selectedTheme, selectedYear, selectedTopic, searchQuery]);

  useEffect(() => {
    try {
      localStorage.setItem('soybean_bookmarks', JSON.stringify(bookmarks));
    } catch {
      // ignore storage errors
    }
  }, [bookmarks]);

  useEffect(() => {
    if (!activePaper || activePaper.abstract) return;
    const loadAbstract = async () => {
      let map = abstractsMap;
      if (!map) {
        try {
          const r = await fetch('/data/abstracts.json');
          if (r.ok) {
            map = await r.json();
            setAbstractsMap(map);
          }
        } catch {
          return;
        }
      }
      if (map && map[activePaper.id]) {
        setActivePaper((prev) =>
          prev && prev.id === activePaper.id ? { ...prev, abstract: map![activePaper.id] } : prev,
        );
      }
    };
    loadAbstract();
  }, [activePaper, abstractsMap]);

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const copyCitation = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1800);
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

  const exportCrossCheckCsv = (kind: 'verified' | 'pending') => {
    if (kind === 'verified') {
      downloadCsv(
        'verified_literature_for_dr_lohani.csv',
        papers.map((r) => ({
          id: r.id,
          status: r.verification_status,
          year_online: r.year ?? '',
          date_published_online: r.date_published_online ?? '',
          date_issue: r.date_issue ?? '',
          title: r.title,
          authors: r.authors.slice(0, 5).join('; '),
          journal: r.journal,
          doi: r.doi ?? '',
          pmid: r.pmid ?? '',
          crossref_title_match: r.evidence?.crossref_title_match ?? '',
          in_soyqtldb: r.soyqtldb_match?.indexed ? 'Yes' : 'No',
          soyqtldb_loci: r.soyqtldb_match?.records ?? 0,
          source_url: r.source_url ?? '',
          dr_lohani_decision: '',
          notes: '',
        })),
      );
    } else {
      downloadCsv(
        'pending_cross_check_for_dr_lohani.csv',
        pendingPapers.map((r) => ({
          id: r.id,
          status: r.verification_status,
          why_pending: pendingReason(r),
          year_online: r.year ?? '',
          date_published_online: r.date_published_online ?? '',
          date_issue: r.date_issue ?? '',
          title: r.title,
          authors: r.authors.slice(0, 5).join('; '),
          journal: r.journal,
          doi: r.doi ?? '',
          pmid: r.pmid ?? '',
          crossref_status: r.evidence?.crossref_status ?? '',
          crossref_title_match: r.evidence?.crossref_title_match ?? '',
          in_soyqtldb: r.soyqtldb_match?.indexed ? 'Yes' : 'No',
          source_url: r.source_url ?? '',
          dr_lohani_decision: '',
          notes: '',
        })),
      );
    }
  };

  const years = useMemo(
    () =>
      Array.from(new Set(papers.map((p) => p.year).filter((y): y is number => y !== null))).sort(
        (a, b) => b - a,
      ),
    [papers],
  );
  const yearCounts = useMemo(() => {
    const m = new Map<number, number>();
    for (const p of papers) {
      if (p.year !== null) m.set(p.year, (m.get(p.year) ?? 0) + 1);
    }
    return Array.from(m.entries()).sort((a, b) => b[0] - a[0]);
  }, [papers]);
  const topTopics = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of papers) {
      for (const t of p.topics) m.set(t, (m.get(t) ?? 0) + 1);
    }
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [papers]);
  const maxYearCount = useMemo(() => Math.max(...yearCounts.map(([, c]) => c), 1), [yearCounts]);
  const maxTopicCount = useMemo(() => Math.max(...topTopics.map(([, c]) => c), 1), [topTopics]);
  const topics = useMemo(() => Array.from(new Set(papers.flatMap((p) => p.topics))).sort(), [papers]);
  const journalOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const counts = new Map<string, number>();
    for (const p of papers) {
      if (!p.journal) continue;
      if (!matchesTheme(p, selectedTheme)) continue;
      if (savedOnly && !bookmarks.includes(p.id)) continue;
      if (oaOnly && !p.open_access_verified) continue;
      if (selectedYear !== 'all' && String(p.year) !== selectedYear) continue;
      if (selectedTopic !== 'all' && !p.topics.includes(selectedTopic)) continue;
      if (soyMatchFilter === 'indexed' && !p.soyqtldb_match?.indexed) continue;
      if (soyMatchFilter === 'new' && p.soyqtldb_match?.indexed) continue;
      if (
        q &&
        !(
          p.title.toLowerCase().includes(q) ||
          (p.abstract ?? '').toLowerCase().includes(q) ||
          p.authors.some((a) => a.toLowerCase().includes(q)) ||
          p.journal.toLowerCase().includes(q) ||
          (p.doi ?? '').toLowerCase().includes(q) ||
          (p.pmid ?? '').toLowerCase().includes(q) ||
          p.topics.some((t) => t.toLowerCase().includes(q)) ||
          (p.keywords ?? []).some((k) => k.toLowerCase().includes(q))
        )
      ) {
        continue;
      }
      const key = p.journal.trim().toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    // Map lowercase key -> cleanest observed journal display label
    const labelMap = new Map<string, string>();
    for (const p of papers) {
      if (!p.journal) continue;
      const key = p.journal.trim().toLowerCase();
      if (!labelMap.has(key)) labelMap.set(key, p.journal.trim());
    }
    return Array.from(counts.entries())
      .map(([k, c]) => [labelMap.get(k) || k, c] as [string, number])
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([j, c]) => ({ value: j, label: `${j} (${c})` }));
  }, [papers, searchQuery, selectedTheme, savedOnly, oaOnly, bookmarks, selectedYear, selectedTopic, soyMatchFilter]);
  const oaCount = useMemo(() => papers.filter((p) => p.open_access_verified).length, [papers]);
  const soyIndexedCount = useMemo(
    () => papers.filter((p) => p.soyqtldb_match?.indexed).length,
    [papers],
  );

  const themeCounts = useMemo(() => {
    const out: Record<ResearchThemeKey, number> = {
      all: papers.length,
      sequencing: 0,
      abiotic: 0,
      biotic: 0,
      validated_genes: 0,
      qtl: 0,
      gwas: 0,
      seed_quality: 0,
      yield_architecture: 0,
      flowering_maturity: 0,
      genomic_selection: 0,
      symbiosis_nitrogen: 0,
      epigenetics_ncrna: 0,
      hormone_signaling: 0,
      domestication_evolution: 0,
    };
    for (const p of papers) {
      for (const th of RESEARCH_THEMES) {
        if (th.key !== 'all' && matchesTheme(p, th.key)) out[th.key] += 1;
      }
    }
    return out;
  }, [papers]);

  const filteredPapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = papers.filter((p) => {
      if (!matchesTheme(p, selectedTheme)) return false;
      if (savedOnly && !bookmarks.includes(p.id)) return false;
      if (oaOnly && !p.open_access_verified) return false;
      if (selectedYear !== 'all' && String(p.year) !== selectedYear) return false;
      if (selectedTopic !== 'all' && !p.topics.includes(selectedTopic)) return false;
      if (
        selectedJournal !== 'all' &&
        (p.journal || '').trim().toLowerCase() !== selectedJournal.trim().toLowerCase()
      ) {
        return false;
      }
      if (soyMatchFilter === 'indexed' && !p.soyqtldb_match?.indexed) return false;
      if (soyMatchFilter === 'new' && p.soyqtldb_match?.indexed) return false;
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
  }, [papers, searchQuery, selectedTheme, savedOnly, oaOnly, bookmarks, selectedYear, selectedTopic, selectedJournal, soyMatchFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredPapers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagePapers = filteredPapers.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const pageNumbers = useMemo(() => {
    const maxButtons = 5;
    let start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [safePage, totalPages]);

  const openLiteratureWithTopic = (topic?: string, targetTab: LitTab = 'verified') => {
    setLitTab(targetTab);
    if (topic) {
      setSelectedTopic(topic);
      setPage(1);
    }
    setActiveNav('literature');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col overflow-x-clip bg-[var(--page-bg)] p-2.5 text-[var(--text-primary)] sm:p-4">
        <div className="relative mx-auto w-full max-w-[1440px] flex-1 space-y-4">
          {/* REUSABLE FOREGROUND BOTANICAL OVERLAY — grows ABOVE the ivory nav bar */}
          {(activeNav === 'home' || activeNav === 'methodology') && (
            <BotanicalNavOverlay variant={activeNav} />
          )}

          {/* TOP HEADER — Exact Living Atlas navigation style */}
          <section className="panel-card relative z-20 rounded-2xl">
            <header className="flex items-center justify-between gap-4 rounded-2xl border-b border-[var(--border)] bg-[#FAF9F3] px-4 py-3 sm:px-6 sm:py-3.5 dark:bg-[#102319]">
              <button
                type="button"
                onClick={() => {
                  setActiveNav('home');
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-3 text-left cursor-pointer"
              >
                <SoybeanLeafLogo />
                <div className="font-serif-heading text-[15px] font-bold leading-[1.15] text-[#17452B] dark:text-[#edf5ef]">
                  Open Soybean Genetics
                  <br />
                  Knowledge Base
                </div>
              </button>

              <nav className="relative z-40 hidden items-center gap-5 text-[13.5px] md:flex lg:gap-5" aria-label="Primary navigation">
                {[
                  { id: 'home', label: 'Explore', active: activeNav === 'home', action: () => setActiveNav('home') },
                  {
                    id: 'literature',
                    label: 'Literature',
                    active: activeNav === 'literature',
                    action: () => {
                      setSelectedTopic('all');
                      setActiveNav('literature');
                    },
                  },
                  {
                    id: 'soyqtldb',
                    label: 'QTL & GWAS (soyQTLdb)',
                    active: activeNav === 'soyqtldb',
                    action: () => setActiveNav('soyqtldb'),
                  },
                  {
                    id: 'methodology',
                    label: 'Methodology',
                    active: activeNav === 'methodology',
                    action: () => setActiveNav('methodology'),
                  },
                  { id: 'about', label: 'About', active: activeNav === 'about', action: () => setActiveNav('about') },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.action}
                    className={`relative pb-1 font-medium transition-colors cursor-pointer ${
                      item.active
                        ? 'font-semibold text-[#17452B] dark:text-[#7ed4a0]'
                        : 'text-[#395543] hover:text-[#17452B] dark:text-[#b9cfc0] dark:hover:text-[#edf5ef]'
                    }`}
                  >
                    {item.label}
                    {item.active && (
                      <span className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#17452B] dark:bg-[#7ed4a0]" />
                    )}
                  </button>
                ))}
              </nav>

              <div className="relative z-40 flex items-center gap-1.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setDark((d) => !d)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#2c4936] transition-colors hover:bg-[var(--badge-bg)] dark:text-[#c7dfd0] cursor-pointer"
                  aria-label="Toggle theme"
                >
                  {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#2c4936] transition-colors hover:bg-[var(--badge-bg)] dark:text-[#c7dfd0] md:hidden cursor-pointer"
                  aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  aria-expanded={mobileMenuOpen}
                >
                  {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </button>
              </div>
            </header>

            {mobileMenuOpen && (
              <nav
                className="flex flex-col divide-y divide-[var(--border)] border-b border-[var(--border)] bg-[#FAF9F3] px-4 py-1 text-sm md:hidden dark:bg-[#102319]"
                aria-label="Mobile navigation"
              >
                {[
                  { id: 'home', label: 'Explore', active: activeNav === 'home', action: () => setActiveNav('home') },
                  {
                    id: 'literature',
                    label: 'Literature',
                    active: activeNav === 'literature',
                    action: () => {
                      setSelectedTopic('all');
                      setActiveNav('literature');
                    },
                  },
                  {
                    id: 'soyqtldb',
                    label: 'QTL & GWAS (soyQTLdb)',
                    active: activeNav === 'soyqtldb',
                    action: () => setActiveNav('soyqtldb'),
                  },
                  {
                    id: 'methodology',
                    label: 'Methodology',
                    active: activeNav === 'methodology',
                    action: () => setActiveNav('methodology'),
                  },
                  { id: 'about', label: 'About', active: activeNav === 'about', action: () => setActiveNav('about') },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      item.action();
                      setMobileMenuOpen(false);
                    }}
                    className={`py-2.5 text-left font-medium transition-colors cursor-pointer ${
                      item.active
                        ? 'font-semibold text-[#17452B] dark:text-[#7ed4a0]'
                        : 'text-[#395543] dark:text-[#b9cfc0]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
            )}
          </section>

          {/* HOME VIEW */}
          {activeNav === 'home' && (
            <HomeSection
              papers={papers}
              pendingCount={pendingPapers.length}
              onOpenLiterature={openLiteratureWithTopic}
              onSearch={(q) => {
                setSearchQuery(q);
                setSelectedTheme('all');
                setSelectedTopic('all');
                setSelectedYear('all');
                setSelectedJournal('all');
                setActiveNav('literature');
                setLitTab('verified');
                setPage(1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenDatasets={() => {
                setActiveNav('soyqtldb');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenYear={(yr) => {
                setSelectedYear(yr);
                setActiveNav('literature');
                setLitTab('verified');
                setPage(1);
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

          {/* LITERATURE ARCHIVE + TRANSPARENT VERIFICATION TABS */}
          {activeNav === 'literature' && (
            <section className="panel-card overflow-hidden rounded-2xl">
              <div className="botanical-bg px-5 pt-7 pb-0 sm:px-7">
                <div className="grid items-end gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <h2 className="font-serif-heading text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[2.25rem]">
                      Soybean Literature Archive &amp; Audit
                    </h2>
                    <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                      Clearly separated by verification status for supervisor cross-check: <strong>{papers.length} Verified</strong> (PubMed + Crossref), <strong>{pendingPapers.length} Pending Cross-Check</strong>, and <strong>{rejectedPapers.length} Rejected</strong> off-target records.
                    </p>
                  </div>

                  <div className="lg:col-span-5">
                    <div
                      className="grid grid-cols-2 divide-x divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] backdrop-blur-md sm:grid-cols-4 sm:divide-y-0"
                      style={{ backgroundColor: 'var(--stat-glass)' }}
                    >
                      <StatCell icon={<CheckCircle2 className="h-4 w-4 text-[var(--forest)]" />} value={papers.length} label="Verified Papers" />
                      <StatCell icon={<Clock className="h-4 w-4 text-[#9a6700] dark:text-[#f0cb78]" />} value={pendingPapers.length} label="Pending Review" />
                      <StatCell icon={<XCircle className="h-4 w-4 text-[#9b3d3d] dark:text-[#e99696]" />} value={rejectedPapers.length} label="Rejected Log" />
                      <StatCell icon={<GitBranch className="h-4 w-4 text-[var(--botanical)]" />} value={soyIndexedCount} label="In soyQTLdb" />
                    </div>
                  </div>
                </div>

                {/* VERIFICATION STATUS TABS */}
                <div className="mt-5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLitTab('verified')}
                    className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-4 py-2 text-xs font-semibold cursor-pointer ${
                      litTab === 'verified'
                        ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified Archive ({papers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLitTab('pending')}
                    className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-4 py-2 text-xs font-semibold cursor-pointer ${
                      litTab === 'pending'
                        ? 'border-[#8a5b00] bg-[#8a5b00] text-white'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[#664400] dark:text-[#f0cb78]'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Pending Dr. Lohani&apos;s Review ({pendingPapers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLitTab('rejected')}
                    className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-4 py-2 text-xs font-semibold cursor-pointer ${
                      litTab === 'rejected'
                        ? 'border-[#5a6560] bg-[#46524d] text-white'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Rejected Audit Log ({rejectedPapers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLitTab('easy_guide')}
                    className={`inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 px-4 py-2 text-xs font-semibold cursor-pointer ${
                      litTab === 'easy_guide'
                        ? 'border-[var(--botanical)] bg-[var(--botanical)] text-white'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Easy to Understand
                  </button>
                </div>
              </div>

              {/* TAB: EASY TO UNDERSTAND VISUAL GUIDE */}
              {litTab === 'easy_guide' && (
                <div className="px-5 pt-5 pb-5 sm:px-7">
                  <EasyToUnderstandGuide
                    themeCounts={themeCounts}
                    totalPapers={papers.length}
                    onSelectTheme={(themeId) => {
                      setSelectedTheme(themeId as ResearchThemeKey);
                      setLitTab('verified');
                    }}
                  />
                </div>
              )}

              {/* TAB 1: VERIFIED ARCHIVE */}
              {litTab === 'verified' && (
                <div className="px-5 pt-5 pb-5 sm:px-7">
                  {/* THEMATIC RESEARCH TABS (Reference Genomes/Pangenomes/WGR, CRISPR, QTL/GWAS, etc.) */}
                  <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Research theme tabs">
                    {RESEARCH_THEMES.map((th) => {
                      const active = selectedTheme === th.key;
                      return (
                        <button
                          key={th.key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setSelectedTheme(th.key);
                            setPage(1);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--botanical)] hover:bg-[var(--surface-soft)]'
                          }`}
                        >
                          <span>{th.label}</span>
                          <span
                            className={`font-mono text-[10.5px] ${
                              active ? 'text-white/85' : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {themeCounts[th.key]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* TOP TRAITS & LANDMARK GENES QUICK-JUMP STRIP */}
                  <div className="mb-3 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                      Quick Jump:
                    </span>
                    {[
                      'Seed protein',
                      'Oil content',
                      'Drought',
                      'Salinity',
                      'Cyst nematode',
                      'Flowering',
                      'Rhg1',
                      'GmFT2a',
                      'GmFAD2',
                    ].map((kw) => {
                      const active = searchQuery.toLowerCase() === kw.toLowerCase();
                      return (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => {
                            setSearchQuery(active ? '' : kw);
                            setPage(1);
                          }}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                            active
                              ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--botanical)]'
                          }`}
                        >
                          {kw}
                        </button>
                      );
                    })}
                  </div>

                  {/* COMPACT ARCHIVE OVERVIEW STRIP (inspired by SoybeanQTLdb Statistics) */}
                  <div className="mb-4 grid gap-3 md:grid-cols-3">
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                      <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Verified Papers by Year
                      </p>
                      <div className="space-y-1.5">
                        {yearCounts.slice(0, 4).map(([yr, cnt]) => {
                          const active = selectedYear === String(yr);
                          return (
                            <button
                              key={yr}
                              type="button"
                              onClick={() => {
                                setSelectedYear(active ? 'all' : String(yr));
                                setPage(1);
                              }}
                              className={`flex w-full items-center gap-2 text-left text-[11px] cursor-pointer rounded px-1 py-0.5 hover:bg-[var(--surface-soft)] ${active ? 'bg-[var(--surface-soft)] font-semibold' : ''}`}
                            >
                              <span className="w-10 font-mono text-[var(--text-primary)]">{yr}</span>
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--border)]/60">
                                <div className="h-full rounded-full bg-[#2E7D4F]" style={{ width: `${(cnt / maxYearCount) * 100}%` }} />
                              </div>
                              <span className="w-8 text-right font-mono text-[var(--text-secondary)]">{cnt}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                      <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Top Research Topics
                      </p>
                      <div className="space-y-1.5">
                        {topTopics.map(([topic, cnt]) => {
                          const active = selectedTopic === topic;
                          return (
                            <button
                              key={topic}
                              type="button"
                              onClick={() => {
                                setSelectedTopic(active ? 'all' : topic);
                                setPage(1);
                              }}
                              className={`flex w-full items-center gap-2 text-left text-[11px] cursor-pointer rounded px-1 py-0.5 hover:bg-[var(--surface-soft)] ${active ? 'bg-[var(--surface-soft)] font-semibold' : ''}`}
                            >
                              <span className="w-40 truncate text-[var(--text-primary)]">{topic}</span>
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--border)]/60">
                                <div className="h-full rounded-full bg-[#5b8668]" style={{ width: `${(cnt / maxTopicCount) * 100}%` }} />
                              </div>
                              <span className="w-7 text-right font-mono text-[var(--text-secondary)]">{cnt}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 flex flex-col justify-between">
                      <div>
                        <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          soyQTLdb Cross-Match Coverage
                        </p>
                        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--border)]/60">
                          <div
                            className="h-full bg-[#17452B] transition-all"
                            style={{ width: `${(soyIndexedCount / Math.max(1, papers.length)) * 100}%` }}
                          />
                          <div
                            className="h-full bg-[#8aa892] transition-all"
                            style={{ width: `${((papers.length - soyIndexedCount) / Math.max(1, papers.length)) * 100}%` }}
                          />
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              setSoyMatchFilter(soyMatchFilter === 'indexed' ? 'all' : 'indexed');
                              setPage(1);
                            }}
                            className="inline-flex items-center gap-1.5 text-[var(--text-primary)] hover:underline cursor-pointer"
                          >
                            <span className="h-2 w-2 rounded-full bg-[#17452B]" />
                            In soyQTLdb ({soyIndexedCount.toLocaleString()})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSoyMatchFilter(soyMatchFilter === 'new' ? 'all' : 'new');
                              setPage(1);
                            }}
                            className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:underline cursor-pointer"
                          >
                            <span className="h-2 w-2 rounded-full bg-[#8aa892]" />
                            New ({Math.max(0, papers.length - soyIndexedCount).toLocaleString()})
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2 text-[10.5px]">
                        <span className="lining-tabular font-semibold text-[#17452B] dark:text-[#7ed4a0]">
                          {papers.length > 0 ? Math.round((soyIndexedCount / papers.length) * 100) : 0}% indexed
                        </span>
                        <span className="text-[var(--text-muted)]">Click any chart bar to filter</span>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3.5">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setSearchQuery(searchInput);
                        setPage(1);
                      }}
                      className="flex overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--surface)] shadow-xs"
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
                          className="w-full bg-transparent py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="bg-[var(--forest)] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--forest-hover)] cursor-pointer"
                      >
                        Search
                      </button>
                    </form>

                    <div className="flex flex-wrap items-center gap-2">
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
                        defaultLabel={`All ${journalOptions.length} Journals`}
                        options={journalOptions}
                      />
                      <FilterSelect
                        icon={<GitBranch className="h-3.5 w-3.5" />}
                        value={soyMatchFilter}
                        onChange={(v) => {
                          setSoyMatchFilter(v as 'all' | 'indexed' | 'new');
                          setPage(1);
                        }}
                        defaultLabel="soyQTLdb: All"
                        includeDefault={false}
                        options={[
                          { value: 'all', label: 'soyQTLdb: All' },
                          { value: 'indexed', label: `In soyQTLdb (${soyIndexedCount})` },
                          { value: 'new', label: `New (${auditSummary.verified_new_not_in_soyqtldb})` },
                        ]}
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
                        OA ({oaCount})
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
                        onClick={copyShareLink}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                        title="Copy shareable link to current filter"
                      >
                        {copiedShare ? <Check className="h-3.5 w-3.5 text-[var(--botanical)]" /> : <Share2 className="h-3.5 w-3.5" />}
                        {copiedShare ? 'Copied' : 'Share'}
                      </button>
                    </div>

                    {/* CALM SECONDARY UTILITY ROW — separates Export & Actions from Filters */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="lining-tabular text-[11px] font-medium text-[var(--text-muted)]">
                          {filteredPapers.length.toLocaleString()} matching {filteredPapers.length === 1 ? 'paper' : 'papers'} · Press <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1 py-0.5 font-mono text-[10px]">/</kbd> to search
                        </span>
                        {(selectedTheme !== 'all' ||
                          selectedYear !== 'all' ||
                          selectedTopic !== 'all' ||
                          selectedJournal !== 'all' ||
                          oaOnly ||
                          savedOnly ||
                          soyMatchFilter !== 'all' ||
                          searchQuery.trim() !== '') && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTheme('all');
                              setSelectedYear('all');
                              setSelectedTopic('all');
                              setSelectedJournal('all');
                              setOaOnly(false);
                              setSavedOnly(false);
                              setSoyMatchFilter('all');
                              setSearchInput('');
                              setSearchQuery('');
                              setPage(1);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#9A6B2F] bg-[#9A6B2F]/10 px-2 py-0.5 text-[11px] font-semibold text-[#7A521E] hover:bg-[#9A6B2F]/20 dark:text-[#e6be84] cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                            Reset Filters
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => exportCrossCheckCsv('verified')}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--forest)] hover:border-[var(--botanical)] dark:text-[#9de0b5] cursor-pointer"
                        >
                          <Download className="h-3 w-3" />
                          Cross-Check CSV
                        </button>
                        <button
                          type="button"
                          onClick={exportAllBibtex}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                        >
                          <Download className="h-3 w-3" />
                          BibTeX
                        </button>
                        <button
                          type="button"
                          disabled={bookmarks.length === 0}
                          onClick={exportSavedList}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] disabled:opacity-40 cursor-pointer"
                        >
                          <Download className="h-3 w-3" />
                          Export Saved
                        </button>
                        <button
                          type="button"
                          onClick={() => importSavedRef.current?.click()}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                        >
                          <Upload className="h-3 w-3" />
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
                          onClick={() => setShowSuggestModal(true)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--forest)] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[var(--forest-hover)] cursor-pointer"
                        >
                          + Suggest Record
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <table className="w-full min-w-[1120px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] bg-[var(--table-head)] text-[11px] font-semibold text-[var(--text-primary)]">
                          <th className="w-10 px-3 py-2.5 text-center">#</th>
                          <th className="w-24 px-3 py-2.5">Date</th>
                          <th className="w-[23%] px-3 py-2.5">Title &amp; Authors</th>
                          <th className="w-[11%] px-3 py-2.5">Journal</th>
                          <th className="w-[13%] px-3 py-2.5">Topics</th>
                          <th className="w-[12%] px-3 py-2.5">Sources</th>
                          <th className="w-[15%] px-3 py-2.5" title={GENETICS_GLOSSARY.verified}>
                            Verification &amp; soyQTLdb
                          </th>
                          <th className="w-[11%] px-3 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {pagePapers.map((paper, idx) => {
                          const rowNum = (safePage - 1) * pageSize + idx + 1;
                          const isSaved = bookmarks.includes(paper.id);
                          const dateInfo = formatDateBadge(paper);
                          const crScore = paper.evidence?.crossref_title_match;
                          return (
                            <tr key={paper.id} className="align-top transition-colors hover:bg-[var(--table-hover)]">
                              <td className="px-3 py-3 text-center text-[var(--text-muted)]">{rowNum}</td>
                              <td className="px-3 py-3 whitespace-nowrap">
                                <span className="font-semibold text-[var(--text-primary)]">{dateInfo.primary}</span>
                                {dateInfo.note && (
                                  <span className="mt-0.5 block text-[9.5px] font-medium text-[var(--text-muted)]">
                                    {dateInfo.note}
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-3">
                                <div className="font-semibold leading-snug text-[var(--text-primary)]">
                                  {stripHtml(paper.title)}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                                  <span>{shortAuthors(paper.authors)}</span>
                                  {paper.record_type && paper.record_type !== 'research-article' && (
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide ${
                                        paper.record_type === 'retracted'
                                          ? 'bg-[#fce8e6] text-[#8c1d18] dark:bg-[#4a1c19] dark:text-[#f2b8b5]'
                                          : paper.record_type === 'erratum'
                                          ? 'bg-[#fef3c7] text-[#8a5b00] dark:bg-[#42320e] dark:text-[#f0cb78]'
                                          : paper.record_type === 'preprint'
                                          ? 'bg-[#e6ece8] text-[#3c4f44] dark:bg-[#233229] dark:text-[#b7c9be]'
                                          : 'bg-[var(--badge-bg)] text-[var(--forest)] dark:text-[#9de0b5]'
                                      }`}
                                    >
                                      {paper.record_type}
                                    </span>
                                  )}
                                  {paper.genes && paper.genes.length > 0 && (
                                    <span className="inline-flex flex-wrap items-center gap-1">
                                      {paper.genes.slice(0, 3).map((g) => (
                                        <button
                                          key={g}
                                          type="button"
                                          onClick={() => {
                                            setSearchQuery(g);
                                            setPage(1);
                                          }}
                                          className="rounded border border-[var(--border)] bg-[var(--surface-soft)] px-1 py-0.5 font-mono text-[9.5px] text-[var(--forest)] hover:border-[var(--botanical)] dark:text-[#9de0b5] cursor-pointer"
                                          title={`Filter by gene ${g}`}
                                        >
                                          {g}
                                        </button>
                                      ))}
                                    </span>
                                  )}
                                </div>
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
                                      {paper.source_database || 'PubMed'} {paper.source_id} ↗
                                    </a>
                                  )}
                                  <a
                                    href={`https://scholar.google.com/scholar?q=${encodeURIComponent(
                                      stripHtml(paper.title),
                                    )}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex w-fit items-center gap-1 text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--forest)] hover:underline"
                                    title="Cross-check this paper title on Google Scholar"
                                  >
                                    Google Scholar ↗
                                  </a>
                                  {paper.open_access_verified && paper.open_access_url ? (
                                    <a
                                      href={paper.open_access_url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex w-fit items-center gap-1 text-[10px] font-medium text-[var(--oa-text)] hover:underline"
                                    >
                                      <Unlock className="h-2.5 w-2.5" />
                                      PMC Open Access
                                    </a>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                                      <Lock className="h-2.5 w-2.5" />
                                      Publisher page
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-3 whitespace-nowrap">
                                <div className="flex flex-col gap-1">
                                  <span
                                    title={
                                      crScore != null
                                        ? `${GENETICS_GLOSSARY.verified} Crossref title match: ${Math.round(crScore * 100)}%.`
                                        : GENETICS_GLOSSARY.verified
                                    }
                                    className="inline-flex w-fit items-center gap-1 text-[10.5px] font-semibold text-[var(--forest)] dark:text-[#8fd9ac]"
                                  >
                                    <CheckCircle2 className="h-3 w-3" />
                                    Verified
                                  </span>
                                  {paper.soyqtldb_match?.indexed ? (
                                    <a
                                      href={paper.soyqtldb_match.url || SOYQTLDB_URL}
                                      target="_blank"
                                      rel="noreferrer"
                                      title={GENETICS_GLOSSARY.soyqtldb_match}
                                      className="inline-flex w-fit items-center gap-1 text-[10px] font-medium text-[var(--botanical)] hover:underline"
                                    >
                                      <GitBranch className="h-2.5 w-2.5" />
                                      {paper.soyqtldb_match.records > 0
                                        ? `In soyQTLdb (${paper.soyqtldb_match.records} loci) ↗`
                                        : 'Listed in soyQTLdb ↗'}
                                    </a>
                                  ) : (
                                    <span
                                      title="Verified paper not yet indexed in SoybeanQTLdb v1.0 publications.csv"
                                      className="text-[10px] text-[var(--text-muted)]"
                                    >
                                      New · Not in soyQTLdb yet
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
                                    View
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {pagePapers.length === 0 && (
                          <tr>
                            <td colSpan={8} className="py-10 text-center text-sm text-[var(--text-muted)]">
                              {loadingPapers
                                ? `Loading ${auditSummary.verified_literature_total.toLocaleString()} verified papers...`
                                : 'No verified papers match your current search or filter settings.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
                    <div className="flex flex-wrap items-center gap-3">
                      <p>
                        {filteredPapers.length === 0
                          ? 'Showing 0 papers'
                          : `Showing ${(safePage - 1) * pageSize + 1}–${Math.min(
                              safePage * pageSize,
                              filteredPapers.length,
                            )} of ${filteredPapers.length.toLocaleString()} verified papers`}
                      </p>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                        <span>Rows:</span>
                        <select
                          value={pageSize}
                          onChange={(e) => {
                            setPageSize(Number(e.target.value));
                            setPage(1);
                          }}
                          className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
                        >
                          <option value={12}>12</option>
                          <option value={25}>25</option>
                          <option value={50}>50</option>
                        </select>
                      </label>
                    </div>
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
              )}

              {/* TAB 2: PENDING CROSS-CHECK QUEUE (FOR DR. LOHANI) */}
              {litTab === 'pending' && (
                <div className="px-5 pt-5 pb-5 sm:px-7">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e3c882] bg-[#fcf6e3] p-4 text-xs dark:border-[#6e5520] dark:bg-[#2b220f]">
                    <div className="flex items-start gap-2.5 max-w-3xl">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9a6700] dark:text-[#f0cb78]" />
                      <div>
                        <p className="font-bold text-[#6e4900] dark:text-[#f5d88a]">
                          Not Verified Yet — Held Back for Dr. Neeta Lohani&apos;s Cross-Check
                        </p>
                        <p className="mt-0.5 leading-relaxed text-[#7c5812] dark:text-[#e3c98a]">
                          These <strong>{pendingPapers.length} records</strong> are excluded from the public Verified Archive because of incomplete metadata, Crossref match issues, or borderline topic relevance. Export the CSV below (it includes blank <em>Decision</em> and <em>Notes</em> columns for Excel sign-off).
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => exportCrossCheckCsv('pending')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#9a6700] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#7d5300] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export Pending CSV ({pendingPapers.length})
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] bg-[var(--table-head)] text-[11px] font-semibold text-[var(--text-primary)]">
                          <th className="w-10 px-3 py-2.5 text-center">#</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="w-[30%] px-3 py-2.5">Title &amp; Authors</th>
                          <th className="w-[24%] px-3 py-2.5">Why Pending Cross-Check</th>
                          <th className="px-3 py-2.5">Sources</th>
                          <th className="px-3 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {pendingPapers.map((p, idx) => (
                          <tr key={p.id} className="align-top hover:bg-[var(--table-hover)]">
                            <td className="px-3 py-3 text-center text-[var(--text-muted)]">{idx + 1}</td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#f8efd9] px-2 py-0.5 text-[10px] font-bold text-[#855a0a] dark:bg-[#3d3013] dark:text-[#f0cb78]">
                                <Clock className="h-2.5 w-2.5" />
                                {p.verification_status}
                              </span>
                              <div className="mt-1 text-[10px] text-[var(--text-muted)]">
                                {formatDateBadge(p).primary}
                                {p.soyqtldb_match?.indexed && (
                                  <span className="block font-semibold text-[#1e4f8a] dark:text-[#95c4f4]">
                                    Already in soyQTLdb ✓
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="font-semibold leading-snug text-[var(--text-primary)]">{stripHtml(p.title)}</div>
                              <div className="mt-1 text-[10.5px] text-[var(--text-muted)]">
                                {shortAuthors(p.authors)} · <em>{p.journal}</em>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-[11px] font-medium leading-relaxed text-[#5c3e05] dark:text-[#e8ce8f]">
                              {pendingReason(p)}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <div className="flex flex-col gap-1">
                                {p.doi && (
                                  <a
                                    href={`https://doi.org/${p.doi}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex w-fit items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--link)] hover:underline"
                                  >
                                    <Link2 className="h-3 w-3" /> DOI ↗
                                  </a>
                                )}
                                {p.source_url && (
                                  <a
                                    href={p.source_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[10px] font-semibold text-[var(--botanical)] hover:underline"
                                  >
                                    PubMed {p.source_id} ↗
                                  </a>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setActivePaper(p)}
                                className="rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[#9a6700] cursor-pointer"
                              >
                                Inspect
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: REJECTED AUDIT LOG */}
              {litTab === 'rejected' && (
                <div className="px-5 pt-5 pb-5 sm:px-7">
                  <div className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 text-xs text-[var(--text-secondary)]">
                    <strong>Audit Transparency:</strong> These <strong>{rejectedPapers.length} records</strong> were deliberately rejected during PubMed/manual screening (e.g., animal feed trials, insect pests, bacterial taxonomy, optical sensors, or corrigenda) and are preserved here instead of being silently deleted.
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <table className="w-full min-w-[900px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] bg-[var(--table-head)] text-[11px] font-semibold text-[var(--text-primary)]">
                          <th className="w-10 px-3 py-2.5 text-center">#</th>
                          <th className="px-3 py-2.5">ID / Status</th>
                          <th className="w-[38%] px-3 py-2.5">Title &amp; Journal</th>
                          <th className="w-[30%] px-3 py-2.5">Rejection Reason</th>
                          <th className="px-3 py-2.5">Source</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {rejectedPapers.map((p, idx) => (
                          <tr key={p.id} className="align-top hover:bg-[var(--table-hover)]">
                            <td className="px-3 py-3 text-center text-[var(--text-muted)]">{idx + 1}</td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#f5e1e1] px-2 py-0.5 text-[10px] font-bold text-[#8c2d2d] dark:bg-[#3f1f1f] dark:text-[#f0a5a5]">
                                <XCircle className="h-2.5 w-2.5" /> REJECTED
                              </span>
                              <div className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">{p.id}</div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="font-medium text-[var(--text-primary)]">{stripHtml(p.title)}</div>
                              <div className="mt-0.5 text-[10.5px] italic text-[var(--text-muted)]">
                                {p.journal} {p.year ? `(${p.year})` : ''}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-[11px] text-[var(--text-secondary)]">{humanizeReason(p.reason || '')}</td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              {p.source_url && (
                                <a
                                  href={p.source_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[10.5px] font-semibold text-[var(--link)] hover:underline"
                                >
                                  PubMed ↗
                                </a>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* LAB QTL & GWAS GATEWAY (LINKS TO SOYQTLDB — NO DUPLICATE QTL DATA) */}
          {activeNav === 'soyqtldb' && <SoyQtlDbPortalSection />}

          {/* METHODOLOGY & TRANSPARENCY VIEW */}
          {activeNav === 'methodology' && (
            <MethodologySection
              onOpenVerified={() => {
                setLitTab('verified');
                setActiveNav('literature');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenPending={() => {
                setLitTab('pending');
                setActiveNav('literature');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenSoyQtlDb={() => {
                setActiveNav('soyqtldb');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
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
                  <a
                    href="https://www.linkedin.com/in/parth-sharma-688170372"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--forest)] transition-colors hover:border-[var(--botanical)] hover:bg-[var(--badge-bg)] dark:text-[#9de0b5]"
                  >
                    LinkedIn ↗
                  </a>
                </div>
                <div className="space-y-3 md:col-span-8">
                  <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
                    About This Knowledge Base
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    The <strong>Open Soybean Genetics Knowledge Base</strong> hosts <strong>{papers.length.toLocaleString()} independently verified</strong> <em>Glycine max</em> papers (plus <strong>{pendingPapers.length.toLocaleString()} pending cross-check</strong> in a dedicated review tab), organized by research themes and linked directly to Lohani Lab&apos;s <strong>SoybeanQTLdb v1.0</strong> for QTL and GWAS data.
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

              <div className="mt-7 grid gap-4 border-t border-[var(--border)] pt-6 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--botanical)]">
                    Data Update Cadence
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Automated weekly discovery runs every Monday (02:00 UTC) via PubMed &amp; Crossref into the Pending Review queue. No record goes live without human verification.
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--botanical)]">
                    How to Cite
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Sharma, P., &amp; Lohani, N. (2026). <em>Open Soybean Genetics Knowledge Base</em>. Lohani Lab, Thapar Institute of Engineering &amp; Technology.
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--botanical)]">
                    Open Science &amp; Sources
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Built strictly from public bibliographic APIs (NCBI PubMed, Europe PMC, Crossref) and linked read-only to SoybeanQTLdb v1.0. Zero invented metadata.
                  </p>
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
              role="dialog"
              aria-modal="true"
              aria-label="Paper abstract and provenance"
              className="panel-card relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl px-6 pb-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 z-10 -mx-6 mb-3 flex items-center justify-between border-b border-[var(--border)] bg-[var(--panel-bg)]/95 px-6 py-3 backdrop-blur-xs">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Abstract &amp; Provenance
                </span>
                <button
                  type="button"
                  onClick={() => setActivePaper(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-soft)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Close abstract"
                >
                  <span>Close</span>
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {activePaper.verification_status === 'VERIFIED' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--oa-bg)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--oa-text)]">
                    <CheckCircle2 className="h-3 w-3" />
                    VERIFIED
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f8efd9] px-2.5 py-0.5 text-[10px] font-bold text-[#855a0a] dark:bg-[#3d3013] dark:text-[#f0cb78]">
                    <Clock className="h-3 w-3" />
                    {activePaper.verification_status || 'REQUIRES REVIEW'} (Not Yet Published)
                  </span>
                )}
                <span className="italic text-[var(--text-secondary)]">{activePaper.journal}</span>
                <span className="font-semibold text-[var(--text-muted)]">· {activePaper.year ?? 'n.d.'}</span>
              </div>

              {activePaper.verification_status !== 'VERIFIED' && (
                <div className="mt-3 rounded-lg border border-[#e3c882] bg-[#fcf6e3] p-2.5 text-[11px] text-[#7c5812] dark:border-[#6e5520] dark:bg-[#2b220f] dark:text-[#e3c98a]">
                  <strong>Why held for review:</strong> {pendingReason(activePaper)}
                </div>
              )}

              <h3 className="font-serif-heading mt-2 text-xl font-bold text-[var(--text-primary)]">
                {stripHtml(activePaper.title)}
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
                  <strong>{activePaper.last_verified || 'Pending'}</strong>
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
                      ? `${Math.round(activePaper.evidence.crossref_title_match * 100)}%`
                      : 'Not reported'}
                  </strong>
                </div>
              </div>

              {(() => {
                const { objective, finding } = extractObjectiveAndFinding(activePaper.abstract);
                if (!objective && !finding) return null;
                return (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {objective && (
                      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--forest)] dark:text-[#9de0b5]">
                          Objective (From Verified Abstract)
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">{objective}</p>
                      </div>
                    )}
                    {finding && (
                      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--botanical)]">
                          Key Finding (From Verified Abstract)
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">{finding}</p>
                      </div>
                    )}
                  </div>
                );
              })()}

              <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                {activePaper.abstract || 'Abstract not reported.'}
              </p>

              {(() => {
                const terms = detectGlossaryTerms(`${activePaper.title} ${activePaper.abstract || ''}`);
                if (terms.length === 0) return null;
                return (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Key Terms:
                    </span>
                    {terms.map((t) => {
                      const info = GLOSSARY_DEFINITIONS[t];
                      return (
                        <span
                          key={t}
                          title={`${info.full}: ${info.desc}`}
                          className="cursor-help rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
                        >
                          {t} <span className="text-[var(--text-muted)]">ⓘ</span>
                        </span>
                      );
                    })}
                  </div>
                );
              })()}

              {(() => {
                const genes = extractGeneMentions(activePaper.title, activePaper.abstract);
                if (genes.length === 0) return null;
                return (
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Detected Genes / Loci:
                    </span>
                    {genes.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          setSearchQuery(g);
                          setActivePaper(null);
                          setActiveNav('literature');
                          setLitTab('verified');
                        }}
                        className="rounded-md border border-[var(--border)] bg-[var(--badge-bg)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--forest)] hover:border-[var(--botanical)] dark:text-[#9de0b5] cursor-pointer"
                        title={`Filter literature by ${g}`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                );
              })()}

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
                <button
                  type="button"
                  onClick={() => copyCitation(`${activePaper.id}-apa`, toAPA(activePaper))}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                >
                  {copiedId === `${activePaper.id}-apa` ? 'Copied APA!' : 'Copy APA'}
                </button>
                <button
                  type="button"
                  onClick={() => printPaperSummary(activePaper)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)] cursor-pointer"
                >
                  Print / Save PDF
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
                <a
                  href={`https://scholar.google.com/scholar?q=${encodeURIComponent(
                    stripHtml(activePaper.title),
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--botanical)]"
                >
                  Google Scholar ↗
                </a>
                {activePaper.soyqtldb_match?.indexed && activePaper.soyqtldb_match.url && (
                  <a
                    href={activePaper.soyqtldb_match.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-[var(--border)] bg-[var(--badge-bg)] px-4 py-2 text-xs font-semibold text-[var(--forest)] dark:text-[#9de0b5]"
                  >
                    {activePaper.soyqtldb_match.records > 0
                      ? `View in soyQTLdb (${activePaper.soyqtldb_match.records} loci) ↗`
                      : 'Listed in soyQTLdb (screened) ↗'}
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

              {/* SAVED READING COLLECTIONS */}
              <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[var(--text-primary)]">
                    Save to Reading Collection:
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newCollectionName}
                      onChange={(e) => setNewCollectionName(e.target.value)}
                      placeholder="New collection..."
                      className="w-32 rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const name = newCollectionName.trim();
                        if (!name) return;
                        setCollections((prev) => ({
                          ...prev,
                          [name]: Array.from(new Set([...(prev[name] || []), activePaper.id])),
                        }));
                        setNewCollectionName('');
                      }}
                      className="rounded bg-[var(--forest)] px-2 py-1 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Object.entries(collections).map(([colName, ids]) => {
                    const inCol = ids.includes(activePaper.id);
                    return (
                      <button
                        key={colName}
                        type="button"
                        onClick={() => togglePaperInCollection(colName, activePaper.id)}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                          inCol
                            ? 'border-[var(--forest)] bg-[var(--forest)] text-white'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]'
                        }`}
                      >
                        {inCol ? '✓ ' : '+ '}
                        {colName} ({ids.length})
                      </button>
                    );
                  })}
                </div>
              </div>

              {(() => {
                const related = getRelatedPapers(activePaper, papers, 3);
                if (related.length === 0) return null;
                return (
                  <div className="mt-5 border-t border-[var(--border)] pt-4">
                    <div className="mb-2 text-xs font-bold text-[var(--text-primary)]">
                      Related Verified Papers
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {related.map((rp) => (
                        <button
                          key={rp.id}
                          type="button"
                          onClick={() => setActivePaper(rp)}
                          className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-2.5 text-left transition hover:border-[var(--botanical)] cursor-pointer"
                        >
                          <div className="text-[10px] font-semibold text-[var(--botanical)]">
                            {rp.year} · {rp.journal}
                          </div>
                          <div className="mt-1 line-clamp-2 text-xs font-semibold text-[var(--text-primary)]">
                            {rp.title}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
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
              role="dialog"
              aria-modal="true"
              aria-label="Suggest a publication"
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

        {/* SUBTLE LOHANI LAB RESOURCES FOOTER */}
        <footer className="mx-auto mt-6 flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--panel-bg)] px-5 py-3 text-[11px] text-[var(--text-muted)] sm:pr-14">
          <span>
            Part of <strong>Lohani Lab</strong> (Thapar Institute of Engineering &amp; Technology) · Dedicated Literature Knowledge Base
          </span>
          <div className="flex flex-wrap items-center gap-3 font-medium">
            <span>Other Lab Resources:</span>
            <a href={LOHANILAB_URL} target="_blank" rel="noreferrer" className="text-[var(--forest)] hover:underline">
              lohanilab.com ↗
            </a>
            <a href={SOYQTLDB_URL} target="_blank" rel="noreferrer" className="text-[var(--forest)] hover:underline">
              SoybeanQTLdb (QTL &amp; GWAS) ↗
            </a>
            <span className="text-[var(--text-muted)]">· DEG &amp; Variant DBs (upcoming)</span>
          </div>
        </footer>

        {activeNav === 'literature' && (
          <SoyGeneAssistant
            papers={papers}
            onNavigateLiterature={(q) => {
              if (q) {
                setSearchInput(q);
                setSearchQuery(q);
                setPage(1);
              }
              setLitTab('verified');
              setActiveNav('literature');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateSoyQtlDb={() => {
              window.open(SOYQTLDB_URL, '_blank', 'noopener,noreferrer');
            }}
            onNavigateMethodology={() => {
              setActiveNav('methodology');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </div>
    </MotionConfig>
  );
}

function StatCell({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-2 py-2.5 text-center">
      <div className="mb-1">{icon}</div>
      <div className="font-serif-heading text-xl font-bold text-[var(--text-primary)]">{value}</div>
      <div className="mt-0.5 text-[10px] leading-tight text-[var(--text-secondary)]">{label}</div>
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

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import type { LiteraturePaper } from '../types';

const SOYQTLDB_URL = 'https://soybeanqtldb.org/';

interface SoyGeneAssistantProps {
  papers: LiteraturePaper[];
  onNavigateLiterature: (query?: string) => void;
  onNavigateSoyQtlDb: () => void;
  onNavigateMethodology: () => void;
}

interface ChatMsg {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  links?: { label: string; onClick?: () => void; href?: string }[];
}

const SUGGESTED = [
  'Find drought papers',
  'What is a QTL?',
  'Explain GWAS simply',
  'How are papers verified?',
  'Where are QTL & GWAS loci?',
];

export function SoyGeneAssistant({
  papers,
  onNavigateLiterature,
  onNavigateSoyQtlDb,
  onNavigateMethodology,
}: SoyGeneAssistantProps) {
  const [open, setOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello! I'm SoyGene Assistant (local rule-based search — not an external LLM). Ask me to search our ${papers.length} verified soybean papers, explain genetics terms, or point you to Lohani Lab's SoybeanQTLdb.`,
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    try {
      if (localStorage.getItem('soygene_welcome_seen')) return;
    } catch {
      return;
    }
    const timer = setTimeout(() => setShowWelcome(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const dismissWelcome = () => {
    setShowWelcome(false);
    try {
      localStorage.setItem('soygene_welcome_seen', '1');
    } catch {
      // ignore storage errors
    }
  };

  const replyTo = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    const lower = q.toLowerCase();
    const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: 'user', text: q };
    let botMsg: ChatMsg;

    if (lower.includes('verif') || lower.includes('hallucin') || lower.includes('curat')) {
      botMsg = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: 'Every public paper is retrieved from NCBI PubMed XML, cross-checked against Crossref DOI metadata (title similarity >= 0.72), filtered for soybean genetics relevance, and kept in a human-review queue if newly discovered.',
        links: [{ label: 'Read Verification Methodology', onClick: () => { onNavigateMethodology(); setOpen(false); } }],
      };
    } else if (lower.includes('where') && (lower.includes('qtl') || lower.includes('gwas'))) {
      botMsg = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: 'Curated QTL & GWAS loci (16,661 records unified on Wm82.a4) are maintained by Lohani Lab in SoybeanQTLdb v1.0. Legacy prototype rows in this repo were quarantined after Crossref DOI auditing.',
        links: [
          { label: 'View Integration Summary', onClick: () => { onNavigateSoyQtlDb(); setOpen(false); } },
          { label: 'Open SoybeanQTLdb v1.0', href: SOYQTLDB_URL },
        ],
      };
    } else if (lower.includes('qtl')) {
      botMsg = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: 'A QTL (Quantitative Trait Locus) is a chromosome interval linked to measurable variation in a trait (such as seed protein, oil, or resistance) in a segregating mapping population, evaluated using LOD scores and R².',
        links: [
          { label: 'Search QTL Mapping papers here', onClick: () => { onNavigateLiterature('QTL'); setOpen(false); } },
          { label: 'Browse 7,674 QTLs on SoybeanQTLdb', href: SOYQTLDB_URL },
        ],
      };
    } else if (lower.includes('gwas')) {
      botMsg = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: 'GWAS (Genome-Wide Association Study) scans diverse soybean lines for SNPs associated with a trait, reported using -log₁₀(p) significance and Minor Allele Frequency (MAF).',
        links: [
          { label: 'Search GWAS papers here', onClick: () => { onNavigateLiterature('GWAS'); setOpen(false); } },
          { label: 'Browse 8,987 GWAS loci on SoybeanQTLdb', href: SOYQTLDB_URL },
        ],
      };
    } else {
      const kw = lower.replace(/\b(find|papers|show|me|about|related|to|explain|search|for)\b/g, ' ').replace(/\s+/g, ' ').trim();
      const hits = kw
        ? papers.filter((p) =>
            `${p.title} ${p.abstract ?? ''} ${p.topics.join(' ')} ${(p.keywords ?? []).join(' ')}`
              .toLowerCase()
              .includes(kw),
          )
        : [];
      botMsg = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text:
          hits.length > 0
            ? `Database lookup: found ${hits.length} verified paper(s) matching "${kw}".`
            : `No direct match for "${q}" in the ${papers.length} verified papers. Try "drought", "protein", "nodulation", "flowering", "QTL", or "How are papers verified?".`,
        links:
          hits.length > 0
            ? [{ label: `Filter Literature by "${kw}"`, onClick: () => { onNavigateLiterature(kw); setOpen(false); } }]
            : [],
      };
    }

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {showWelcome && !open && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="panel-card relative w-[calc(100vw-2rem)] max-w-[310px] rounded-2xl p-4 text-xs"
            role="dialog"
            aria-label="SoyGene Assistant welcome"
          >
            <button
              type="button"
              onClick={dismissWelcome}
              className="absolute top-2.5 right-2.5 rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Dismiss welcome message"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <p className="pr-6 font-serif-heading text-[13px] font-bold leading-snug text-[var(--text-primary)]">
              Hello! Welcome to the Open Soybean Genetics Knowledge Base!
            </p>
            <p className="mt-1.5 leading-relaxed text-[var(--text-secondary)]">
              I&apos;m SoyGene Assistant, a local search helper for navigating verified soybean research.
            </p>
            <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-[var(--text-secondary)]">
              <li>{papers.length} PubMed &amp; Crossref verified papers.</li>
              <li>Provenance &amp; verification details per record.</li>
              <li>Direct links to Lohani Lab&apos;s SoybeanQTLdb v1.0.</li>
            </ul>
            <button
              type="button"
              onClick={() => {
                dismissWelcome();
                setOpen(true);
              }}
              className="mt-3 w-full rounded-lg bg-[var(--forest)] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--forest-hover)] cursor-pointer"
            >
              Start Exploring
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {open && (
        <div className="panel-card flex h-[420px] max-h-[72vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--forest)] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4" />
              <div>
                <p className="text-xs font-bold">SoyGene Assistant</p>
                <p className="text-[10px] text-white/75">Local rule-based search (no external AI)</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded p-1 hover:bg-white/15 cursor-pointer"
              aria-label="Close assistant"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto bg-[var(--surface)] p-3 text-xs">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[90%] rounded-xl px-3 py-2 leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[var(--forest)] text-white'
                      : 'border border-[var(--border)] bg-[var(--panel-bg)] text-[var(--text-primary)]'
                  }`}
                >
                  <p>{m.text}</p>
                  {m.links && m.links.length > 0 && (
                    <div className="mt-2 space-y-1 border-t border-[var(--border)] pt-1.5">
                      {m.links.map((lk) =>
                        lk.href ? (
                          <a
                            key={lk.label}
                            href={lk.href}
                            target="_blank"
                            rel="noreferrer"
                            className="block w-full rounded bg-[var(--badge-bg)] px-2 py-1 text-left text-[11px] font-semibold text-[var(--badge-text)] hover:opacity-85"
                          >
                            {lk.label} ↗
                          </a>
                        ) : (
                          <button
                            key={lk.label}
                            type="button"
                            onClick={lk.onClick}
                            className="block w-full rounded bg-[var(--badge-bg)] px-2 py-1 text-left text-[11px] font-semibold text-[var(--badge-text)] hover:opacity-85 cursor-pointer"
                          >
                            {lk.label} →
                          </button>
                        ),
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SUGGESTED.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => replyTo(s)}
                    className="rounded-full border border-[var(--border)] bg-[var(--panel-bg)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--botanical)] cursor-pointer"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              replyTo(input);
            }}
            className="flex items-center gap-2 border-t border-[var(--border)] bg-[var(--panel-bg)] p-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search verified papers or terms..."
              className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
            />
            <button
              type="submit"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--forest)] text-white cursor-pointer"
              aria-label="Send"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--panel-bg)]/90 text-[var(--forest)] opacity-80 shadow-sm backdrop-blur-xs transition-all hover:opacity-100 hover:bg-[var(--forest)] hover:text-white dark:text-[#9de0b5] cursor-pointer"
        title="SoyGene Assistant (local search)"
        aria-label="Toggle SoyGene Assistant"
      >
        <Sparkles className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

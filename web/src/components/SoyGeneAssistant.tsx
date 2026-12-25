import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import type { GWASRecord, LiteraturePaper, QTLRecord } from '../types';

interface SoyGeneAssistantProps {
  papers: LiteraturePaper[];
  qtls: QTLRecord[];
  gwasList: GWASRecord[];
  onNavigateLiterature: (query?: string) => void;
  onNavigateCatalogue: (tab: 'qtl' | 'gwas', chr?: string) => void;
}

interface ChatMsg {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  links?: { label: string; onClick: () => void }[];
}

const SUGGESTED = [
  'What is a QTL?',
  'Explain GWAS simply',
  'Show Gm20 records',
  'Find drought papers',
  'Explain qPro-20-1',
];

export function SoyGeneAssistant({
  papers,
  qtls,
  gwasList,
  onNavigateLiterature,
  onNavigateCatalogue,
}: SoyGeneAssistantProps) {
  const [open, setOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello! I'm SoyGene Assistant. Ask me about soybean genetics terms (QTL, GWAS, LOD, MAF), chromosomes (Gm01–Gm20), or search our ${papers.length} papers, ${qtls.length} QTLs, and ${gwasList.length} GWAS loci.`,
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
    const timer = setTimeout(() => {
      setShowWelcome(true);
    }, 1500);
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

  const startExploring = () => {
    dismissWelcome();
    setOpen(true);
  };

  const replyTo = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    const lower = q.toLowerCase();
    const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: 'user', text: q };

    let botMsg: ChatMsg;

    const chrMatch = lower.match(/\bgm(0[1-9]|1[0-9]|20)\b/i);
    if (chrMatch) {
      const chr = `Gm${chrMatch[1]}`;
      const cQ = qtls.filter((x) => x.chromosome === chr);
      const cG = gwasList.filter((x) => x.chromosome === chr);
      botMsg = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: `On chromosome ${chr}, our database has ${cQ.length} QTL record(s) and ${cG.length} GWAS locus/loci.`,
        links: [
          ...(cQ.length > 0 ? [{ label: `View ${chr} in QTL Catalogue`, onClick: () => { onNavigateCatalogue('qtl', chr); setOpen(false); } }] : []),
          ...(cG.length > 0 ? [{ label: `View ${chr} in GWAS Catalogue`, onClick: () => { onNavigateCatalogue('gwas', chr); setOpen(false); } }] : []),
        ],
      };
    } else if (qtls.some((x) => lower.includes(x.qtl_id.toLowerCase()))) {
      const found = qtls.find((x) => lower.includes(x.qtl_id.toLowerCase()))!;
      botMsg = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: `${found.qtl_id} is a ${found.trait} QTL on ${found.chromosome} (${found.start_pos?.toLocaleString()}–${found.end_pos?.toLocaleString()} bp, ${found.genome_build}) with LOD ${found.lod_score} and R² ${found.r2_percent}% in ${found.population}.`,
        links: [{ label: `Open ${found.chromosome} in QTL Catalogue`, onClick: () => { onNavigateCatalogue('qtl', found.chromosome); setOpen(false); } }],
      };
    } else if (lower.includes('qtl')) {
      botMsg = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: 'A QTL (Quantitative Trait Locus) is a chromosome region linked to measurable variation in a trait like seed protein, oil, or yield, measured using LOD confidence and R² variance explained.',
        links: [{ label: `Browse all ${qtls.length} QTLs`, onClick: () => { onNavigateCatalogue('qtl', 'all'); setOpen(false); } }],
      };
    } else if (lower.includes('gwas')) {
      botMsg = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: 'GWAS (Genome-Wide Association Study) scans diverse soybean lines for SNPs associated with traits, reported using -log₁₀(p) significance and Minor Allele Frequency (MAF).',
        links: [{ label: `Browse all ${gwasList.length} GWAS loci`, onClick: () => { onNavigateCatalogue('gwas', 'all'); setOpen(false); } }],
      };
    } else {
      const kw = lower.replace(/(find|papers|show|me|about|related|to|explain)/g, ' ').trim();
      const hits = papers.filter((p) =>
        `${p.title} ${p.abstract} ${p.topics.join(' ')}`.toLowerCase().includes(kw),
      );
      botMsg = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: hits.length > 0
          ? `Found ${hits.length} paper(s) matching "${kw}" in the Literature Archive.`
          : `I searched our ${papers.length} papers, ${qtls.length} QTLs, and ${gwasList.length} GWAS loci. Try asking about "Gm20", "qPro-20-1", "drought", or "What is GWAS?".`,
        links: hits.length > 0
          ? [{ label: `Open "${kw}" in Literature Archive`, onClick: () => { onNavigateLiterature(kw); setOpen(false); } }]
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
              I&apos;m SoyGene Assistant, and I&apos;m here to help you navigate the platform.
            </p>
            <p className="mt-2 font-medium text-[var(--text-primary)]">You can explore:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-[var(--text-secondary)]">
              <li>{papers.length} curated soybean research papers.</li>
              <li>Published QTL records.</li>
              <li>GWAS findings.</li>
              <li>Soybean chromosomes and genetic information.</li>
            </ul>
            <p className="mt-2 text-[11px] text-[var(--text-muted)]">
              Need help finding something? Just ask me!
            </p>
            <button
              type="button"
              onClick={startExploring}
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
                <p className="text-[10px] text-white/75">Local knowledge base search</p>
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
                      {m.links.map((lk) => (
                        <button
                          key={lk.label}
                          type="button"
                          onClick={lk.onClick}
                          className="block w-full rounded bg-[var(--badge-bg)] px-2 py-1 text-left text-[11px] font-semibold text-[var(--badge-text)] hover:opacity-85 cursor-pointer"
                        >
                          {lk.label} →
                        </button>
                      ))}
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
              placeholder="Ask about QTL, GWAS, Gm20..."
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
        className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--forest)] text-white shadow-lg hover:bg-[var(--forest-hover)] cursor-pointer"
        title="SoyGene Assistant"
        aria-label="Toggle SoyGene Assistant"
      >
        <Sparkles className="h-4 w-4" />
      </button>
    </div>
  );
}

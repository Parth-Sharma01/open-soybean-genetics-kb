import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, Dna, FileText, GraduationCap, Search, Sparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { candidateGenes, gwasList, papers, qtls } from '../utils/search';
import { GLOSSARY_TERMS } from '../data/glossary';
import { LESSONS } from '../data/learning';

export function GlobalSearchModal() {
  const { globalSearchOpen, setGlobalSearchOpen } = useApp();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (globalSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [globalSearchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        papers: papers.slice(0, 3),
        qtls: qtls.slice(0, 2),
        gwas: gwasList.slice(0, 2),
        genes: candidateGenes.slice(0, 2),
        glossary: GLOSSARY_TERMS.slice(0, 2),
        lessons: LESSONS.slice(0, 2),
      };
    }
    return {
      papers: papers
        .filter((p) => `${p.title} ${p.authors.join(' ')} ${p.doi} ${p.topics.join(' ')}`.toLowerCase().includes(q))
        .slice(0, 5),
      qtls: qtls
        .filter((x) => `${x.qtl_id} ${x.trait} ${x.chromosome} ${x.flanking_markers} ${x.trait_category}`.toLowerCase().includes(q))
        .slice(0, 4),
      gwas: gwasList
        .filter((x) => `${x.gwas_id} ${x.snp_id} ${x.trait} ${x.chromosome} ${x.candidate_genes}`.toLowerCase().includes(q))
        .slice(0, 4),
      genes: candidateGenes
        .filter((g) => `${g.geneId} ${g.symbol ?? ''} ${g.traits.join(' ')} ${g.chromosome}`.toLowerCase().includes(q))
        .slice(0, 4),
      glossary: GLOSSARY_TERMS
        .filter((t) => `${t.term} ${t.fullName ?? ''} ${t.simple}`.toLowerCase().includes(q))
        .slice(0, 3),
      lessons: LESSONS
        .filter((l) => `${l.title} ${l.summary} ${l.keyTerms.join(' ')}`.toLowerCase().includes(q))
        .slice(0, 3),
    };
  }, [query]);

  const go = (to: string) => {
    navigate(to);
    setGlobalSearchOpen(false);
  };

  const total =
    results.papers.length +
    results.qtls.length +
    results.gwas.length +
    results.genes.length +
    results.glossary.length +
    results.lessons.length;

  return (
    <AnimatePresence>
      {globalSearchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-16 backdrop-blur-xs sm:pt-24"
          onClick={() => setGlobalSearchOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="surface-card w-full max-w-2xl overflow-hidden rounded-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
              <Search className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search papers, QTLs, GWAS SNPs, Gm01–Gm20, genes, lessons, glossary..."
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setGlobalSearchOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[62vh] space-y-4 overflow-y-auto p-4">
              {total === 0 && (
                <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                  No local records matched &ldquo;{query}&rdquo;.
                </p>
              )}

              {results.papers.length > 0 && (
                <Section title="Research Papers" icon={<FileText className="h-3.5 w-3.5" />}>
                  {results.papers.map((p) => (
                    <Item
                      key={p.id}
                      label={p.title}
                      meta={`${p.journal} · ${p.year ?? 'n.d.'}`}
                      onClick={() => go(`/literature/${encodeURIComponent(p.id)}`)}
                    />
                  ))}
                </Section>
              )}

              {results.qtls.length > 0 && (
                <Section title="QTL Records" icon={<Dna className="h-3.5 w-3.5" />}>
                  {results.qtls.map((q) => (
                    <Item
                      key={q.qtl_id}
                      label={`${q.qtl_id} — ${q.trait}`}
                      meta={`${q.chromosome} · LOD ${q.lod_score} · R² ${q.r2_percent}%`}
                      onClick={() => go(`/qtl?chr=${q.chromosome}`)}
                    />
                  ))}
                </Section>
              )}

              {results.gwas.length > 0 && (
                <Section title="GWAS Loci" icon={<Sparkles className="h-3.5 w-3.5" />}>
                  {results.gwas.map((g) => (
                    <Item
                      key={g.gwas_id}
                      label={`${g.gwas_id} (${g.snp_id}) — ${g.trait}`}
                      meta={`${g.chromosome} · -log₁₀(p) ${g.minus_log10_p}`}
                      onClick={() => go(`/gwas?chr=${g.chromosome}`)}
                    />
                  ))}
                </Section>
              )}

              {results.genes.length > 0 && (
                <Section title="Candidate Genes" icon={<Dna className="h-3.5 w-3.5" />}>
                  {results.genes.map((g) => (
                    <Item
                      key={g.geneId}
                      label={g.displayName}
                      meta={`${g.chromosome} · ${g.traits.join(', ')}`}
                      onClick={() => go('/genes')}
                    />
                  ))}
                </Section>
              )}

              {results.lessons.length > 0 && (
                <Section title="Learning Hub" icon={<GraduationCap className="h-3.5 w-3.5" />}>
                  {results.lessons.map((l) => (
                    <Item
                      key={l.id}
                      label={l.title}
                      meta={`${l.level} · ${l.duration}`}
                      onClick={() => go(`/learning?lesson=${l.id}`)}
                    />
                  ))}
                </Section>
              )}

              {results.glossary.length > 0 && (
                <Section title="Scientific Glossary" icon={<BookOpen className="h-3.5 w-3.5" />}>
                  {results.glossary.map((t) => (
                    <Item
                      key={t.id}
                      label={`${t.term}${t.fullName ? ` — ${t.fullName}` : ''}`}
                      meta={t.category}
                      onClick={() => go('/glossary')}
                    />
                  ))}
                </Section>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-2 text-xs text-[var(--text-muted)]">
              <span>Press Esc to close</span>
              <span className="font-mono">Ctrl + K</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 flex items-center gap-1.5 px-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        {icon}
        {title}
      </p>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function Item({ label, meta, onClick }: { label: string; meta: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-[var(--accent-soft)] cursor-pointer"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)]">
          {label}
        </p>
        <p className="truncate text-xs text-[var(--text-muted)]">{meta}</p>
      </div>
      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
    </button>
  );
}

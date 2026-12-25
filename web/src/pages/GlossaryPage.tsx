import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { GLOSSARY_TERMS } from '../data/glossary';

export function GlossaryPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const categories = useMemo(
    () => Array.from(new Set(GLOSSARY_TERMS.map((g) => g.category))),
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((g) => {
      if (category !== 'all' && g.category !== category) return false;
      if (!q) return true;
      return `${g.term} ${g.fullName ?? ''} ${g.simple} ${g.scientific} ${g.example}`
        .toLowerCase()
        .includes(q);
    });
  }, [query, category]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          Reference Dictionary
        </p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Scientific Glossary</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Clear beginner and scientific definitions, formulas, and soybean examples for core genomics, QTL mapping, and GWAS terminology.
        </p>
      </div>

      <div className="surface-card mb-6 flex flex-wrap gap-2.5 rounded-2xl p-4">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search terms (e.g., QTL, GWAS, LOD, MAF, LD)..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-sm focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm focus:outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((g) => (
          <article key={g.id} className="surface-card flex flex-col rounded-2xl p-5">
            <span className="self-start rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
              {g.category}
            </span>
            <h2 className="mt-2.5 text-lg font-bold">{g.term}</h2>
            {g.fullName && <p className="text-xs text-[var(--text-muted)]">{g.fullName}</p>}
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-primary)]">{g.simple}</p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{g.scientific}</p>
            {g.formula && (
              <div className="mt-3 rounded-lg bg-[var(--bg-elevated)] px-3 py-2 font-mono text-xs text-[var(--accent-mint)]">
                {g.formula}
              </div>
            )}
            <p className="mt-3 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
              <strong className="text-[var(--text-primary)]">Example:</strong> {g.example}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

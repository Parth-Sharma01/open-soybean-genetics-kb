import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function Term({
  id,
  children,
  className = '',
}: {
  id: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const { openGlossaryTerm } = useApp();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openGlossaryTerm(id);
      }}
      className={`inline border-b border-dashed border-[var(--accent)]/70 font-medium text-[var(--accent-mint)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-bright)] cursor-pointer ${className}`}
      title={`Click for scientific definition of ${children ?? id}`}
    >
      {children ?? id}
    </button>
  );
}

export function GlossaryPopover() {
  const { activeGlossaryTerm, closeGlossaryTerm, openGlossaryTerm } = useApp();

  return (
    <AnimatePresence>
      {activeGlossaryTerm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={closeGlossaryTerm}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="surface-card relative w-full max-w-lg rounded-2xl p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="glossary-modal-title"
          >
            <button
              type="button"
              onClick={closeGlossaryTerm}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Close definition"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-3 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
                <BookOpen className="h-3.5 w-3.5" />
                {activeGlossaryTerm.category}
              </span>
            </div>

            <h3 id="glossary-modal-title" className="text-xl font-bold text-[var(--text-primary)]">
              {activeGlossaryTerm.term}
            </h3>
            {activeGlossaryTerm.fullName && (
              <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{activeGlossaryTerm.fullName}</p>
            )}

            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Simple Definition
                </p>
                <p className="mt-1 text-[var(--text-primary)]">{activeGlossaryTerm.simple}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Scientific Definition
                </p>
                <p className="mt-1 text-[var(--text-secondary)]">{activeGlossaryTerm.scientific}</p>
              </div>
              {activeGlossaryTerm.formula && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 font-mono text-xs text-[var(--accent-mint)]">
                  {activeGlossaryTerm.formula}
                </div>
              )}
              <div className="rounded-xl bg-[var(--accent-soft)]/60 p-3">
                <p className="text-xs font-semibold text-[var(--accent)]">Soybean Example</p>
                <p className="mt-1 text-xs text-[var(--text-primary)]">{activeGlossaryTerm.example}</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex flex-wrap gap-1.5">
                {activeGlossaryTerm.related.map((rel) => (
                  <button
                    key={rel}
                    type="button"
                    onClick={() => openGlossaryTerm(rel)}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    {rel}
                  </button>
                ))}
              </div>
              <Link
                to="/glossary"
                onClick={closeGlossaryTerm}
                className="text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                Full Glossary
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

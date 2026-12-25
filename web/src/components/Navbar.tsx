import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SoybeanDnaLogo } from './Logo';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Literature', to: '/literature' },
  { label: 'QTL', to: '/qtl' },
  { label: 'GWAS', to: '/gwas' },
  { label: 'Genome', to: '/genome' },
  { label: 'Traits', to: '/traits' },
  { label: 'Genes', to: '/genes' },
  { label: 'Learn', to: '/learning' },
  { label: 'Insights', to: '/insights' },
  { label: 'Downloads', to: '/downloads' },
];

export function Navbar() {
  const { theme, toggleTheme, bookmarks, setGlobalSearchOpen } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <SoybeanDnaLogo size={36} />
          <div className="leading-tight">
            <p className="whitespace-nowrap font-[var(--font-heading)] text-sm font-bold text-[var(--text-primary)] sm:text-[15px]">
              Open Soybean Genetics
            </p>
            <p className="hidden whitespace-nowrap text-[11px] text-[var(--text-muted)] sm:block">
              <em>Glycine max</em> Knowledge Base
            </p>
          </div>
        </Link>

        {/* Desktop horizontal nav */}
        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setGlobalSearchOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer"
            title="Global search (Ctrl+K)"
            aria-label="Open global search"
          >
            <Search className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden md:inline whitespace-nowrap">Search</span>
            <kbd className="hidden shrink-0 rounded bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] 2xl:inline">
              ⌘K
            </kbd>
          </button>

          <Link
            to="/literature?saved=1"
            className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            title={`Saved papers (${bookmarks.length})`}
            aria-label="Saved papers"
          >
            <Bookmark className="h-3.5 w-3.5" />
            {bookmarks.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[#041A10]">
                {bookmarks.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] xl:hidden cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive drawer for tablet & mobile */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] xl:hidden"
            aria-label="Mobile navigation"
          >
            <div className="grid grid-cols-2 gap-1.5 p-4 sm:grid-cols-3">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <NavLink
                to="/compare"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                Compare Tool
              </NavLink>
              <NavLink
                to="/glossary"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                Glossary
              </NavLink>
              <NavLink
                to="/curation"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                How We Curate Data
              </NavLink>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

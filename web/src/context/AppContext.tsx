import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { GLOSSARY_TERMS, type GlossaryTerm } from '../data/glossary';

export type ThemeMode = 'dark' | 'light';

export interface RecentItem {
  id: string;
  type: 'paper' | 'qtl' | 'gwas' | 'lesson' | 'gene';
  label: string;
  to: string;
  viewedAt: number;
}

export interface CompareSelection {
  qtlIds: string[];
  gwasIds: string[];
  paperIds: string[];
}

interface AppContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  bookmarks: string[];
  toggleBookmark: (paperId: string) => void;
  videoBookmarks: string[];
  toggleVideoBookmark: (videoId: string) => void;
  completedLessons: string[];
  markLessonComplete: (lessonId: string) => void;
  quizScores: Record<string, number>;
  saveQuizScore: (lessonId: string, scorePct: number) => void;
  recentItems: RecentItem[];
  addRecentItem: (item: Omit<RecentItem, 'viewedAt'>) => void;
  compare: CompareSelection;
  toggleCompare: (kind: 'qtlIds' | 'gwasIds' | 'paperIds', id: string) => void;
  clearCompare: () => void;
  globalSearchOpen: boolean;
  setGlobalSearchOpen: (open: boolean) => void;
  assistantOpen: boolean;
  setAssistantOpen: (open: boolean) => void;
  activeGlossaryTerm: GlossaryTerm | null;
  openGlossaryTerm: (termOrId: string) => void;
  closeGlossaryTerm: () => void;
  activePaperTitle?: string;
  setActivePaperTitle: (title?: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => readStorage<ThemeMode>('soygene_theme', 'dark'));
  const [bookmarks, setBookmarks] = useState<string[]>(() =>
    readStorage<string[]>('soybean_bookmarks', []),
  );
  const [videoBookmarks, setVideoBookmarks] = useState<string[]>(() =>
    readStorage<string[]>('soygene_video_bookmarks', []),
  );
  const [completedLessons, setCompletedLessons] = useState<string[]>(() =>
    readStorage<string[]>('soygene_completed_lessons', []),
  );
  const [quizScores, setQuizScores] = useState<Record<string, number>>(() =>
    readStorage<Record<string, number>>('soygene_quiz_scores', {}),
  );
  const [recentItems, setRecentItems] = useState<RecentItem[]>(() =>
    readStorage<RecentItem[]>('soygene_recent_items', []),
  );
  const [compare, setCompare] = useState<CompareSelection>(() =>
    readStorage<CompareSelection>('soygene_compare', {
      qtlIds: ['qPro-20-1'],
      gwasIds: ['GWAS-001'],
      paperIds: [],
    }),
  );

  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [activeGlossaryTerm, setActiveGlossaryTerm] = useState<GlossaryTerm | null>(null);
  const [activePaperTitle, setActivePaperTitle] = useState<string | undefined>(undefined);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('soygene_theme', JSON.stringify(theme));
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('soybean_bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    localStorage.setItem('soygene_video_bookmarks', JSON.stringify(videoBookmarks));
  }, [videoBookmarks]);

  useEffect(() => {
    localStorage.setItem('soygene_completed_lessons', JSON.stringify(completedLessons));
  }, [completedLessons]);

  useEffect(() => {
    localStorage.setItem('soygene_quiz_scores', JSON.stringify(quizScores));
  }, [quizScores]);

  useEffect(() => {
    localStorage.setItem('soygene_recent_items', JSON.stringify(recentItems));
  }, [recentItems]);

  useEffect(() => {
    localStorage.setItem('soygene_compare', JSON.stringify(compare));
  }, [compare]);

  // Global keyboard shortcut Cmd/Ctrl + K for Global Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setActiveGlossaryTerm(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
      bookmarks,
      toggleBookmark: (id) =>
        setBookmarks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
      videoBookmarks,
      toggleVideoBookmark: (id) =>
        setVideoBookmarks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
      completedLessons,
      markLessonComplete: (id) =>
        setCompletedLessons((prev) => (prev.includes(id) ? prev : [...prev, id])),
      quizScores,
      saveQuizScore: (lessonId, scorePct) =>
        setQuizScores((prev) => ({ ...prev, [lessonId]: Math.max(prev[lessonId] ?? 0, scorePct) })),
      recentItems,
      addRecentItem: (item) =>
        setRecentItems((prev) => {
          const filtered = prev.filter((x) => !(x.type === item.type && x.id === item.id));
          return [{ ...item, viewedAt: Date.now() }, ...filtered].slice(0, 12);
        }),
      compare,
      toggleCompare: (kind, id) =>
        setCompare((prev) => {
          const list = prev[kind];
          return {
            ...prev,
            [kind]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id].slice(-4),
          };
        }),
      clearCompare: () => setCompare({ qtlIds: [], gwasIds: [], paperIds: [] }),
      globalSearchOpen,
      setGlobalSearchOpen,
      assistantOpen,
      setAssistantOpen,
      activeGlossaryTerm,
      openGlossaryTerm: (termOrId) => {
        const norm = termOrId.trim().toLowerCase();
        const found = GLOSSARY_TERMS.find(
          (g) =>
            g.id === norm ||
            g.term.toLowerCase() === norm ||
            (g.fullName?.toLowerCase() === norm),
        );
        if (found) setActiveGlossaryTerm(found);
      },
      closeGlossaryTerm: () => setActiveGlossaryTerm(null),
      activePaperTitle,
      setActivePaperTitle,
    }),
    [
      theme,
      bookmarks,
      videoBookmarks,
      completedLessons,
      quizScores,
      recentItems,
      compare,
      globalSearchOpen,
      assistantOpen,
      activeGlossaryTerm,
      activePaperTitle,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

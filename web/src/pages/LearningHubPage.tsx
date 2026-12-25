import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  GraduationCap,
  Play,
  PlayCircle,
  Trophy,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  LEARNING_MODULES,
  LESSONS,
  WATCH_AND_LEARN_VIDEOS,
  type Lesson,
  type VideoPlaceholder,
} from '../data/learning';
import { InteractiveDiagram } from '../components/InteractiveDiagrams';
import { Term } from '../components/GlossaryPopover';

export function LearningHubPage() {
  const [params] = useSearchParams();
  const {
    completedLessons,
    markLessonComplete,
    quizScores,
    saveQuizScore,
    videoBookmarks,
    toggleVideoBookmark,
    addRecentItem,
  } = useApp();

  const [subTab, setSubTab] = useState<'lessons' | 'videos'>('lessons');
  const [selectedModule, setSelectedModule] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const initialLessonId = params.get('lesson');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(
    initialLessonId ? LESSONS.find((l) => l.id === initialLessonId) ?? LESSONS[0] : LESSONS[0],
  );
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Watch & Learn state
  const [videoCat, setVideoCat] = useState('all');
  const [activeVideo, setActiveVideo] = useState<VideoPlaceholder | null>(null);

  const filteredLessons = useMemo(
    () =>
      LESSONS.filter((l) => {
        if (selectedModule !== 'all' && l.moduleId !== selectedModule) return false;
        if (levelFilter !== 'all' && l.level !== levelFilter) return false;
        return true;
      }),
    [selectedModule, levelFilter],
  );

  const videoCategories = useMemo(
    () => Array.from(new Set(WATCH_AND_LEARN_VIDEOS.map((v) => v.category))),
    [],
  );

  const filteredVideos = useMemo(
    () => WATCH_AND_LEARN_VIDEOS.filter((v) => videoCat === 'all' || v.category === videoCat),
    [videoCat],
  );

  const openLesson = (lesson: Lesson) => {
    setActiveLesson(lesson);
    setAnswers({});
    setQuizSubmitted(false);
    setSubTab('lessons');
    addRecentItem({
      id: lesson.id,
      type: 'lesson',
      label: lesson.title,
      to: `/learning?lesson=${lesson.id}`,
    });
  };

  const progressPct = Math.round((completedLessons.length / LESSONS.length) * 100);
  const avgScore = useMemo(() => {
    const vals = Object.values(quizScores);
    if (vals.length === 0) return 0;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }, [quizScores]);

  const submitQuiz = () => {
    if (!activeLesson) return;
    let correct = 0;
    for (const q of activeLesson.quiz) {
      if (answers[q.id] === q.correctIndex) correct += 1;
    }
    const pct = Math.round((correct / activeLesson.quiz.length) * 100);
    saveQuizScore(activeLesson.id, pct);
    markLessonComplete(activeLesson.id);
    setQuizSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            Interactive Science Education
          </p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Learning Hub &amp; Watch &amp; Learn</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Step-by-step soybean genetics lessons, interactive diagrams, knowledge-check quizzes, and a structured video library for undergraduate students and researchers.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1">
          <button
            type="button"
            onClick={() => setSubTab('lessons')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'lessons' ? 'bg-[var(--accent)] text-[#041A10]' : 'text-[var(--text-secondary)]'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            Lessons &amp; Quizzes
          </button>
          <button
            type="button"
            onClick={() => setSubTab('videos')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'videos' ? 'bg-[var(--accent)] text-[#041A10]' : 'text-[var(--text-secondary)]'
            }`}
          >
            <PlayCircle className="h-3.5 w-3.5" />
            Watch &amp; Learn
          </button>
        </div>
      </div>

      {/* Progress dashboard */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Learning Progress</p>
          <p className="mt-1 font-[var(--font-heading)] text-2xl font-bold text-[var(--accent)]">{progressPct}%</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Completed Lessons</p>
          <p className="mt-1 font-[var(--font-heading)] text-2xl font-bold">{completedLessons.length} / {LESSONS.length}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Average Quiz Score</p>
          <p className="mt-1 flex items-center gap-1.5 font-[var(--font-heading)] text-2xl font-bold">
            <Trophy className="h-5 w-5 text-[#F6AD55]" />
            {avgScore}%
          </p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">Saved Videos</p>
          <p className="mt-1 font-[var(--font-heading)] text-2xl font-bold">{videoBookmarks.length}</p>
        </div>
      </div>

      {subTab === 'lessons' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Sidebar list of modules/lessons */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="surface-card rounded-2xl p-4">
              <div className="mb-3 flex flex-wrap gap-1.5">
                <select
                  value={selectedModule}
                  onChange={(e) => setSelectedModule(e.target.value)}
                  className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs focus:outline-none"
                >
                  <option value="all">All Modules (A–E)</option>
                  {LEARNING_MODULES.map((m) => (
                    <option key={m.id} value={m.id}>Module {m.code}: {m.title}</option>
                  ))}
                </select>
                <select
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs focus:outline-none"
                >
                  <option value="all">All Levels</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div className="space-y-2">
                {filteredLessons.map((lesson) => {
                  const mod = LEARNING_MODULES.find((m) => m.id === lesson.moduleId);
                  const done = completedLessons.includes(lesson.id);
                  const active = activeLesson?.id === lesson.id;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => openLesson(lesson)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent)]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="font-mono font-bold text-[var(--accent)]">
                          MODULE {mod?.code} · {lesson.level.toUpperCase()}
                        </span>
                        {done && <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />}
                      </div>
                      <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{lesson.title}</p>
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                        <Clock className="h-3 w-3" /> {lesson.duration}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Lesson content */}
          <section className="lg:col-span-8">
            {activeLesson && (
              <article className="surface-card space-y-6 rounded-2xl p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-semibold text-[var(--accent)]">
                      {activeLesson.level}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                      <Clock className="h-3.5 w-3.5" /> {activeLesson.duration}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => markLessonComplete(activeLesson.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      completedLessons.includes(activeLesson.id)
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {completedLessons.includes(activeLesson.id) ? 'Completed' : 'Mark Complete'}
                  </button>
                </div>

                <div>
                  <h2 className="text-2xl font-extrabold sm:text-3xl">{activeLesson.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {activeLesson.summary}
                  </p>
                </div>

                <div className="rounded-xl bg-[var(--bg-elevated)] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Learning Objectives
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-primary)]">
                    {activeLesson.objectives.map((o) => <li key={o}>{o}</li>)}
                  </ul>
                </div>

                <div className="space-y-4">
                  {activeLesson.sections.map((s) => (
                    <div key={s.heading}>
                      <h3 className="text-lg font-bold text-[var(--text-primary)]">{s.heading}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{s.body}</p>
                    </div>
                  ))}
                </div>

                {activeLesson.diagramId && <InteractiveDiagram diagramId={activeLesson.diagramId} />}

                {activeLesson.soybeanExample && (
                  <div className="rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/50 p-4 text-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                      Real Soybean Example
                    </p>
                    <p className="mt-1 text-[var(--text-primary)]">{activeLesson.soybeanExample}</p>
                  </div>
                )}

                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Key Terminology (Click to define)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {activeLesson.keyTerms.map((term) => (
                      <span key={term} className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs">
                        <Term id={term}>{term}</Term>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Quiz */}
                <div className="border-t border-[var(--border-subtle)] pt-6">
                  <h3 className="text-lg font-bold">Knowledge Check Quiz</h3>
                  <div className="mt-4 space-y-5">
                    {activeLesson.quiz.map((q, qi) => (
                      <div key={q.id} className="rounded-xl bg-[var(--bg-elevated)] p-4">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {qi + 1}. {q.question}
                        </p>
                        <div className="mt-3 space-y-2">
                          {q.options.map((opt, oi) => {
                            const selected = answers[q.id] === oi;
                            const isCorrect = q.correctIndex === oi;
                            let cls = 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]';
                            if (quizSubmitted) {
                              if (isCorrect) cls = 'border-[#20C878] bg-[#20C878]/15 text-[var(--text-primary)]';
                              else if (selected) cls = 'border-red-400/70 bg-red-500/10 text-[var(--text-primary)]';
                            } else if (selected) {
                              cls = 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]';
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => !quizSubmitted && setAnswers((a) => ({ ...a, [q.id]: oi }))}
                                className={`w-full rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${cls}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <p className="mt-3 rounded-lg bg-[var(--bg-card)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                            <strong className={answers[q.id] === q.correctIndex ? 'text-[#20C878]' : 'text-[#F6AD55]'}>
                              {answers[q.id] === q.correctIndex ? 'Correct! ' : 'Explanation: '}
                            </strong>
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    {!quizSubmitted ? (
                      <button
                        type="button"
                        onClick={submitQuiz}
                        className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-[#041A10] cursor-pointer"
                      >
                        Check Answers
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAnswers({});
                          setQuizSubmitted(false);
                        }}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold cursor-pointer"
                      >
                        Retry Quiz
                      </button>
                    )}
                    {quizScores[activeLesson.id] !== undefined && (
                      <span className="text-xs font-mono text-[var(--accent)]">
                        Best Score: {quizScores[activeLesson.id]}%
                      </span>
                    )}
                  </div>
                </div>
              </article>
            )}
          </section>
        </div>
      ) : (
        /* Watch & Learn Video Centre */
        <div>
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setVideoCat('all')}
              className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                videoCat === 'all'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              All Categories
            </button>
            {videoCategories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setVideoCat(c)}
                className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                  videoCat === c
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredVideos.map((v) => {
              const saved = videoBookmarks.includes(v.id);
              return (
                <article key={v.id} className="surface-card flex flex-col overflow-hidden rounded-2xl">
                  <div className="relative flex h-40 items-center justify-center bg-gradient-to-br from-[#0B2C1F] via-[#123D2B] to-[#061A14]">
                    <div className="sci-grid-bg absolute inset-0 opacity-60" />
                    <button
                      type="button"
                      onClick={() => setActiveVideo(v)}
                      className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-[#20C878] text-[#041A10] shadow-lg transition-transform hover:scale-105 cursor-pointer"
                      aria-label={`Preview ${v.title}`}
                    >
                      <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
                    </button>
                    <span className="absolute right-3 bottom-3 rounded bg-black/65 px-2 py-0.5 font-mono text-[11px] text-white">
                      {v.duration}
                    </span>
                    <span className="absolute top-3 left-3 rounded-full bg-[#102D22]/90 px-2.5 py-0.5 text-[10px] font-semibold text-[#7BE6AF]">
                      {v.difficulty}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-medium text-[var(--accent)]">{v.category}</span>
                      <button
                        type="button"
                        onClick={() => toggleVideoBookmark(v.id)}
                        className="text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                        aria-label="Bookmark video"
                      >
                        <Bookmark className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold">{v.title}</h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {v.description}
                    </p>
                    <p className="mt-3 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[10px] text-[var(--text-muted)]">
                      Placeholder: {v.statusNote}
                    </p>
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveVideo(v)}
                        className="flex-1 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[#041A10] cursor-pointer"
                      >
                        Watch Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const linked = LESSONS.find((l) => l.id === v.linkedLessonId);
                          if (linked) openLesson(linked);
                        }}
                        className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Open Lesson
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Video Player Placeholder Modal */}
      <AnimatePresence>
        {activeVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
            onClick={() => setActiveVideo(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="surface-card relative w-full max-w-2xl overflow-hidden rounded-2xl"
            >
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="absolute top-3 right-3 z-20 rounded-lg bg-black/50 p-1.5 text-white cursor-pointer"
                aria-label="Close video modal"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex h-64 flex-col items-center justify-center bg-gradient-to-br from-[#061A14] to-[#123D2B] px-6 text-center text-[#F3F5E9]">
                <PlayCircle className="h-12 w-12 text-[#20C878]" />
                <p className="mt-3 text-sm font-semibold">Video Player Slot Ready</p>
                <p className="mt-1 max-w-md text-xs text-[#A9BDB1]">
                  No external video URL is hardcoded to avoid fabricated or unlicensed embeds. Once a verified YouTube or institutional MP4 link is added in <code className="font-mono">src/data/learning.ts</code>, it will play directly here.
                </p>
              </div>
              <div className="p-5">
                <h3 className="text-lg font-bold">{activeVideo.title}</h3>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{activeVideo.description}</p>
                <button
                  type="button"
                  onClick={() => {
                    const linked = LESSONS.find((l) => l.id === activeVideo.linkedLessonId);
                    setActiveVideo(null);
                    if (linked) openLesson(linked);
                  }}
                  className="mt-4 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#041A10] cursor-pointer"
                >
                  Jump to Linked Interactive Lesson
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

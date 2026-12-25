import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, ChevronDown, ChevronUp, Database, GraduationCap, Send, Sparkles, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { answerSoyGeneQuery, type AssistantReply } from '../utils/search';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  sourceType?: AssistantReply['sourceType'];
  links?: AssistantReply['links'];
}

const SUGGESTED_PROMPTS = [
  'Explain GWAS in simple language',
  'What is a QTL?',
  'Find papers related to drought tolerance',
  'Explain qPro-20-1',
  'Show chromosome Gm18',
  'What are the major soybean chromosomes?',
];

export function FloatingWidgets() {
  const { assistantOpen, setAssistantOpen, activePaperTitle } = useApp();
  const [showCreator, setShowCreator] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      sourceType: 'educational',
      text: "Hello! I'm SoyGene Assistant. I can help you explore soybean genetics, understand scientific terminology, and navigate local research findings.",
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, assistantOpen]);

  const sendPrompt = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const reply = answerSoyGeneQuery(trimmed, {
      route: location.pathname,
      activePaperTitle,
    });
    const botMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      text: reply.text,
      sourceType: reply.sourceType,
      links: reply.links,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2.5 sm:right-5 sm:bottom-5">
      {/* Assistant Drawer */}
      <AnimatePresence>
        {assistantOpen && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="surface-card flex h-[480px] max-h-[75vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl"
            style={{ boxShadow: 'var(--shadow-elevated)' }}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Bot className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">SoyGene Assistant</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Local knowledge engine · Rule-based search
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAssistantOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Close SoyGene Assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-sm">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[var(--accent)] text-[#041A10] font-medium'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    {m.role === 'assistant' && m.sourceType && (
                      <div className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                        {m.sourceType === 'database' ? (
                          <>
                            <Database className="h-3 w-3" /> Local Database Match
                          </>
                        ) : (
                          <>
                            <GraduationCap className="h-3 w-3" /> Educational Explanation
                          </>
                        )}
                      </div>
                    )}
                    <p className="text-xs leading-relaxed sm:text-[13px]">{m.text}</p>
                    {m.links && m.links.length > 0 && (
                      <div className="mt-2.5 space-y-1.5 border-t border-[var(--border-subtle)] pt-2">
                        {m.links.map((lk, idx) => (
                          <Link
                            key={`${lk.to}-${idx}`}
                            to={lk.to}
                            onClick={() => setAssistantOpen(false)}
                            className="block rounded-lg bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-mint)] hover:text-[var(--accent)]"
                          >
                            <span className="line-clamp-1">{lk.label}</span>
                            {lk.meta && (
                              <span className="block text-[10px] text-[var(--text-muted)]">{lk.meta}</span>
                            )}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {messages.length === 1 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendPrompt(prompt)}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPrompt(input);
              }}
              className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about QTL, GWAS, Gm20..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[#041A10] transition-opacity hover:opacity-90 cursor-pointer"
                aria-label="Send message"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Creator Popover */}
      <AnimatePresence>
        {showCreator && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="surface-card w-72 rounded-2xl p-4"
            style={{ boxShadow: 'var(--shadow-elevated)' }}
          >
            <div className="flex items-center gap-3">
              <img
                src="/parth.jpg"
                alt="Parth Sharma"
                className="h-14 w-14 shrink-0 rounded-full border-2 border-[var(--accent)] object-cover"
              />
              <div>
                <h4 className="text-sm font-bold text-[var(--text-primary)]">Parth Sharma</h4>
                <p className="text-xs font-medium text-[var(--accent)]">Intern / Project Developer</p>
              </div>
            </div>
            <div className="mt-3 border-t border-[var(--border-subtle)] pt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <p>Under academic guidance of:</p>
              <p className="mt-0.5 font-semibold text-[var(--text-primary)]">Dr. Neeta Lohani</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Thapar Institute of Engineering &amp; Technology
              </p>
              <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                Open-source soybean genetics knowledge base integrating literature, QTL, and GWAS records.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Coordinated floating pills */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowCreator((v) => !v)}
          className="surface-glass flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 text-xs font-medium text-[var(--text-primary)] transition-all hover:border-[var(--accent)] cursor-pointer"
          style={{ boxShadow: 'var(--shadow-card)' }}
          aria-expanded={showCreator}
        >
          <img
            src="/parth.jpg"
            alt="Parth Sharma"
            className="h-6 w-6 rounded-full border border-[var(--accent)] object-cover"
          />
          <span>
            Made by <strong>Parth</strong>
          </span>
          {showCreator ? (
            <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          )}
        </button>

        <motion.button
          type="button"
          onClick={() => setAssistantOpen(!assistantOpen)}
          animate={assistantOpen ? { scale: 1 } : { scale: [1, 1.04, 1] }}
          transition={assistantOpen ? {} : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] text-[#041A10] shadow-lg transition-transform hover:scale-105 cursor-pointer"
          title="Open SoyGene Assistant"
          aria-label="Open SoyGene Assistant"
        >
          <Sparkles className="h-4.5 w-4.5" />
        </motion.button>
      </div>
    </div>
  );
}

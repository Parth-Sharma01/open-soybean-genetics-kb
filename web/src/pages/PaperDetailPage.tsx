import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, Check, Copy, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { gwasList, papers, qtls } from '../utils/search';
import { toBibtex, toRis } from '../utils/citations';

export function PaperDetailPage() {
  const { paperId } = useParams();
  const decodedId = paperId ? decodeURIComponent(paperId) : '';
  const paper = useMemo(() => papers.find((p) => p.id === decodedId), [decodedId]);
  const { bookmarks, toggleBookmark, addRecentItem, setActivePaperTitle } = useApp();
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (paper) {
      setActivePaperTitle(paper.title);
      addRecentItem({
        id: paper.id,
        type: 'paper',
        label: paper.title,
        to: `/literature/${encodeURIComponent(paper.id)}`,
      });
    }
    return () => setActivePaperTitle(undefined);
  }, [paper, addRecentItem, setActivePaperTitle]);

  const relatedPapers = useMemo(() => {
    if (!paper) return [];
    const topicSet = new Set(paper.topics);
    return papers
      .filter((p) => p.id !== paper.id && p.topics.some((t) => topicSet.has(t)))
      .slice(0, 4);
  }, [paper]);

  const linkedQtls = useMemo(
    () => (paper?.doi ? qtls.filter((q) => q.doi.toLowerCase() === (paper.doi ?? '').toLowerCase()) : []),
    [paper],
  );
  const linkedGwas = useMemo(
    () => (paper?.doi ? gwasList.filter((g) => g.doi.toLowerCase() === (paper.doi ?? '').toLowerCase()) : []),
    [paper],
  );

  if (!paper) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Paper not found</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          This record could not be located in the local dataset.
        </p>
        <Link
          to="/literature"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[#041A10]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Literature Archive
        </Link>
      </div>
    );
  }

  const isSaved = bookmarks.includes(paper.id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link
        to="/literature"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Literature Archive
      </Link>

      <article className="surface-card mt-5 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[var(--accent)]">{paper.journal || 'Not reported'}</span>
          <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[var(--text-secondary)]">
            {paper.year ?? 'Not reported'}
          </span>
          {paper.open_access_url && (
            <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-semibold text-[var(--accent)]">
              Open Access
            </span>
          )}
          <button
            type="button"
            onClick={() => toggleBookmark(paper.id)}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium hover:border-[var(--accent)] cursor-pointer"
          >
            <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
            {isSaved ? 'Saved' : 'Save paper'}
          </button>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold leading-snug sm:text-3xl">{paper.title}</h1>

        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {paper.authors.length > 0 ? paper.authors.join(', ') : 'Not reported'}
        </p>

        <div className="mt-6 grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs sm:grid-cols-3">
          <div>
            <p className="text-[var(--text-muted)]">DOI</p>
            <p className="mt-0.5 font-mono font-medium">{paper.doi || 'Not reported'}</p>
          </div>
          <div>
            <p className="text-[var(--text-muted)]">PubMed ID</p>
            <p className="mt-0.5 font-mono font-medium">{paper.pmid || 'Not reported'}</p>
          </div>
          <div>
            <p className="text-[var(--text-muted)]">Source</p>
            <p className="mt-0.5 font-medium">OpenAlex / Curated JSON</p>
          </div>
        </div>

        <section className="mt-7">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Complete Abstract
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--text-primary)]">
            {paper.abstract || 'Not reported.'}
          </p>
        </section>

        <div className="mt-6 flex flex-wrap gap-2">
          {paper.topics.map((t) => (
            <Link
              key={t}
              to={`/literature?topic=${encodeURIComponent(t)}`}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {t}
            </Link>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-2.5 border-t border-[var(--border-subtle)] pt-5">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(toBibtex(paper));
              setCopied('bib');
              setTimeout(() => setCopied(null), 1800);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer"
          >
            {copied === 'bib' ? <Check className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied === 'bib' ? 'Copied BibTeX' : 'Copy BibTeX'}
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(toRis(paper));
              setCopied('ris');
              setTimeout(() => setCopied(null), 1800);
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer"
          >
            {copied === 'ris' ? 'Copied RIS' : 'Copy RIS'}
          </button>
          {paper.doi && (
            <a
              href={`https://doi.org/${paper.doi}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[#041A10]"
            >
              Open Original Publication
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          {paper.open_access_url && (
            <a
              href={paper.open_access_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent)]"
            >
              Open Access Full Text
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </article>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="surface-card rounded-2xl p-5">
          <h2 className="text-base font-bold">Linked QTL &amp; GWAS Records</h2>
          {linkedQtls.length === 0 && linkedGwas.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              No QTL or GWAS entries in the current catalogue directly match this paper’s DOI.
            </p>
          ) : (
            <div className="mt-3 space-y-2 text-xs">
              {linkedQtls.map((q) => (
                <Link key={q.qtl_id} to="/qtl" className="block rounded-xl bg-[var(--bg-elevated)] p-3 hover:text-[var(--accent)]">
                  <strong>{q.qtl_id}</strong> — {q.trait} ({q.chromosome})
                </Link>
              ))}
              {linkedGwas.map((g) => (
                <Link key={g.gwas_id} to="/gwas" className="block rounded-xl bg-[var(--bg-elevated)] p-3 hover:text-[var(--accent)]">
                  <strong>{g.gwas_id}</strong> — {g.trait} ({g.chromosome})
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="surface-card rounded-2xl p-5">
          <h2 className="text-base font-bold">Related Research</h2>
          {relatedPapers.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--text-muted)]">No topic-matched papers found.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {relatedPapers.map((rp) => (
                <Link
                  key={rp.id}
                  to={`/literature/${encodeURIComponent(rp.id)}`}
                  className="block rounded-xl bg-[var(--bg-elevated)] p-3 text-xs transition-colors hover:bg-[var(--accent-soft)]"
                >
                  <p className="font-semibold text-[var(--text-primary)]">{rp.title}</p>
                  <p className="mt-0.5 text-[var(--text-muted)]">
                    {rp.journal} · {rp.year ?? 'n.d.'}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

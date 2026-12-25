import { Link } from 'react-router-dom';
import { SoybeanDnaLogo } from './Logo';
import { gwasList, papers, qtls } from '../utils/search';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <SoybeanDnaLogo size={34} />
            <div>
              <p className="font-[var(--font-heading)] text-base font-bold text-[var(--text-primary)]">
                Open Soybean Genetics Knowledge Base
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                <em>Glycine max</em> Literature Archive, QTL Catalogue &amp; GWAS Catalogue
              </p>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
            Discover. Understand. Explore. Advance. An open-source scientific resource combining{' '}
            {papers.length} curated papers, {qtls.length} QTL intervals, and {gwasList.length} GWAS loci across
            chromosomes Gm01–Gm20.
          </p>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Explore
          </h4>
          <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
            <li><Link to="/literature" className="hover:text-[var(--accent)]">Literature Archive</Link></li>
            <li><Link to="/qtl" className="hover:text-[var(--accent)]">QTL Catalogue</Link></li>
            <li><Link to="/gwas" className="hover:text-[var(--accent)]">GWAS Catalogue</Link></li>
            <li><Link to="/genome" className="hover:text-[var(--accent)]">Genome Explorer</Link></li>
            <li><Link to="/traits" className="hover:text-[var(--accent)]">Trait Explorer</Link></li>
            <li><Link to="/genes" className="hover:text-[var(--accent)]">Candidate Gene Explorer</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Learn &amp; Trust
          </h4>
          <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
            <li><Link to="/learning" className="hover:text-[var(--accent)]">Learning Hub &amp; Videos</Link></li>
            <li><Link to="/insights" className="hover:text-[var(--accent)]">Research Insights</Link></li>
            <li><Link to="/compare" className="hover:text-[var(--accent)]">Comparison Tool</Link></li>
            <li><Link to="/glossary" className="hover:text-[var(--accent)]">Scientific Glossary</Link></li>
            <li><Link to="/downloads" className="hover:text-[var(--accent)]">Download Centre</Link></li>
            <li><Link to="/curation" className="hover:text-[var(--accent)]">How We Curate Data</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] px-4 py-4 text-center text-xs text-[var(--text-muted)] sm:px-6">
        Open-source academic resource · Developed by Parth Sharma under Dr. Neeta Lohani, Thapar Institute of Engineering &amp; Technology.
      </div>
    </footer>
  );
}

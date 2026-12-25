import { CheckCircle2, Database, FileCheck, ShieldCheck } from 'lucide-react';
import { gwasList, papers, qtls } from '../utils/search';

export function DataCurationPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
        Scientific Trust &amp; Transparency
      </p>
      <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">How We Curate Data</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
        Every record in the Open Soybean Genetics Knowledge Base preserves its original source DOI, genome build, and validation provenance. Missing annotations are reported explicitly as &ldquo;Not reported&rdquo;.
      </p>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Card
          icon={<Database className="h-5 w-5" />}
          title="1. Publication Selection"
          body={`Literature entries (${papers.length} papers) are queried from OpenAlex across soybean molecular biology, population genetics, QTL mapping, and GWAS topics, then deduplicated by DOI.`}
        />
        <Card
          icon={<FileCheck className="h-5 w-5" />}
          title="2. Structured Extraction"
          body={`QTL (${qtls.length} records) and GWAS (${gwasList.length} loci) entries are maintained in human-readable CSV tables capturing chromosome, position, markers, LOD/-log₁₀(p), genome build, and DOI.`}
        />
        <Card
          icon={<ShieldCheck className="h-5 w-5" />}
          title="3. Automated Schema Validation"
          body="A Python Pydantic pipeline enforces chromosome naming (Gm01–Gm20), numeric types, and required fields before compiling static JSON datasets consumed by the web app."
        />
        <Card
          icon={<CheckCircle2 className="h-5 w-5" />}
          title="4. Conflicting Findings & Corrections"
          body="When loci sit on different genome builds (e.g., Wm82.a2.v1 vs. Wm82.a4.v1), the platform flags the build mismatch instead of merging coordinates or claiming identical signals."
        />
      </div>

      <section className="surface-card mt-8 rounded-2xl p-6">
        <h2 className="text-lg font-bold">About the Project</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          Developed as an open-source academic internship project by <strong>Parth Sharma</strong> under the guidance of <strong>Dr. Neeta Lohani</strong>, Department of Biotechnology, Thapar Institute of Engineering &amp; Technology, Patiala, Punjab, India. Inspired by openTALeffectors (literature archive) and WheatQTLdb V3.0 (QTL/GWAS catalogue).
        </p>
      </section>
    </div>
  );
}

function Card({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="surface-card rounded-2xl p-5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
        {icon}
      </span>
      <h2 className="mt-3 text-base font-bold">{title}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{body}</p>
    </div>
  );
}

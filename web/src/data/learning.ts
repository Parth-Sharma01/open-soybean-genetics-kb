export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type DiagramId =
  | 'dna-structure'
  | 'chromosome-org'
  | 'snp-variation'
  | 'qtl-workflow'
  | 'gwas-workflow'
  | 'gene-to-trait';

export interface QuizQuestion {
  id: string;
  type: 'mcq' | 'boolean';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  level: Difficulty;
  duration: string;
  objectives: string[];
  summary: string;
  sections: { heading: string; body: string }[];
  soybeanExample?: string;
  keyTerms: string[];
  takeaways: string[];
  diagramId?: DiagramId;
  quiz: QuizQuestion[];
}

export interface LearningModule {
  id: string;
  code: string;
  title: string;
  description: string;
  accent: string;
}

export interface VideoPlaceholder {
  id: string;
  title: string;
  category:
    | 'Introduction to Soybean Genetics'
    | 'Molecular Biology'
    | 'QTL Mapping'
    | 'GWAS'
    | 'Genome Analysis'
    | 'Bioinformatics Tutorials'
    | 'Scientific Data Interpretation';
  difficulty: Difficulty;
  duration: string;
  description: string;
  linkedLessonId: string;
  statusNote: string;
}

export const LEARNING_MODULES: LearningModule[] = [
  {
    id: 'fundamentals',
    code: 'A',
    title: 'Soybean Genetics Fundamentals',
    description: 'Build intuition for the Glycine max genome, chromosomes, genes, alleles, and natural genetic variation.',
    accent: '#20C878',
  },
  {
    id: 'molecular',
    code: 'B',
    title: 'Molecular Biology',
    description: 'Understand DNA, RNA, gene expression, molecular markers, SNPs, and how candidate genes are identified.',
    accent: '#4FD1C5',
  },
  {
    id: 'qtl-mapping',
    code: 'C',
    title: 'QTL Mapping',
    description: 'Learn how segregating populations, linkage analysis, LOD scores, and R² pinpoint trait-linked regions.',
    accent: '#7BE6AF',
  },
  {
    id: 'gwas',
    code: 'D',
    title: 'Genome-Wide Association Studies',
    description: 'Explore association testing across diverse panels, Manhattan plots, -log₁₀(p) scores, MAF, and candidate genes.',
    accent: '#F6AD55',
  },
  {
    id: 'bioinformatics',
    code: 'E',
    title: 'Bioinformatics & Open Data',
    description: 'Navigate reference assemblies, coordinate systems, FAIR databases, and transparent scientific data interpretation.',
    accent: '#63B3ED',
  },
];

export const LESSONS: Lesson[] = [
  {
    id: 'soybean-genome-intro',
    moduleId: 'fundamentals',
    title: 'Introduction to Soybean Genetics & Genome Organization',
    level: 'Beginner',
    duration: '8 min',
    objectives: [
      'Describe the chromosome count and paleopolyploid origin of Glycine max.',
      'Explain how reference genome builds like Wm82.a2.v1 and Wm82.a4.v1 standardize coordinates.',
      'Connect genes, alleles, and phenotypes to measurable crop traits.',
    ],
    summary: 'Cultivated soybean (Glycine max) is an economically vital legume with 2n = 40 chromosomes (Gm01–Gm20) and a rich history of domestication and whole-genome duplication.',
    sections: [
      {
        heading: 'Why 2n = 40?',
        body: 'Soybean has 20 homologous chromosome pairs labeled Gm01 through Gm20. Past whole-genome duplication events gave soybean multiple duplicated blocks, meaning a single trait can sometimes involve paralogous genes on different chromosomes.',
      },
      {
        heading: 'Genes, Alleles, and Variation',
        body: 'A gene occupies a specific locus on a chromosome. Different DNA sequence versions at that locus are called alleles. When alleles affect protein structure or gene expression, they produce phenotypic variation across cultivars and wild relatives (Glycine soja).',
      },
      {
        heading: 'Reference Genomes Matter',
        body: 'Williams 82 is the widely used reference genotype for soybean genomics. When comparing QTL intervals or SNP coordinates across papers, always check whether the positions are mapped to Wm82.a2.v1 or Wm82.a4.v1.',
      },
    ],
    soybeanExample: 'This knowledge base indexes 12 QTL intervals and 12 GWAS loci directly across soybean chromosomes Gm01–Gm20, preserving each record’s reported genome build.',
    keyTerms: ['Genome', 'Chromosome', 'Allele', 'Genotype', 'Phenotype'],
    takeaways: [
      'Soybean has 20 chromosome pairs (Gm01–Gm20, 2n = 40).',
      'Always verify the genome build (e.g., Wm82.a2.v1 vs Wm82.a4.v1) before comparing exact base-pair coordinates.',
      'Genetic variation underpins breeding for yield, protein, oil, and stress tolerance.',
    ],
    diagramId: 'chromosome-org',
    quiz: [
      {
        id: 'q1-intro',
        type: 'mcq',
        question: 'How many chromosome pairs (n) does cultivated soybean (Glycine max) possess?',
        options: ['10 pairs (2n = 20)', '15 pairs (2n = 30)', '20 pairs (2n = 40)', '24 pairs (2n = 48)'],
        correctIndex: 2,
        explanation: 'Cultivated soybean has 2n = 40 chromosomes organized into 20 pairs labeled Gm01 through Gm20.',
      },
      {
        id: 'q2-intro',
        type: 'boolean',
        question: 'True or False: Base-pair coordinates from Wm82.a2.v1 and Wm82.a4.v1 are always identical without checking.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation: 'False. Different genome assembly versions can shift physical coordinates, so comparing records across builds requires caution.',
      },
    ],
  },
  {
    id: 'dna-markers-snps',
    moduleId: 'molecular',
    title: 'DNA Structure, Molecular Markers & SNPs',
    level: 'Beginner',
    duration: '10 min',
    objectives: [
      'Distinguish between DNA sequence structure and single-nucleotide polymorphisms (SNPs).',
      'Understand how molecular markers like SSRs and SNPs help track genomic intervals.',
      'Explain what a candidate gene is in a soybean study.',
    ],
    summary: 'Molecular markers act as landmarks along chromosomes, enabling researchers to link DNA variation to traits like seed oil, protein, or disease resistance.',
    sections: [
      {
        heading: 'From DNA Double Helix to SNPs',
        body: 'DNA consists of two complementary strands pairing A with T and C with G. A Single Nucleotide Polymorphism (SNP) occurs when a single base position differs across individuals in a population.',
      },
      {
        heading: 'Flanking Markers vs. High-Density SNPs',
        body: 'Classic QTL studies often rely on Simple Sequence Repeat (SSR) markers (e.g., Satt496 and Satt239) that flank a trait-associated interval. Modern GWAS scans evaluate thousands to millions of SNPs simultaneously across the genome.',
      },
      {
        heading: 'Candidate Genes',
        body: 'Once a marker shows strong association with a trait, researchers inspect nearby annotated genes. Functional evidence, expression patterns, or known pathways help prioritize candidate genes for validation.',
      },
    ],
    soybeanExample: 'GWAS-002 reports SNP Gm15_03875102 linked to seed oil content, with Glyma.15G049200 (GmSWEET10a) listed as a candidate gene.',
    keyTerms: ['SNP', 'Molecular Marker', 'Candidate Gene', 'Allele'],
    takeaways: [
      'A SNP is a single base-pair difference at a specific chromosome coordinate.',
      'Flanking markers bookend QTL intervals for marker-assisted selection.',
      'A nearby candidate gene is a hypothesis that still requires experimental validation.',
    ],
    diagramId: 'snp-variation',
    quiz: [
      {
        id: 'q1-snp',
        type: 'mcq',
        question: 'In a marker name like Gm20_31874512, what does "31874512" typically represent?',
        options: ['The LOD score', 'The physical base-pair position on Gm20', 'The sample panel size', 'The gene expression level'],
        correctIndex: 1,
        explanation: 'Standard soybean SNP identifiers commonly combine the chromosome label (Gm20) with the physical base-pair coordinate (31,874,512 bp).',
      },
      {
        id: 'q2-snp',
        type: 'mcq',
        question: 'Which statement best describes a candidate gene?',
        options: [
          'A gene proven beyond doubt to be the sole cause of a trait',
          'A gene near a QTL or GWAS signal whose function suggests a possible link to the trait',
          'Any random gene on another chromosome',
          'A synthetic marker created in the lab',
        ],
        correctIndex: 1,
        explanation: 'Candidate genes are prioritized from genomic proximity and functional evidence; they require further biological validation.',
      },
    ],
  },
  {
    id: 'qtl-mapping-guide',
    moduleId: 'qtl-mapping',
    title: 'QTL Mapping: Populations, LOD Scores & R²',
    level: 'Intermediate',
    duration: '12 min',
    objectives: [
      'Trace the complete workflow from biparental cross to QTL interval detection.',
      'Interpret LOD scores and R² (phenotypic variance explained).',
      'Recognize the roles of RIL, F2:3, and NAM mapping populations.',
    ],
    summary: 'QTL mapping uses controlled crosses between contrasting parents to locate chromosomal intervals that explain measurable differences in quantitative traits.',
    sections: [
      {
        heading: 'How Mapping Populations Work',
        body: 'Researchers cross two parents that differ in a trait (for example, high vs. low seed protein). Recombination across generations produces lines such as F2:3 families or Recombinant Inbred Lines (RILs) with unique mosaics of parental DNA.',
      },
      {
        heading: 'Reading a LOD Score',
        body: 'The Logarithm of the Odds (LOD) score compares the likelihood that a marker interval is genuinely linked to a trait versus no linkage. Higher LOD values indicate stronger statistical confidence—commonly > 3.0 is considered significant.',
      },
      {
        heading: 'Interpreting R² (PVE)',
        body: 'R² measures the percentage of total trait variation in the population explained by the QTL. Major-effect QTLs can explain 20–40% of variance, while many polygenic yield QTLs explain smaller fractions.',
      },
    ],
    soybeanExample: 'In our QTL Catalogue, qSCN-18-1 (soybean cyst nematode resistance on Gm18) has a LOD of 18.2 and explains 42.0% of variance (R²).',
    keyTerms: ['QTL', 'LOD', 'R²', 'Flanking Markers', 'Mapping Population'],
    takeaways: [
      'QTL mapping requires a structured segregating population (RIL, F2:3, NAM).',
      'LOD measures statistical confidence of linkage; R² measures how much trait variance the locus explains.',
      'Wide QTL intervals may still contain many genes and require fine-mapping.',
    ],
    diagramId: 'qtl-workflow',
    quiz: [
      {
        id: 'q1-qtl',
        type: 'mcq',
        question: 'If a QTL explains 28.5% of phenotypic variance, which metric equals 28.5%?',
        options: ['MAF', 'R² (PVE)', 'p-value', 'Effect size'],
        correctIndex: 1,
        explanation: 'R² (phenotypic variance explained, PVE) quantifies the proportion of trait variance accounted for by a QTL.',
      },
      {
        id: 'q2-qtl',
        type: 'boolean',
        question: 'True or False: A higher LOD score always means a smaller physical interval.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation: 'False. LOD reflects statistical evidence for linkage; interval width depends strongly on marker density, recombination rate, and population size.',
      },
    ],
  },
  {
    id: 'gwas-fundamentals',
    moduleId: 'gwas',
    title: 'GWAS Fundamentals: Associations, -log₁₀(p) & MAF',
    level: 'Intermediate',
    duration: '12 min',
    objectives: [
      'Explain how GWAS differs from biparental QTL mapping.',
      'Convert small p-values into -log₁₀(p) scores for Manhattan plot interpretation.',
      'Assess allele rarity using Minor Allele Frequency (MAF).',
    ],
    summary: 'GWAS leverages historical recombination across hundreds or thousands of diverse soybean accessions to achieve high mapping resolution.',
    sections: [
      {
        heading: 'Diverse Panels Over Single Crosses',
        body: 'Unlike QTL mapping that studies progeny from two parents (or a few founders), GWAS tests diverse germplasm panels. Historical recombination breaks chromosomes into smaller linkage disequilibrium (LD) blocks, narrowing down candidate regions.',
      },
      {
        heading: 'Why -log₁₀(p)?',
        body: 'Because GWAS runs thousands to millions of tests, significant p-values become tiny (e.g., 10⁻⁸ to 10⁻¹⁸). Taking -log₁₀(p) converts them into large positive numbers (8 to 18) that stand out clearly on a Manhattan plot.',
      },
      {
        heading: 'Minor Allele Frequency (MAF) & Confounding',
        body: 'MAF tracks how common the less frequent allele is. Very rare variants have low statistical power and can inflate false positives. Population structure and kinship must also be modeled to avoid spurious associations.',
      },
    ],
    soybeanExample: 'GWAS-007 on Gm08 reaches p = 1.1×10⁻¹⁸ (-log₁₀(p) = 17.96) for seed coat color across a 1,200-line panel with MAF = 0.35.',
    keyTerms: ['GWAS', 'SNP', '-log10(p)', 'MAF', 'Linkage Disequilibrium'],
    takeaways: [
      'GWAS examines natural diversity rather than a single biparental cross.',
      'Higher -log₁₀(p) means a smaller p-value and stronger statistical association.',
      'Always evaluate LD, MAF, and panel size before interpreting peak SNPs.',
    ],
    diagramId: 'gwas-workflow',
    quiz: [
      {
        id: 'q1-gwas',
        type: 'mcq',
        question: 'Which p-value corresponds to the strongest statistical association?',
        options: ['p = 1.0 × 10⁻⁴ (-log₁₀p = 4)', 'p = 1.0 × 10⁻⁸ (-log₁₀p = 8)', 'p = 1.0 × 10⁻¹⁵ (-log₁₀p = 15)', 'p = 0.05 (-log₁₀p = 1.3)'],
        correctIndex: 2,
        explanation: 'Smaller p-values indicate stronger evidence against the null hypothesis, producing larger -log₁₀(p) peaks.',
      },
      {
        id: 'q2-gwas',
        type: 'mcq',
        question: 'What does a MAF of 0.24 tell us about a SNP?',
        options: [
          '24% of alleles in the panel are the minor (less common) variant',
          'The SNP is 24% of a chromosome long',
          'The trait heritability is 24%',
          'The GWAS has 24% error',
        ],
        correctIndex: 0,
        explanation: 'Minor Allele Frequency (MAF) measures the frequency of the second most common allele in the studied panel.',
      },
    ],
  },
  {
    id: 'fair-bioinformatics',
    moduleId: 'bioinformatics',
    title: 'FAIR Genomics Databases & Responsible Interpretation',
    level: 'Advanced',
    duration: '10 min',
    objectives: [
      'Apply FAIR principles (Findable, Accessible, Interoperable, Reusable) to soybean data.',
      'Distinguish exact genomic overlap from approximate regional overlap.',
      'Preserve provenance using DOIs, genome builds, and missing-value indicators.',
    ],
    summary: 'High-impact bioinformatics depends on transparent curation, consistent identifiers, and honest reporting of what the evidence does—and does not—prove.',
    sections: [
      {
        heading: 'Gene-to-Trait Evidence Chains',
        body: 'Linking a gene to a trait requires integrating GWAS/QTL positions, literature records, and functional validation. Never collapse missing annotations into guesses—report them explicitly as "Not reported".',
      },
      {
        heading: 'Comparing QTL and GWAS Loci Carefully',
        body: 'When a GWAS SNP lies inside a QTL interval on the same chromosome and genome build, that is an exact coordinate overlap. When builds differ or coordinates sit nearby, treat it as approximate regional overlap requiring liftover and LD checks.',
      },
      {
        heading: 'Why Provenance Matters',
        body: 'Every record in an open genetics knowledge base should point back to its DOI, source study, genome build, and curation version so future researchers can verify and reproduce results.',
      },
    ],
    soybeanExample: 'The qPro-20-1 QTL (Gm20: 24.5–32.1 Mb) and GWAS-001 SNP (Gm20: 31.87 Mb) are both on Wm82.a2.v1 for seed protein content—an exact interval overlap worth examining in the Comparison Tool.',
    keyTerms: ['Genome', 'Candidate Gene', 'Linkage Disequilibrium', 'Heritability'],
    takeaways: [
      'FAIR data uses standardized identifiers, machine-readable formats, and explicit DOIs.',
      'Check genome build before claiming coordinate overlap between QTL and GWAS findings.',
      'Always distinguish database-derived facts from general educational explanations.',
    ],
    diagramId: 'gene-to-trait',
    quiz: [
      {
        id: 'q1-bio',
        type: 'mcq',
        question: 'When a GWAS SNP and a QTL interval are on different genome builds, how should their proximity be classified?',
        options: [
          'Guaranteed identical biological signal',
          'Exact confirmed coordinate match',
          'Approximate / requires build verification before confirming overlap',
          'Invalid data that must be deleted',
        ],
        correctIndex: 2,
        explanation: 'Different genome builds can shift base-pair positions; overlap should be verified after aligning coordinates to a common reference build.',
      },
    ],
  },
];

export const WATCH_AND_LEARN_VIDEOS: VideoPlaceholder[] = [
  {
    id: 'vid-soybean-intro',
    title: 'Inside the Soybean Genome (Glycine max, 2n = 40)',
    category: 'Introduction to Soybean Genetics',
    difficulty: 'Beginner',
    duration: '11:20',
    description: 'Overview of soybean domestication, chromosome organization (Gm01–Gm20), and why reference builds matter for open research.',
    linkedLessonId: 'soybean-genome-intro',
    statusNote: 'Video source awaiting verified institutional / open-license URL',
  },
  {
    id: 'vid-dna-snps',
    title: 'From DNA Sequence to Molecular Markers & SNPs',
    category: 'Molecular Biology',
    difficulty: 'Beginner',
    duration: '09:45',
    description: 'Visual walkthrough explaining SNPs, SSR flanking markers, and how variants are tracked across soybean breeding lines.',
    linkedLessonId: 'dna-markers-snps',
    statusNote: 'Video source awaiting verified institutional / open-license URL',
  },
  {
    id: 'vid-qtl-mapping',
    title: 'QTL Mapping Explained: Populations, LOD & R²',
    category: 'QTL Mapping',
    difficulty: 'Intermediate',
    duration: '14:10',
    description: 'Step-by-step guide to RIL/NAM populations, linkage analysis, interpreting LOD curves, and estimating variance explained.',
    linkedLessonId: 'qtl-mapping-guide',
    statusNote: 'Video source awaiting verified institutional / open-license URL',
  },
  {
    id: 'vid-gwas-manhattan',
    title: 'Reading GWAS Manhattan Plots & -log₁₀(p) Peaks',
    category: 'GWAS',
    difficulty: 'Intermediate',
    duration: '13:30',
    description: 'How diverse association panels identify trait-associated SNPs, evaluate MAF, and control for population structure.',
    linkedLessonId: 'gwas-fundamentals',
    statusNote: 'Video source awaiting verified institutional / open-license URL',
  },
  {
    id: 'vid-genome-browser',
    title: 'Exploring Chromosomes, Intervals & Candidate Genes',
    category: 'Genome Analysis',
    difficulty: 'Intermediate',
    duration: '10:15',
    description: 'Practical walkthrough of inspecting QTL intervals alongside GWAS SNP peaks and checking reference genome builds.',
    linkedLessonId: 'fair-bioinformatics',
    statusNote: 'Video source awaiting verified institutional / open-license URL',
  },
  {
    id: 'vid-fair-data',
    title: 'Curating FAIR Scientific Data from Papers & Tables',
    category: 'Bioinformatics Tutorials',
    difficulty: 'Advanced',
    duration: '15:05',
    description: 'Best practices for validating CSV/JSON genomics datasets, tracking DOIs, and preserving provenance for reproducibility.',
    linkedLessonId: 'fair-bioinformatics',
    statusNote: 'Video source awaiting verified institutional / open-license URL',
  },
  {
    id: 'vid-data-interp',
    title: 'Avoiding Common Pitfalls in QTL & GWAS Interpretation',
    category: 'Scientific Data Interpretation',
    difficulty: 'Advanced',
    duration: '12:40',
    description: 'Understanding linkage disequilibrium, exact vs. approximate locus overlap, and the difference between correlation and causality.',
    linkedLessonId: 'fair-bioinformatics',
    statusNote: 'Video source awaiting verified institutional / open-license URL',
  },
];

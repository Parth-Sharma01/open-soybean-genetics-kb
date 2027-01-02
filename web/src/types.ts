export type VerificationStatus =
  | 'VERIFIED'
  | 'PARTIALLY VERIFIED'
  | 'REQUIRES REVIEW'
  | 'REJECTED';

export interface VerificationEvidence {
  pubmed_checked?: boolean;
  pubmed_title_match?: number | null;
  crossref_checked?: boolean;
  crossref_status?: string | null;
  crossref_title_match?: number | null;
  europe_pmc_checked?: boolean;
  europe_pmc_id?: string | null;
  relevance_passed?: boolean;
  relevance_reason?: string;
  retrieved_at?: string;
  notes?: string[];
}

export interface SoyQtlDbMatch {
  indexed: boolean;
  soyqtldb_id?: string | null;
  records: number;
  record_types?: string | null;
  url?: string | null;
  checked_at?: string;
}

export interface RejectedLiteraturePaper {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  journal: string;
  doi: string | null;
  pmid: string | null;
  source_url: string | null;
  verification_status: 'REJECTED';
  reason: string;
  checked_at?: string;
}

export interface AuditSummary {
  checked_at: string;
  soyqtldb_publications_total: number;
  verified_literature_total: number;
  verified_indexed_in_soyqtldb: number;
  verified_new_not_in_soyqtldb: number;
  pending_review_total: number;
  pending_indexed_in_soyqtldb: number;
  rejected_total: number;
}

export interface LiteraturePaper {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  date_published_online?: string | null;
  date_issue?: string | null;
  journal: string;
  doi: string | null;
  pmid: string | null;
  pmcid?: string | null;
  abstract: string | null;
  topics: string[];
  keywords?: string[];
  record_type?: 'research-article' | 'review' | 'preprint' | 'erratum' | 'retracted';
  source_database?: string;
  source_id?: string;
  source_url?: string;
  genes: string[];
  open_access_url: string | null;
  open_access_verified?: boolean;
  verification_status?: VerificationStatus;
  last_verified?: string | null;
  evidence?: VerificationEvidence | null;
  soyqtldb_match?: SoyQtlDbMatch | null;
}

export interface QTLRecord {
  qtl_id: string;
  qtl_name?: string;
  trait: string;
  trait_category: string;
  chromosome: string;
  start_pos: number | null;
  end_pos: number | null;
  flanking_markers: string;
  lod_score: number | null;
  r2_percent: number | null;
  population: string;
  parents: string;
  environment: string;
  method?: string;
  genome_build: string;
  placement?: string;
  published_position?: string;
  candidate_gene?: string | null;
  reference?: string;
  year?: number | null;
  doi: string;
  crossref_verified?: boolean;
  crossref_title?: string;
  source_database?: string;
  source_file?: string;
  source_url?: string;
  evidence?: string | null;
  verification_status?: VerificationStatus;
  last_verified?: string;
}

export interface ExtractedLocusReview {
  Type: 'QTL' | 'GWAS';
  Year: number | null;
  Trait: string;
  Chromosome: string;
  Start_bp: number | '';
  End_bp: number | '';
  Published_Position: string;
  Genome_Build: string;
  QTL_or_SNP_ID: string;
  Markers: string;
  LOD: number | '';
  P_Value: string;
  Minus_Log10_P: number | '';
  PVE_Percent: number | '';
  Candidate_Gene: string;
  Source_Table_Location: string;
  Paper_Title: string;
  DOI: string;
  Paper_Link: string;
  Maam_Decision: string;
  Maam_Corrections: string;
}

export interface GWASRecord {
  gwas_id: string;
  snp_id: string;
  trait: string;
  trait_category: string;
  chromosome: string;
  position: number | null;
  end_pos?: number | null;
  p_value: number | null;
  minus_log10_p: number | null;
  r2_percent?: number | null;
  maf: number | null;
  effect_size: number | null;
  candidate_genes: string | null;
  panel_size: string | number | null;
  method?: string;
  environment?: string;
  genome_build: string;
  placement?: string;
  published_position?: string;
  reference?: string;
  year?: number | null;
  doi: string;
  crossref_verified?: boolean;
  crossref_title?: string;
  source_database?: string;
  source_file?: string;
  source_url?: string;
  evidence?: string | null;
  verification_status?: VerificationStatus;
  last_verified?: string;
}

export interface ExtractedLocusReview {
  Type: 'QTL' | 'GWAS';
  Year: number | null;
  Trait: string;
  Chromosome: string;
  Start_bp: number | '';
  End_bp: number | '';
  Published_Position: string;
  Genome_Build: string;
  QTL_or_SNP_ID: string;
  Markers: string;
  LOD: number | '';
  P_Value: string;
  Minus_Log10_P: number | '';
  PVE_Percent: number | '';
  Candidate_Gene: string;
  Source_Table_Location: string;
  Paper_Title: string;
  DOI: string;
  Paper_Link: string;
  Maam_Decision: string;
  Maam_Corrections: string;
}

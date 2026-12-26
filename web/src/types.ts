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
  source_database?: string;
  source_id?: string;
  source_url?: string;
  genes: string[];
  open_access_url: string | null;
  open_access_verified?: boolean;
  verification_status?: VerificationStatus;
  last_verified?: string | null;
  evidence?: VerificationEvidence | null;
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
  genome_build: string;
  published_position?: string;
  candidate_gene?: string | null;
  reference?: string;
  year?: number | null;
  doi: string;
  source_database?: string;
  source_file?: string;
  source_url?: string;
  verification_status?: VerificationStatus;
  last_verified?: string;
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
  maf: number | null;
  effect_size: number | null;
  candidate_genes: string | null;
  panel_size: number | null;
  genome_build: string;
  published_position?: string;
  reference?: string;
  year?: number | null;
  doi: string;
  source_database?: string;
  source_file?: string;
  source_url?: string;
  verification_status?: VerificationStatus;
  last_verified?: string;
}

export interface LiteraturePaper {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  journal: string;
  doi: string;
  pmid: string | null;
  abstract: string;
  topics: string[];
  genes: string[];
  open_access_url: string | null;
}

export interface QTLRecord {
  qtl_id: string;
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
  doi: string;
}

export interface GWASRecord {
  gwas_id: string;
  snp_id: string;
  trait: string;
  trait_category: string;
  chromosome: string;
  position: number;
  p_value: number;
  minus_log10_p: number;
  maf: number | null;
  effect_size: number | null;
  candidate_genes: string;
  panel_size: number | null;
  genome_build: string;
  doi: string;
}

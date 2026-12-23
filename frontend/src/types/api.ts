/**
 * Types mirror the real responses of api.py. Fields that the backend can
 * return as null (or omit when a verification step fails) are typed as such.
 */

export interface HealthResponse {
  status: string;
  api: string;
}

export interface StatsResponse {
  total_papers: number;
  total_chunks: number;
  papers_with_chunks: number;
  chunks_without_embeddings: number;
}

export interface PaperSummary {
  paper_id: string;
  source: string | null;
  total_pages: number | null;
  chunk_count: number;
  indexed: boolean;
}

export interface PapersResponse {
  page: number;
  page_size: number;
  total: number;
  items: PaperSummary[];
}

/** A retrieved chunk. `distance` is cosine distance: lower is closer. */
export interface Source {
  rank: number;
  chunk_id: string;
  paper_id: string;
  page_number: number;
  distance: number;
  text: string;
}

export interface SearchResponse {
  query: string;
  top_k: number;
  results: Source[];
}

export type CitationStatus = "passed" | "warning" | "not_checked";

export interface CitationValidation {
  status: CitationStatus;
  found: { paper_id: string; page: string | number }[];
  /** Strings formatted as "Paper <id>, p. <n>". */
  invalid: string[];
}

export type ClaimVerdict =
  | "SUPPORTED"
  | "CONTRADICTED"
  | "NOT_ESTABLISHED"
  | "UNCERTAIN";

export type QuestionVerdict = ClaimVerdict | "NOT_APPLICABLE";

export interface QuestionAssessment {
  proposition: string | null;
  verdict: QuestionVerdict;
  /** Ids such as "S1": the 1-based rank of an entry in `sources`. */
  evidence_source_ids: string[];
  explanation: string;
}

export interface VerifiedQuote {
  source_id: string;
  quote: string;
}

export interface ClaimCheck {
  claim: string;
  verdict: ClaimVerdict;
  evidence_source_ids: string[];
  verified_quotes: VerifiedQuote[];
  explanation: string;
}

export interface ClaimVerification {
  claims: ClaimCheck[];
  quote_checks?: unknown[];
}

export interface ChatResponse {
  question: string;
  answer: string;
  sources: Source[];
  citation_validation: CitationValidation;
  question_assessment: QuestionAssessment | null;
  claim_verification: ClaimVerification | null;
  warnings: string[];
}

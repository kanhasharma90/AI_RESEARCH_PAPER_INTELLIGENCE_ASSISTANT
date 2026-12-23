const ARXIV_ID = /^\d{4}\.\d{4,5}(v\d+)?$/;

/** Same convention the backend uses to label a paper's source as arXiv. */
export function arxivUrl(paperId: string): string | null {
  return ARXIV_ID.test(paperId) ? `https://arxiv.org/abs/${paperId}` : null;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function parseSourceId(sourceId: string): number | null {
  const match = /^S(\d+)$/i.exec(sourceId.trim());
  return match ? Number(match[1]) : null;
}

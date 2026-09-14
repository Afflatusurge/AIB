export const MAX_RELEASE_ATTEMPTS = 3;
export const MAX_SEARCHES_PER_RUN = 6;

export function selectSearchSources<T>(sources: T[], now: number): T[] {
  if (sources.length <= MAX_SEARCHES_PER_RUN) return sources;
  const offset = Math.floor(now / (12 * 3_600_000)) % sources.length;
  return [...sources.slice(offset), ...sources.slice(0, offset)].slice(0, MAX_SEARCHES_PER_RUN);
}

export function isQuotaFailure(message: string): boolean {
  return /insufficient_quota|credit_balance_exhausted/.test(message);
}

export function selectReleaseQueue<T extends { editorial_status: string; rejection_reasons: unknown }>(rows: T[]): T[] {
  return rows.filter((row) => row.editorial_status === 'researched'
    || (row.editorial_status === 'failed' && isQuotaFailure(JSON.stringify(row.rejection_reasons))))
    .slice(0, MAX_RELEASE_ATTEMPTS);
}

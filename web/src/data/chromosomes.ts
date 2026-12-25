export const ALL_CHROMOSOMES = Array.from(
  { length: 20 },
  (_, i) => `Gm${String(i + 1).padStart(2, '0')}`,
);

export interface ChromosomeMeta {
  id: string;
  label: string;
  linkageGroupNote: string;
}

export const CHROMOSOME_META: ChromosomeMeta[] = ALL_CHROMOSOMES.map((id, idx) => ({
  id,
  label: `Chr ${idx + 1}`,
  linkageGroupNote: 'Reference length not included in current static JSON export',
}));

export function extractBasePairMax(values: (number | null)[]): number {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return 55_000_000;
  return Math.max(Math.max(...valid) * 1.12, 10_000_000);
}

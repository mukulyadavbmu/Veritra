export function buildCaseId(year: number, sequence: number): string {
  return `CASE-${year}-${sequence.toString().padStart(6, "0")}`;
}

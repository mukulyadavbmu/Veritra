export function buildFirNumber(year: number, sequence: number) {
  return `FIR-${year}-${String(sequence).padStart(6, "0")}`;
}

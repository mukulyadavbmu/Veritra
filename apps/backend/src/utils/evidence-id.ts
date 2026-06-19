export function buildEvidenceId(sequence: number): string {
  return `EV-${sequence.toString().padStart(6, "0")}`;
}

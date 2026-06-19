export const checklistTemplates = {
  Murder: [
    "Secure perimeter",
    "Photograph scene",
    "Photograph victim",
    "Collect fingerprints",
    "Collect DNA",
    "Check nearby CCTV"
  ],
  Theft: [
    "Inspect entry point",
    "Photograph damage",
    "Collect tool marks",
    "Identify witnesses",
    "Check CCTV"
  ],
  Assault: [
    "Secure immediate area",
    "Photograph injuries",
    "Identify witnesses",
    "Collect clothing evidence",
    "Document weapon indicators"
  ],
  "Missing Person": [
    "Confirm last known location",
    "Collect recent photograph",
    "Identify last contacts",
    "Check nearby CCTV",
    "Record search perimeter"
  ],
  Fraud: [
    "Document complaint source",
    "Capture transaction records",
    "Identify involved accounts",
    "Record device details",
    "Preserve submitted documents"
  ]
} as const;

export type ChecklistCrimeType = keyof typeof checklistTemplates;

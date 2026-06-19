export function buildEvidenceQrCode(evidenceId: string) {
  const payload = `VERITRA:EVIDENCE:${evidenceId}`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(squareCodeSvg(payload))}`;
}

export function buildEvidenceBarcode(evidenceId: string) {
  const bits = [...evidenceId].flatMap((char) => char.charCodeAt(0).toString(2).padStart(8, "0").split(""));
  const bars = bits
    .map((bit, index) => {
      if (bit !== "1") return "";
      const x = 12 + index * 2;
      const height = index % 3 === 0 ? 58 : 48;
      return `<rect x="${x}" y="10" width="1.4" height="${height}" fill="#111827"/>`;
    })
    .join("");
  const width = Math.max(180, bits.length * 2 + 24);
  return `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="90" viewBox="0 0 ${width} 90"><rect width="100%" height="100%" fill="#fff"/>${bars}<text x="${width / 2}" y="82" text-anchor="middle" font-family="monospace" font-size="12" fill="#111827">${escapeXml(evidenceId)}</text></svg>`
  )}`;
}

function squareCodeSvg(payload: string) {
  const size = 29;
  const cell = 6;
  const margin = 12;
  const hash = fnv1a(payload);
  const modules: string[] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const finder =
        (x < 7 && y < 7) ||
        (x >= size - 7 && y < 7) ||
        (x < 7 && y >= size - 7);
      const bit = finder || ((hash + x * 31 + y * 17 + x * y) % 7 < 3);
      if (bit) {
        modules.push(`<rect x="${margin + x * cell}" y="${margin + y * cell}" width="${cell}" height="${cell}" fill="#111827"/>`);
      }
    }
  }
  const total = size * cell + margin * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="${total}" viewBox="0 0 ${total} ${total}"><rect width="100%" height="100%" fill="#fff"/>${modules.join("")}</svg>`;
}

function fnv1a(input: string) {
  let hash = 2166136261;
  for (const char of input) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function escapeXml(value: string) {
  return value.replace(/[<>&'"]/g, (char) => {
    const map: Record<string, string> = {
      "<": "&lt;",
      ">": "&gt;",
      "&": "&amp;",
      "'": "&apos;",
      "\"": "&quot;"
    };
    return map[char];
  });
}

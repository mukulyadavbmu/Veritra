import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ReportExporter, ReportExportInput } from "./report-exporter.js";

export class PdfExporter implements ReportExporter {
  constructor(private readonly rootDir = path.resolve(process.cwd(), "uploads", "reports")) {}

  async export(input: ReportExportInput) {
    const dir = path.join(this.rootDir, input.reportId);
    await mkdir(dir, { recursive: true });
    const storagePath = path.join(dir, `${input.reportType}-v${input.version}.pdf`);
    await writeFile(storagePath, this.buildPdf(input), "binary");
    return { storagePath };
  }

  private buildPdf(input: ReportExportInput) {
    const lines = [
      "Veritra Report",
      `Report Type: ${input.reportType}`,
      `Version: ${input.version}`,
      "",
      ...JSON.stringify(input.content, null, 2).split("\n").slice(0, 120)
    ];
    const text = lines.map((line) => `(${this.escape(line)}) Tj T*`).join("\n");
    const stream = `BT /F1 10 Tf 40 760 Td 12 TL\n${text}\nET`;
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`
    ];
    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((object, index) => {
      offsets.push(Buffer.byteLength(pdf));
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xrefOffset = Buffer.byteLength(pdf);
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.slice(1).forEach((offset) => {
      pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
    });
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    return pdf;
  }

  private escape(value: string) {
    return value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  }
}

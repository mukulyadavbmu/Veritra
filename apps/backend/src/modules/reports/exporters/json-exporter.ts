import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ReportExporter, ReportExportInput } from "./report-exporter.js";

export class JsonExporter implements ReportExporter {
  constructor(private readonly rootDir = path.resolve(process.cwd(), "uploads", "reports")) {}

  async export(input: ReportExportInput) {
    const dir = path.join(this.rootDir, input.reportId);
    await mkdir(dir, { recursive: true });
    const storagePath = path.join(dir, `${input.reportType}-v${input.version}.json`);
    await writeFile(storagePath, JSON.stringify(input.content, null, 2), "utf-8");
    return { storagePath };
  }
}

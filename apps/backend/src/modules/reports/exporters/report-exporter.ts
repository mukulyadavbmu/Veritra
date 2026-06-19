export type ReportExportInput = {
  reportId: string;
  reportType: string;
  version: number;
  content: unknown;
};

export type ReportExportResult = {
  storagePath: string;
};

export interface ReportExporter {
  export(input: ReportExportInput): Promise<ReportExportResult>;
}

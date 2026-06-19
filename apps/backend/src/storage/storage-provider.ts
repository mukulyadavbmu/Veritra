export type StoredFile = {
  storagePath: string;
  size: number;
};

export type StorageProvider = {
  save(input: { buffer: Buffer; originalFilename: string; evidenceId: string }): Promise<StoredFile>;
};

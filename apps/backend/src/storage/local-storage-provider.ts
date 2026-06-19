import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { StorageProvider } from "./storage-provider.js";

export class LocalStorageProvider implements StorageProvider {
  constructor(private readonly rootDir = path.resolve(process.cwd(), "uploads", "evidence")) {}

  async save(input: { buffer: Buffer; originalFilename: string; evidenceId: string }) {
    const safeName = input.originalFilename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const dir = path.join(this.rootDir, input.evidenceId);
    const filename = `${randomUUID()}-${safeName}`;
    const storagePath = path.join(dir, filename);

    await mkdir(dir, { recursive: true });
    await writeFile(storagePath, input.buffer);

    return {
      storagePath,
      size: input.buffer.length
    };
  }
}

import { Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { portalApi, type PortalDocumentRequest } from "./portal.api";

export function DocumentUploadPage() {
  const [items, setItems] = useState<PortalDocumentRequest[]>([]);

  async function refresh() {
    setItems(await portalApi.documentRequests());
  }

  useEffect(() => {
    refresh().catch(console.error);
  }, []);

  async function upload(id: string, file?: File) {
    if (!file) return;
    await portalApi.uploadDocument(id, file);
    await refresh();
  }

  return (
    <section className="rounded border border-line bg-white">
      <h1 className="border-b border-line px-4 py-3 font-semibold">Document Requests</h1>
      {items.map((item) => (
        <div key={item.id} className="border-b border-line px-4 py-3 last:border-b-0">
          <p className="font-medium">{item.title}</p>
          <p className="text-sm text-neutral-600">{item.description || "No description."}</p>
          <p className="mb-3 text-xs text-neutral-500">Status: {item.status}</p>
          {item.status === "PENDING" ? (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-line px-3 py-2 text-sm">
              <Upload size={16} aria-hidden="true" />
              Upload
              <input type="file" className="hidden" onChange={(event) => upload(item.id, event.target.files?.[0])} />
            </label>
          ) : (
            <p className="text-sm text-neutral-600">Uploaded: {item.uploadedFile?.originalFilename ?? "Document received"}</p>
          )}
        </div>
      ))}
      {items.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No document requests.</p> : null}
    </section>
  );
}

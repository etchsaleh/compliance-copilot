 "use client";

import { useEffect, useState } from "react";

type DocumentRow = {
  id: string;
  title: string;
  type: string;
  status: string;
  createdAt: string;
};

export default function DocumentsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("POLICY");
  const [description, setDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

  async function loadDocuments() {
    setLoadingDocs(true);
    try {
      const res = await fetch("/api/documents");
      if (!res.ok) return;
      const data = await res.json();
      setDocuments(data.documents ?? []);
    } catch {
      // ignore initial load errors
    } finally {
      setLoadingDocs(false);
    }
  }

  useEffect(() => {
    void loadDocuments();
  }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !title) {
      setError("Select a file and enter a title.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title);
      formData.append("type", type);
      if (description) formData.append("description", description);

      const res = await fetch("/api/documents", {
        method: "POST",
        body: formData
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Upload failed.");
      } else {
        setFile(null);
        setTitle("");
        setDescription("");
        await loadDocuments();
      }
    } catch {
      setError("Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Documents</h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload and manage policies, procedures, onboarding flows, and privacy documents for
          analysis.
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Upload document</h2>
        <form onSubmit={handleUpload} className="space-y-4">
          <div className="grid gap-4">
            <label className="space-y-1">
              <span className="text-xs font-medium text-slate-600">Title</span>
              <input
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="E.g. Compliance policy v1.0"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-slate-600">Document type</span>
              <select
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="POLICY">Policy</option>
                <option value="PROCEDURE">Procedure</option>
                <option value="PROCESS">Process</option>
                <option value="PRIVACY">Privacy</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-slate-600">File</span>
              <input
                type="file"
                required
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
              />
              <p className="text-[10px] text-slate-500">
                Text files up to 5MB are supported in this preview. PDFs and rich formats will be
                handled by a dedicated extractor in production.
              </p>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-slate-600">Description (optional)</span>
              <textarea
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={uploading}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            {uploading ? "Uploading…" : "Upload"}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Uploaded documents</h2>
        {loadingDocs ? (
          <p className="text-sm text-slate-500">Loading documents…</p>
        ) : documents.length === 0 ? (
          <p className="text-sm text-slate-500">No documents uploaded yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {documents.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{doc.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {doc.type} • {doc.status}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-slate-500">
                  {new Date(doc.createdAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}



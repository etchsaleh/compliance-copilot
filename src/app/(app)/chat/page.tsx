 "use client";

import { useState } from "react";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  riskLevel?: string;
};

export default function ChatPage() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question) return;
    setInput("");
    setError(null);

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: question
    };
    setMessages((prev) => [...prev, userMsg]);

    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Chat request failed.");
      } else {
        const data = await res.json();
        const answer = data.answer as {
          answer: string;
          riskLevel: string;
          rationale: string;
        };
        const assistantMsg: Message = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: answer.answer,
          riskLevel: answer.riskLevel
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch {
      setError("Chat request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Compliance Copilot</h1>
        <p className="mt-1 text-sm text-slate-600">
          Ask questions like &quot;Are we compliant?&quot;, &quot;What requirements apply to us?&quot; or
          &quot;Check this process&quot;.
        </p>
      </header>

      <section className="flex flex-1 flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex min-h-[400px] flex-1 flex-col space-y-3 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/50 p-4 text-sm">
          {messages.length === 0 && (
            <p className="text-slate-500">
              Your conversation with Compliance Copilot will appear here, including risk levels and
              citations.
            </p>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-lg px-4 py-3 ${
                m.role === "user" ? "bg-indigo-50 text-indigo-900" : "bg-white border border-slate-200 text-slate-800"
              }`}
            >
              <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                {m.role === "user" ? "You" : "Compliance Copilot"}
                {m.riskLevel ? ` • Risk: ${m.riskLevel}` : ""}
              </p>
              <p className="whitespace-pre-wrap">{m.content}</p>
            </div>
          ))}
        </div>
        <form className="mt-6 flex items-end gap-2" onSubmit={handleSubmit}>
          <textarea
            className="min-h-[56px] flex-1 resize-none rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="Ask a compliance question..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="submit"
            disabled={loading}
            className="h-[56px] rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            {loading ? "Sending…" : "Send"}
          </button>
        </form>
        {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
      </section>
    </div>
  );
}



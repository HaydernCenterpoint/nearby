"use client";

import { useState } from "react";
import { ArrowSquareOut, Trash } from "@phosphor-icons/react";

type DemoSummary = { id: string; name: string; createdAt: string };

export function DemoList({ demos }: { demos: DemoSummary[] }) {
  const [items, setItems] = useState(demos);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  if (items.length === 0) return <p className="mt-3 text-secondary">You haven’t generated a website demo yet.</p>;

  async function remove(id: string) {
    if (!window.confirm("Delete this demo? Its public link will stop working.")) return;
    setError("");
    setBusy(id);
    try {
      const response = await fetch(`/api/demos/${id}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error);
      setItems((current) => current.filter((item) => item.id !== id));
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : "Couldn’t delete the demo. Try again.");
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <ul className="mt-5 divide-y divide-ink/10">
        {items.map((demo) => (
          <li key={demo.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0">
              <p className="font-semibold wrap-anywhere">{demo.name}</p>
              <p className="text-sm text-secondary">{new Date(demo.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</p>
            </div>
            <div className="flex items-center gap-1">
              <a href={`/demo/${demo.id}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-moss hover:bg-mist"><ArrowSquareOut size={18} aria-hidden="true" />Open</a>
              <button type="button" onClick={() => remove(demo.id)} disabled={busy === demo.id} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash size={18} aria-hidden="true" />Delete</button>
            </div>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </>
  );
}

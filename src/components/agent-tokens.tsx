"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Copy, Key, Plus, Trash } from "@phosphor-icons/react";

type AgentToken = { id: number; label: string; prefix: string; createdAt: string; lastUsedAt: string | null };

export function AgentTokens({ endpoint }: { endpoint: string }) {
  const [tokens, setTokens] = useState<AgentToken[]>([]);
  const [label, setLabel] = useState("My agent");
  const [created, setCreated] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    fetch("/api/agent/tokens").then((response) => response.ok ? response.json() : Promise.reject()).then((data) => setTokens(data.tokens || [])).catch(() => setError("Couldn’t load agent connections."));
  }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/agent/tokens", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setCreated(data.token);
      setTokens((current) => [data.record, ...current]);
      setLabel("My agent");
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : "Couldn’t create the token.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: number) {
    setError("");
    const response = await fetch("/api/agent/tokens", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    if (!response.ok) {
      setError("Couldn’t revoke the token.");
      return;
    }
    setTokens((current) => current.filter((token) => token.id !== id));
  }

  async function copy(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(""), 1600);
    } catch {
      setError("Copy failed. Select the value manually.");
    }
  }

  const config = JSON.stringify({ mcpServers: { nearby: { url: endpoint, headers: { Authorization: "Bearer YOUR_TOKEN" } } } }, null, 2);

  return (
    <section aria-labelledby="agent-connections" className="mt-10 rounded-2xl border hairline bg-white p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-medium text-moss"><Key size={18} aria-hidden="true" />MCP plugin</p>
          <h2 id="agent-connections" className="mt-1 font-display text-2xl font-medium">Connect an agent</h2>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-secondary">Create a personal token for an MCP-compatible agent. It can search listings, research websites for emails and social links, prepare proposals, generate demos, draft outreach, and submit a business as you. Tokens are shown once and can be revoked here. <a href="/connect" className="font-semibold text-moss underline underline-offset-4">See client setup guides</a>.</p>
        </div>
        <button type="button" onClick={() => copy(config, "config")} className="btn-quiet min-h-10 px-4 text-sm">
          {copied === "config" ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}{copied === "config" ? "Copied config" : "Copy client config"}
        </button>
      </div>
      <dl className="mt-5 grid gap-3 rounded-xl bg-mist p-4 text-sm sm:grid-cols-[110px_1fr]">
        <dt className="text-muted">Endpoint</dt><dd className="break-all font-mono">{endpoint}</dd>
        <dt className="text-muted">Transport</dt><dd>Streamable HTTP · JSON-RPC 2.0 · Bearer token</dd>
      </dl>
      {created && (
        <div role="status" className="mt-5 rounded-xl border border-moss/25 bg-sage p-4">
          <p className="text-sm font-semibold">New token — copy it now. It won’t be shown again.</p>
          <div className="mt-2 flex items-center gap-2">
            <code className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-white p-2 text-xs break-all">{created}</code>
            <button type="button" onClick={() => copy(created, "token")} aria-label="Copy new token" className="btn-quiet shrink-0 bg-white px-3 text-sm">
              {copied === "token" ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
      )}
      <form onSubmit={create} className="mt-5 flex flex-wrap items-end gap-2">
        <label className="min-w-[200px] flex-1 text-sm font-semibold">Connection name
          <input value={label} maxLength={60} onChange={(event) => setLabel(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-lg border border-ink/20 bg-white px-3 text-base sm:text-sm" />
        </label>
        <button type="submit" disabled={busy} className="btn-primary min-h-11 px-4 text-sm disabled:opacity-60"><Plus size={18} aria-hidden="true" />{busy ? "Creating…" : "Create token"}</button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {tokens.length > 0 && (
        <ul className="mt-6 divide-y divide-ink/10 border-t hairline">
          {tokens.map((token) => (
            <li key={token.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div><p className="font-semibold">{token.label}</p><p className="text-muted"><code>{token.prefix}…</code> · {token.lastUsedAt ? `Last used ${new Date(token.lastUsedAt).toLocaleDateString()}` : "Never used"}</p></div>
              <button type="button" onClick={() => revoke(token.id)} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 font-medium text-red-700 hover:bg-red-50"><Trash size={18} aria-hidden="true" />Revoke</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

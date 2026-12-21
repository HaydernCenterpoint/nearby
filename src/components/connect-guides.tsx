"use client";

import { useState } from "react";
import { Check, Copy } from "@phosphor-icons/react";

type Snippet = { id: string; label: string; note: string; code: string };

export function ConnectGuides({ publicEndpoint, authEndpoint, skillUrl }: { publicEndpoint: string; authEndpoint: string; skillUrl: string }) {
  const [copied, setCopied] = useState("");

  async function copy(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.setTimeout(() => setCopied(""), 1600);
    } catch {
      setCopied("");
    }
  }

  const snippets: Snippet[] = [
    {
      id: "claude-code",
      label: "Claude Code",
      note: "Run once in your terminal. No login or API key needed.",
      code: `claude mcp add --transport http nearby ${publicEndpoint}`,
    },
    {
      id: "codex",
      label: "Codex CLI",
      note: "Adds live business discovery, smart ranking, and proposal drafting with no login.",
      code: `codex mcp add nearby --url ${publicEndpoint}`,
    },
    {
      id: "skill",
      label: "Skill / command file (SKILL.md)",
      note: "Download the ready-to-use plugin instruction file into your skills folder so your agent knows the full workflow.",
      code: `curl -fsSL ${skillUrl} -o ~/.codex/skills/nearby/SKILL.md --create-dirs`,
    },
    {
      id: "cursor",
      label: "Cursor / Claude Desktop / MCP JSON",
      note: "Paste into your client's mcpServers configuration file.",
      code: JSON.stringify({ mcpServers: { nearby: { type: "http", url: publicEndpoint } } }, null, 2),
    },
    {
      id: "vscode",
      label: "VS Code (.vscode/mcp.json)",
      note: "Adds Nearby as a workspace MCP server.",
      code: JSON.stringify({ servers: { nearby: { type: "http", url: publicEndpoint } } }, null, 2),
    },
    {
      id: "auth-codex",
      label: "Authenticated mode (research & submissions)",
      note: "Create a personal token on your account page, export NEARBY_MCP_TOKEN, and connect to /api/mcp.",
      code: `codex mcp add nearby-pro --url ${authEndpoint} --bearer-token-env-var NEARBY_MCP_TOKEN`,
    },
  ];

  return (
    <div className="mt-8 space-y-5">
      <div className="rounded-2xl border border-moss/25 bg-sage p-5 sm:p-6">
        <p className="text-xs font-semibold tracking-[0.08em] text-moss uppercase">Public MCP URL · No sign-in needed</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-white px-3 py-2.5 text-sm break-all">{publicEndpoint}</code>
          <button type="button" onClick={() => copy("url", publicEndpoint)} className="btn-primary min-h-11 shrink-0 px-4 text-sm">
            {copied === "url" ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
            {copied === "url" ? "Copied" : "Copy URL"}
          </button>
        </div>
        <p className="mt-3 text-sm text-secondary">Tools: <code>list_playbooks</code>, <code>analyze_business</code>, <code>recommend_businesses</code>, <code>find_businesses</code>, <code>get_business</code>, <code>research_business</code>, <code>create_proposal</code>, and <code>draft_outreach</code>, plus the <code>find_best_clients</code> prompt command.</p>
      </div>

      {snippets.map((item) => (
        <section key={item.id} className="rounded-2xl border hairline bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl font-semibold">{item.label}</h2>
              <p className="mt-1 text-sm text-secondary">{item.note}</p>
            </div>
            <button type="button" onClick={() => copy(item.id, item.code)} className="btn-quiet min-h-10 shrink-0 px-3.5 text-sm">
              {copied === item.id ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
              {copied === item.id ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="mt-4 overflow-x-auto rounded-xl bg-forest p-4 font-mono text-xs leading-relaxed text-white">{item.code}</pre>
        </section>
      ))}
    </div>
  );
}

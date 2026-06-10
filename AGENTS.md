# Project context for AI agents

This file is loaded into the system prompt at startup by the harness itself
(see `loadAgentsContext` in `main.ts`) and is also picked up by external
agents that follow the AGENTS.md convention.

## What this repo is

A small, opinionated coding-agent harness in TypeScript (~1,500 lines), 
written as a learning project. The README explains how to run it.

## Layout

- `src/main.ts` — wiring: provider, tools, MCP servers, AGENTS.md, root agent, TUI.
- `src/commands/` — slash command registry. Touches every extension point.
- `src/delegate.ts` — the delegate tool. Lives in src/ to avoid circular imports.
- `src/api/` — shared message types. No internal deps.
- `src/provider/` — `Provider` interface + OpenAI adapter.
- `src/tool/` — `Tool` interface, `Registry`, one file per local tool.
- `src/mcp/` — wrappers that expose remote MCP server tools as local Tools (future).
- `src/compact/` — compaction strategies (no-op, sliding window, summarize).
- `src/agent/` — the agent loop. One `Agent` per conversation.
- `src/subagent/` — `Subagent` interface + research subagent + active tracker.
- `src/ui/` — Ink-based TUI (viewport, input, modals).
- `src/debug/` — in-memory event log for debug panel (future).

## Conventions

- **Errors as tool results, not exceptions.** When a tool fails, return
  `{ result: message, isError: true }` so the model can read and recover. 
  Don't crash the loop.
- **One file per tool / strategy / subagent.** Tools self-register via
  module-level calls; subagents register explicitly in `main` because they 
  need a `Provider` at construction time.
- **The provider abstraction is real.** OpenAI SDK types are only allowed
  in `src/provider/openai.ts`. If you find them anywhere else, that's a leak.
- **Comments explain *why*, not *what*.** Names carry the *what*.

## Build / run

```sh
pnpm install
bun run start
bun run typecheck
bun test
```

## Optional config files (gitignored)

- `mcp.json` — MCP server definitions.
- `AGENTS.md` — this file. Lives at the repo root and is committed because
  it's documentation; in a real project you'd decide per-repo whether to
  track it.

## What this project is NOT

- A production agent. No auth, no sandboxing, no persistence beyond sessions.
- A best-practices TypeScript reference. The structure was chosen for
  pedagogy, not idiom.

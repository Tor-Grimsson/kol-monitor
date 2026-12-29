---
title: Video Modulo — docs home
type: index
status: active
updated: 2026-08-12
description: Front door to kol-monitor's docs — documentation/ is the subject, operations/ is machinery, .kol/ is agent state.
aliases:
  - docs
tags:
  - project/kol-monitor
  - framework/conventions
---

# Video Modulo — docs home

Eurorack-inspired modular video synthesis environment. React 19 + Vite 7 + Tailwind 4, pnpm.

| Layer | What's in it |
|---|---|
| **[[documentation/INDEX\|documentation/]]** | What the synth *is* — overview, architecture phases, per-module reference, research. |
| **[[operations/INDEX\|operations/]]** | Repo machinery — the Puppeteer preview/video generators. A sibling, not a numbered section. |
| `.kol/llm-context/` | Agent state — [ARCHITECTURE](../.kol/llm-context/ARCHITECTURE.md), [AGENT-CONTEXT](../.kol/llm-context/AGENT-CONTEXT.md), session logs. Outside this vault. |
| `.kol/llm-plan/` | Speculative plans, one `NN-slug.md` each. Outside this vault. |

## For the agent — the read contract for this vault

**`docs/` is the rules layer; `.kol/` is state.** `.kol/llm-context/` tells you what happened and where the project currently stands; it is not the law. `ARCHITECTURE.md` is the law. `docs/` is what has been written down about the subject — read it before improvising a module, a signal type, or a convention.

**Grep, don't read end to end.** This vault is written to be found by name. Every module, phase, and signal type is a literal string somewhere; search for it rather than opening files in order.

**A summary is never the source.** Several docs here enumerate things that live in code. A row in a table is one line describing something that may carry four behaviours — a row that reads as terminal is usually a compression, not a decision.

| If the question is about | Open the enumeration | …but answer from the source |
|---|---|---|
| what a module does / its I/O | [[documentation/02-components/INDEX\|02 — components]] | `src/modules/<group>/<Name>Module.jsx` |
| which modules exist, how many | [[documentation/01-architecture/INDEX\|01 — architecture]] | `src/modules/registry.js` — the catalog is the contract |
| the current state of the project | `.kol/llm-context/AGENT-CONTEXT.md` | the newest file in `.kol/llm-context/session-log/` |
| a load-bearing rule | — | `.kol/llm-context/ARCHITECTURE.md` §1–§8 — this one **is** the source |
| what a generator script does | [[operations/INDEX\|operations/]] | `scripts/*.js` + `package.json` scripts |

**Grep entry points** — the stable handles: session logs are `.kol/llm-context/session-log/YYYY-MM-DD-<slug>.md` (sort by name for newest) · architecture rules are numbered `## 1.`…`## 8.` in `ARCHITECTURE.md` · plans are `.kol/llm-plan/NN-slug.md` · module ids are the registry keys (`quadVca`, `lineGen`, …) · phase docs are `phase-N-<name>.md`.

**Deliberately not under `docs/`:** agent state and plans (`.kol/`), the archive (`a_torg/`), scratch and retired files (`_local/`). An agent that assumes `docs/` is everything will miss both the current state and the open plans.

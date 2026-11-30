# AskBoard roadmap

**Where AskBoard is going:**
- **1.0.0** is the MVP scope of the PRD (`docs/prd-askboard-2026-10-25/prd.md` §8.1), frozen on 2026-11-30 at the 13 widgets already shipped:
  - asking, context, typed answers, the question lifecycle, Snapshots, setup, languages and settings;
  - the 13 widgets of FR-11 that are in scope, all built;
  - the four ready-made molecules of FR-15;
  - a light benchmark against AskUserQuestion.
- **After 1.0.0:** five widgets of FR-11 and the artifact-ready Snapshot move there (see below). Content that is only to be seen or published is better served by a page the host can already publish; AskBoard concentrates on structured decisions whose typed answers come back to the agent, on the local machine.
- **Before 1.0.0:** 0.x releases, each shipping what has merged by its release time.

This file is a summary, updated at each release, not by each change; the 2026-11-30 scope update and the list of what merged since 0.1.0 were made at the product owner's request. Parallel changes never edit it, so it never causes merge conflicts. The live state is elsewhere:
- the GitHub Issues, which are the backlog;
- `openspec list`, for the changes in flight;
- `CHANGELOG.md`, for what each release ships.

## Done: 0.1.0

0.1.0 ships what has merged by 2026-11-11, and its notes are in `CHANGELOG.md`. The repository is public, and the plugin installs from its `release` branch.

| Area | What is there |
|---|---|
| Foundation | The seven packages and their import boundaries; the contract with its versioned schema sets; the compute engine for derived values and formulas; strict validation that fails closed |
| Asking | Many questions in one ask, grouped into areas; options, open prompt, item IDs; changing, reopening and closing an ask after sending it (FR-1 to FR-7) |
| Context | Excerpts beside the question, references one click away, follow-ups through the board (FR-8 to FR-10) |
| Question lifecycle | Non-blocking asks; immediate or submitted delivery; a notice of a new ask; one tab per ask with a context header; postpone, decline and revise; unsent work kept across a reload; a reopened question that starts from the previous answer (FR-21 to FR-25) |
| Push delivery | Answers reach a working agent through a Claude Code mod, and every capability also works by pull. Hooks give each ask its owner, show the board link and keep a subagent from finishing before it has its answers |
| Typed answers | Only what changed, plus the derived values, who answered and when (FR-18 to FR-20) |
| Widgets: 13, the 1.0.0 scope | Choice, Scale, Ranking, Approval, Form, Document review, LaTeX, Table, Chart, Tree, Gantt, Timeline, Kanban (FR-11) |
| Building blocks | Eight atoms and the PickField; the layouts Stack, Row, Group and Tabs; field checks (FR-13) |
| Molecules: 2 of 4 | The WBS with PERT, linked to the Gantt plan (FR-15) |
| Snapshots | A board's data and visuals, saved in the project for the agent to reuse (FR-26, FR-27) |
| Setup | A Claude Code plugin at user, project or local scope; the `askboard` skill, which routes a question to the board by how hard it is to grasp; asking rules beside AskUserQuestion (FR-28 to FR-31) |
| Keyboard and help | Each widget's keys from one table, shown where they act and changeable in the user file; the `askboard-help` skill for questions about the board (#81) |
| Languages and settings | English and Italian; theme, density and context placement on the board (FR-34, FR-35) |
| Release tooling | The release workflow, the release tree, the smoke test on plain Node |

## Done since 0.1.0

Merged on the integration branch after 0.1.0 and not yet released:

| Change | What it did |
|---|---|
| `kanban-order` | Kanban cards are ordered within their column (#79) |
| `e2e-cadence`, `ci-e2e-gates` | The end-to-end cadence, the smoke set on pull requests, Linux for pull requests, perf bounds scaled on hosted runners |
| `icon-set` | One icon set, Lucide, for the board, the widgets and the board page |
| `answering-flow-fixes`, `answering-flow-guidance`, `answering-flow-visual` | The answering flow: focus and the next-open jump, the next question to do, the state ladder and completion, the Cabina frame, the outbox and the progress strip |
| `board-keys` | The board's own keys: next and previous open, answer, the keys panel |
| `palettes` | Named colour palettes, high contrast and forced colours |
| `user-keys-writable-by-others` | A user file others can write no longer rebinds the board's keys |
| `e2e-stabilise-answering-flow`, `answer-moves-to-top` | The e2e suites stabilised after the redesign; the next card moves to the top after an answer, with an arrival mark |
| `tree-edit-undo` | Every Tree edit can be undone; nesting by drag needs a move to the right |
| `accept-as-sent` | An editable widget's content is accepted as sent with one click that counts as the answer |
| `answering-flow-reload-and-reveal` | A reload keeps an answered widget card sent, and the move after an answer tells the user's scroll from the browser's |
| Harness and tooling | OpenSpec 2.0.0; one hand-written `AGENTS.md`; one implementer and one pre-PR review; test digests and quarantine; the e2e train |

## Left for 1.0.0

### Molecules

| Item | What the user does | Requirement | Issue |
|---|---|---|---|
| Sales estimate review | Adjusts rates, effort and scope lines, watches the margin, and approves | FR-15, UJ-3 | #130 |
| Decision matrix | Changes weights and ratings and sees each option's score | FR-15 | #131 |

### Measurement

| Item | Requirement | Issue |
|---|---|---|
| Light benchmark: the fixed question set, AskBoard against AskUserQuestion, the three KPIs and the cost of 100 questions. The early benchmark (`openspec/changes/early-benchmark`) waits for the PO's runs. | FR-32, FR-33, SM-1 to SM-4 | #132 |

### Improvements the PO asked for

| Item | Issue | State |
|---|---|---|
| Undo when editing complex widgets and molecules | #80 | Open; the Tree's undo merged (`tree-edit-undo`) |
| LaTeX: a larger formula and a tighter layout | #77 | Open |
| Timeline: a more contrasted palette, and a colour per bar | #78 | Open |

### Quality

- **Open defects, M:**
  - #96: a reload drops, without a word, work held only on an item the agent removed;
  - #104: a first edit after "Keep mine" reverts the agent's change;
  - #113: an `update` result with many actions can pass the 30,000-character bound.
- **Open defects, L:** #76, #95, #97, #101, #111, #120, #121.
- **Records and budgets:** #154 (the skills spec and PRD R5), #156 (the `askboard-help` skill's budget against the widgets in flight).
- **Questions waiting for the PO:** #82, #83, #84, #114. By-hand checks and live runs: #108.
- **Infrastructure:** Linux comes back to CI with one `runs-on` line per job (NFR-7).

### Proposed order

This order is proposed; the PO decides it.

1. **0.1.0:** released.
2. **0.2.0, from real use:** the M defects, the Kanban order, the early benchmark's runs, and whatever daily use of 0.1.0 turns up.
3. **0.3.0, the molecules:** the sales estimate review completes UJ-3.
4. **0.4.0:** the decision matrix, and the light benchmark across the fixed set.
5. **1.0.0:** the whole of §8.1, with the benchmark's targets checked.

## After 1.0.0

Moved here by the product owner on 2026-11-30, so that 1.0.0 is the 13 widgets already shipped. The Issues stay open:

| Item | What the user does | Requirement | Issue |
|---|---|---|---|
| Diff review | Compares an agent's changes line by line, and accepts or rejects each change or a whole file | FR-11, UJ-1 | #125 |
| Graph | Edits a DAG, a dependency network or a state machine, with checks such as cycles | FR-11, UJ-1 | #126 |
| Diagram | Annotates and corrects a Mermaid or PlantUML diagram | FR-11 | #127 |
| Spreadsheet | Edits cells, including cells that hold formulas | FR-11, FR-14 | #128 |
| Image annotation | Places pins, boxes and comments on a screenshot or a mockup | FR-11 | #129 |
| Artifact-ready Snapshot | Publishes a board as a page for colleagues' feedback, with a Publish button | FR-26 | #90 |

Deferred by the PRD (§8.2) or the architecture (the spine's Deferred section):

- Registering molecules for reuse (FR-16).
- Exporting molecules and a molecule repository on GitHub (FR-17).
- The full benchmark, with settings the user chooses (part of FR-32).
- The Bun executable form, with its launcher and `askboard doctor` (AD-19, deferred; it needs AXFX NFR-1). The plain JavaScript bundle on Node ships.
- Boards in the Claude Desktop Browser pane (NFR-8).

Planned after 1.0.0 by the PO, with Claude Code the focus until then:

- **Codex as a second harness:** first a spike, then a pull-only port (the MCP server and the skill), then adapters for Codex's hooks; push comes later. This amends the PRD §6 non-goal. #134
- **AXI adherence inside the MCP tools, each change measured by the benchmark:** next-step hints, size hints, counts per state, no-op repeats, `collect` without cursors, and a leaner result format. No TOON and no CLI front-end. #135

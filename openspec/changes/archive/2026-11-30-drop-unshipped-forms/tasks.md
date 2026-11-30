## 1. Port

- [x] 1.1 Replace the port with `engine/types.ts` and call `OwnEngine` directly in `packages/compute/src`; Verify: `bun test packages/compute packages/core packages/widgets` passes.

## 2. Documents

- [x] 2.1 Amend AD-19, AD-22, AD-11 and the Deferred entry in `ARCHITECTURE-SPINE.md`, in place; Verify: no "launcher" or "executable" outside the Deferred entry and the history notes.
- [x] 2.2 Align `SOLUTION-DESIGN.md`, `prd.md`, `addendum.md`, `docs/README.md`, `AGENTS.md` and the threat-model skill; Verify: grep for "launcher" shows only deferred or historical mentions.
- [x] 2.3 Drop the launcher comment in `packages/mod/src/transport.ts`; Verify: `bun run check:agent`.
- [x] 2.4 Write `docs/as-built/drop-unshipped-forms.md`; Verify: it exists.

## 3. Verify

- [x] 3.1 Run `bun run check:agent`, `openspec validate --all --strict --no-interactive` and `bun run build`; Verify: all green.

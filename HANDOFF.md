# AgentNote project handoff

Updated December 21, 2026, after the user's hands-on review.

## Repository and workflow

- Fork: [ExploreInsight/agentnote](https://github.com/ExploreInsight/agentnote)
- Upstream: [benjitaylor/agentation](https://github.com/benjitaylor/agentation)
- Local baseline: `main` at `ef18901` after integrating seven upstream PRs and a React hydration compatibility fix.
- Feature branch: `feature/website-wide-feedback`.
- Feature implementation commit: `a4dd6c4`.
- The [feature branch on the fork](https://github.com/ExploreInsight/agentnote/tree/feature/website-wide-feedback) contains the feature, responsive follow-up, and this handoff. The user authorized pushing this branch and wants to finish testing it before merging into `main`. Ask explicitly before merging into `main`, publishing, or deploying.

Read the root and package `AGENTS.md` instructions before further work. Use Trail in the repository root for architecture and code discovery. The dependency lockfiles are managed with pnpm 10. Use Node 22 for the existing test environment and native SQLite dependency.

## AgentNote personal package setup

The local rebrand uses `@exploreinsight/agentnote` and `@exploreinsight/agentnote-mcp`. Run `pnpm pack:local` and refer to the root README for installing the archives in another project. The GitHub fork was renamed to AgentNote and the local origin uses the new URL. The checkout is now at `/Users/chirag/Code/personal/agentnote`. The existing browser storage, MCP tool identifiers, environment variables and SQLite data path are retained for compatibility. The setup skill is linked into `~/.codex/skills/agentnote` on this Mac for use across projects.

## Implemented feature

Website-wide feedback collection groups comments by the page route under the same browser origin. Each saved comment has a persistent, monotonic `feedbackNumber`. Deletion does not renumber existing comments or reuse their numbers. Existing saved annotations without numbers are migrated in creation order. The existing seven-day annotation retention policy remains in place.

- The toolbar has a Comments button with a website-wide count and a floating, scrollable panel. `Cmd/Ctrl + Shift + L` toggles it.
- Comments are grouped by page with expandable sections, inline editing and deletion, page navigation, marker location, Copy all and Copy page actions.
- The panel can be used while feedback mode is collapsed. Existing toolbar copy and send actions continue to use the current page's formatting and delivery behavior.
- Normal SPA pathname changes, browser history navigation and opting into hash routing restore each route's own state. Full-page navigation from the panel restores its open state and can locate the selected marker.
- Copy all produces page-grouped Markdown with stable numbers and the existing element, source and detail metadata. Copy page limits the export to the selected page. The collection copy actions retain the comments.
- Mobile layouts dock the toolbar and wrap controls, fit the comments panel inside the viewport, and enlarge its touch targets. The example website exposes the feature on smaller screens for testing.
- The optional number is persisted through MCP and SQLite, including when a note is edited or the database is reopened.

## Key files

| Area | Location |
| --- | --- |
| Toolbar integration, route lifecycle, callbacks, panel actions | `package/src/components/page-toolbar-css/index.tsx` |
| Comments panel UI and responsive styling | `package/src/components/page-toolbar-css/comments-panel/` |
| Route detection and pending route tasks | `package/src/utils/page-routing.ts` |
| Backward-compatible storage migration and number allocation | `package/src/utils/storage.ts` |
| Page and website Markdown generation | `package/src/utils/generate-output.ts` |
| Stable marker presentation | `package/src/components/page-toolbar-css/annotation-marker/` |
| MCP number persistence and tool output | `mcp/src/types.ts`, `mcp/src/server/sqlite.ts`, `mcp/src/server/mcp.ts` |
| Regression coverage | `package/src/components/page-toolbar-css/website-feedback.test.tsx`, `package/src/utils/website-feedback.test.ts`, `mcp/test/persistence.test.cjs` |

## Run locally

From the repository root with Node 22 and pnpm 10 active:

```sh
pnpm install --frozen-lockfile
pnpm --filter @exploreinsight/agentnote build
pnpm --filter @exploreinsight/agentnote-mcp build
pnpm --filter feedback-tool-example exec next dev --hostname 127.0.0.1 --port 4317
```

Open `http://127.0.0.1:4317/` and start feedback mode. The example site mounts the built AgentNote package. Its `/features` and `/mcp` routes are convenient test pages. The browser-only collection works without a running MCP server. For a disposable MCP integration test, start a separate process with the in-memory store:

```sh
AGENTATION_STORE=memory node mcp/dist/cli.js server --host 127.0.0.1 --port 4747
```

For persistent local MCP use, use the ordinary SQLite store configuration. The in-memory demo server deliberately discards its data when stopped.

## Verification and demo

```sh
pnpm --filter @exploreinsight/agentnote test
pnpm --filter @exploreinsight/agentnote-mcp test
pnpm --filter @exploreinsight/agentnote build
pnpm --filter @exploreinsight/agentnote-mcp build
pnpm --filter @exploreinsight/agentnote exec tsc --noEmit
pnpm --filter @exploreinsight/agentnote-mcp exec tsc --noEmit
pnpm --filter feedback-tool-example exec tsc --noEmit
```

Website collection regression checks passed with 347 frontend tests and 58 MCP tests on Node 22. Both package builds and TypeScript checks passed. A real Chromium browser walkthrough created four Home annotations, created number 5 on Features, edited number 1 and deleted number 2 from Features, verified grouped clipboard content, returned to Home, reloaded, and toggled the panel with the shortcut. The MCP server returned the corresponding numbers and the edited and deleted records correctly.

Responsive browser checks covered 320×568, 375×667, 390×844, 667×375, 768×900 and 1440×1000. The toolbar controls and panel stayed inside the viewport, and annotation creation, editing and clipboard copying worked at every size. The three phone-sized checks used emulated touch input and verified at least 44-pixel control targets. Physical mobile devices have not been tested.

Recorded walkthrough, screenshots and a real Copy all sample are available in the Codex visualization workspace at `/Users/chirag/.codex/visualizations/2026/12/21/01a2995e-c5b6-7a20-b986-049f6bd05236/` with names `agentation-website-feedback-demo.webm`, `agentation-demo-comments.png`, `agentation-demo-mobile.png`, and `agentation-demo-copy-all.md`. They are local review artifacts outside the Git repository.

## Remaining work and decisions

### Next UX improvement — quick browsing and annotation switching

During hands-on testing, the user confirmed that annotations are being collected across pages. The friction is the repeated need to exit annotation mode, navigate from the current page to another page (for example Home to Blog or News), and re-enter annotation mode to keep commenting. The user wants a faster workflow and control over shortcuts in Settings, potentially through a dedicated Keyboard shortcuts settings page. This is tomorrow's handoff item; discuss the interaction details with the user before implementing it.

Proposed behavior to review:

- Switch between browsing and annotation mode with a single keyboard shortcut. Normal website links and controls should work immediately in browsing mode, including while the comments panel is open.
- Keep the website-wide comment collection, stable numbers, and draft feedback available when switching modes or moving between pages. Restore the expected annotation state when the user starts annotating the next page.
- Provide a discoverable Keyboard shortcuts section in Settings with the current bindings, the ability to customize the relevant shortcuts, and a reset to the defaults. Consider conflicts with browser and host application shortcuts, typing in inputs, and accessibility.
- Let users control the quick-switch behavior without having to repeatedly open Settings or manually close and reopen the toolbar. Confirm the desired behavior for marker visibility and the comments panel during browsing.
- Test the complete Home → Blog/News → annotation flow, including keyboard toggling, normal page navigation, persisted shortcut preferences, and unchanged comment numbering and history.

Existing controls to build on are `Cmd/Ctrl + Shift + F` for toggling feedback mode and `Cmd/Ctrl + Shift + L` for toggling the comments panel. The toolbar's keyboard handler, activation state, and settings panel are in `package/src/components/page-toolbar-css/`; keep the two modes and existing public integration callbacks compatible. No shortcut changes have been implemented during this handoff update.

### Other pending work

1. User needs to review and approve the feature branch before any integration into `main`.
2. The first feature retains the existing browser-origin storage scope and optional hash-routing behavior. Simultaneous annotation creation from independent tabs, cross-origin collection sharing, cross-device synchronization, and all mobile drawing or layout gestures have not been claimed as verified.
3. Build saved prompts, element-specific prompt selection, optional skills, and any further comment-mode improvements individually after discussing the approach with the user.
4. Voice-based point-and-speak feedback, Skydive, Freefall, DexType, and lightweight model options are future exploration.
5. The baseline dependency audit still reports 35 pre-existing advisories, including two critical findings. The Zod advisory was removed by upstream PR #229. Dependency remediation is a separate task.

The previously deferred upstream PRs are #219, #220, #222, #224 and #239. Review them before a later merge if they become relevant.

# AgentNote project handoff

Updated December 21, 2026, after the user's hands-on review.

## Repository and workflow

- Fork: [ExploreInsight/agentnote](https://github.com/ExploreInsight/agentnote)
- Upstream: [benjitaylor/agentation](https://github.com/benjitaylor/agentation)
- Local baseline: `main` at `ef18901` after integrating seven upstream PRs and a React hydration compatibility fix.
- Feature branch: `feature/website-wide-feedback`.
- Feature implementation commit: `a4dd6c4`.
- The [feature branch on the fork](https://github.com/ExploreInsight/agentnote/tree/feature/website-wide-feedback) contains the feature, responsive follow-up, AgentNote rebrand, and quick-switch settings. The user authorized pushing this branch and wants to finish testing it before merging into `main`. Ask explicitly before merging into `main`, publishing, or deploying.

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

### Implemented UX improvement — quick browsing and annotation switching

- `Cmd/Ctrl + Shift + F` switches between feedback mode and ordinary browsing. With the toolbar collapsed, markers hide and website controls work normally, while the website comments panel can remain open.
- The two global shortcuts (feedback mode and comments panel) can be customized from Settings → Keyboard shortcuts, with duplicate detection, reset to defaults and browser-origin persistence. Typing in host applications and repeated keydown events are ignored.
- New and edited annotation drafts are retained in session storage when switching to browsing mode and restored on returning to feedback mode for that route, without consuming a feedback number. A draft that cannot be stored keeps the editor open.
- Regressions cover Home → News → Home browsing and stable numbers, draft creation/editing, custom bindings, duplicate detection, host typing, key repeats and reset.
- Verification: 350 frontend tests, 58 MCP tests, both package builds, and TypeScript checks pass on Node 22. A real Chromium walkthrough on the local example confirmed Home → Blog → Home navigation, draft restoration, a persisted custom shortcut, and the settings panel within a 375 × 667 phone viewport.

### Other pending work

1. User needs to review and approve the feature branch before any integration into `main`.
2. The first feature retains the existing browser-origin storage scope and optional hash-routing behavior. Simultaneous annotation creation from independent tabs, cross-origin collection sharing, cross-device synchronization, and all mobile drawing or layout gestures have not been claimed as verified.
3. Build saved prompts, element-specific prompt selection, optional skills, and any further comment-mode improvements individually after discussing the approach with the user.
4. Voice-based point-and-speak feedback, Skydive, Freefall, DexType, and lightweight model options are future exploration.
5. The baseline dependency audit still reports 35 pre-existing advisories, including two critical findings. The Zod advisory was removed by upstream PR #229. Dependency remediation is a separate task.

The previously deferred upstream PRs are #219, #220, #222, #224 and #239. Review them before a later merge if they become relevant.

# AgentNote

AgentNote is a personal fork of [Agentation](https://github.com/benjitaylor/agentation) by Benji Taylor, with website-wide feedback collection and improvements for personal development workflows.

Click elements on your page, add notes, and collect structured feedback that helps AI coding agents find the exact code you're referring to.

## Install in your projects

From this repository, using Node 22 and pnpm 10:

```bash
pnpm install --frozen-lockfile
pnpm pack:local
```

In any React project on this Mac, install the built archive using its package manager:

```bash
pnpm add -D "$HOME/.local/share/agentnote/exploreinsight-agentnote-3.1.2.tgz"
# Or with npm:
npm install -D "$HOME/.local/share/agentnote/exploreinsight-agentnote-3.1.2.tgz"
```

The archives contain the compiled packages, including the license. After changing AgentNote, run `pnpm pack:local` again. To refresh a project's existing installation of the same version, remove the dependency and install the new archive. The scoped package is currently distributed locally.

## Usage

```tsx
import { AgentNote } from '@exploreinsight/agentnote';

function App() {
  return (
    <>
      <YourApp />
      {process.env.NODE_ENV === 'development' && <AgentNote />}
    </>
  );
}
```

The toolbar appears in the bottom-right corner. Click to activate, then click any element to annotate it.

## Connect to your agent

Copied feedback works with Claude Code, Codex, Gemini, Grok, or any AI tool.
For direct sync, register the local server with your MCP client and
connect the toolbar to its HTTP endpoint:

```tsx
<AgentNote endpoint="http://localhost:4747" />
```

Keep the agent running, add a test annotation, and ask it to read the feedback.
Install the built MCP package once and start the server through your coding agent's MCP configuration:

```bash
npm install -g "$HOME/.local/share/agentnote/exploreinsight-agentnote-mcp-1.3.2.tgz"
codex mcp add agentnote -- agentnote-mcp server
```

See the [MCP README](mcp/README.md) for more setup options.

## Features

- **Click to annotate** – Click any element with automatic selector identification
- **Text selection** – Select text to annotate specific content
- **Multi-select** – Hold Cmd/Ctrl to select elements individually, or drag to select multiple at once
- **Area selection** – Drag to annotate any region, even empty space
- **Animation pause** – Pause supported CSS animations, Web Animations, and videos to capture specific states
- **Structured output** – Copy markdown with selectors, positions, and context
- **Embedded pages** – Select elements in open shadow roots and same-origin iframes
- **Integration options** – Capture identifying attributes, choose metadata-only Copy formats, and open detected source locations through your editor integration
- **Hash routes** – Opt in to separate annotations and sessions for each hash route
- **Dark/light mode** – Toggle in settings, persists to localStorage
- **Zero dependencies** – No runtime libraries beyond the React peer dependencies

See the [package README](package/README.md) for props and integration examples.

## How it works

AgentNote captures class names, selectors, and element positions so AI agents can `grep` for the exact code you're referring to. Instead of describing "the blue button in the sidebar," you give the agent `.sidebar > button.primary` and your feedback.

## Requirements

- React 18+
- Desktop browser recommended for drawing and layout gestures. Tap annotations and the Comments panel also work on narrow viewports.

## Docs

See the local example site and [upstream documentation](https://agentation.com).

## License

© 2026 Benji Taylor

Licensed under PolyForm Shield 1.0.0

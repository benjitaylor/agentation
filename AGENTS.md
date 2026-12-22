# AgentNote

Monorepo containing:

1. **npm package** (`package/`) - See `package/AGENTS.md`
2. **Website/docs** (`package/example/`) - See `package/example/AGENTS.md`
3. **MCP server** (`mcp/`, packaged as `@exploreinsight/agentnote-mcp`)
4. **Agent skills** (`skills/`)

## What is AgentNote?

A floating toolbar for annotating web pages and collecting structured feedback for AI coding agents.

## Development

```bash
pnpm install    # Install all workspace dependencies
pnpm dev        # Run both package watch + website dev server
pnpm build      # Build package only
pnpm pack:local # Build both packages and create local install archives
```

## Important

The personal fork uses local package archives. Changes to `package/src/` affect all projects that install the updated archive.
Website changes (`package/example/`) affect the local example site.

## PR/Issue Approach

- Package size is critical - avoid bloat
- UI changes need extra scrutiny
- Plugins/extensions → encourage separate repos
- External binary files → never accept

## Annotations

Whenever the user brings up annotations, fetch all the pending annotations before doing anything else. And infer whether I am referencing any annotations.

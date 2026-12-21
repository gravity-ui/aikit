# Migrating Markdown rendering from v3 to v4

In the v4 preview, choose a renderer once above the chat. The package root and chat
component entry points no longer load Diplodoc. This changes browser bundles, including
lazy chunks. The npm dependency and peer installation requirements stay the same.

## Keep the v3 rendering behavior

```tsx
import {ChatContainer} from '@gravity-ui/aikit';
import {DiplodocProvider} from '@gravity-ui/aikit/markdown/diplodoc';

<DiplodocProvider>
  <ChatContainer {...chatProps} />
</DiplodocProvider>;
```

This adapter handles YFM, incomplete Markdown, MDX and Mermaid. Existing message
options still apply. If the application already loads the YFM scripts, replace
`diplodocRuntime="external"` on the old provider with `runtime="external"` on
[DiplodocProvider](../src/components/atoms/MarkdownRenderer/README.md#sharing-the-diplodoc-runtime).
The application then owns initialization of the document-wide handlers.

Move standalone imports of `MarkdownRenderer`, `useMdxContext`, `MdxDataContext`,
`MarkdownRendererMdxOptions`, `MermaidOptions` and the engine-specific
`MarkdownRendererProps` from the package root to `@gravity-ui/aikit/markdown/diplodoc`.
The standalone `@gravity-ui/aikit/MarkdownRenderer` subpath also remains available.
For a provider that switches engines, pass `DiplodocRenderer` from the adapter
to the generic `MarkdownProvider` to preserve message options and context.

## Supply your own renderer

```tsx
import {ChatContainer, MarkdownProvider, type MarkdownRendererProps} from '@gravity-ui/aikit';
import {YourMarkdown} from './YourMarkdown';

function AppMarkdown({content, className, qa, extraProps, context}: MarkdownRendererProps) {
  return (
    <div {...extraProps} className={className} data-qa={qa}>
      <YourMarkdown text={content} context={context} />
    </div>
  );
}

<MarkdownProvider renderer={AppMarkdown}>
  <ChatContainer {...chatProps} />
</MarkdownProvider>;
```

Move imports from the deprecated `@gravity-ui/aikit/custom-markdown` alias to
`@gravity-ui/aikit`. The root `MarkdownRendererProps` is engine-independent.
Read message data from `context` (previously `mdxContext`, supplied by
`mdxProps.getMdxContext`). Handle `openLinksInNewTab` and
`shouldParseIncompleteMarkdown` in your renderer as appropriate. Pass any
engine-specific settings through your own component or context. Keep the renderer
component identity stable across renders.

## Verify the migration

Check an assistant reply, a Markdown user message, reasoning steps and AIStudioChat
MCP requests and responses. The nearest provider handles each of these. Custom message
renderers still take precedence. Plain user text works without a provider. The first
Markdown block rendered without one throws an error explaining how to install one.

Storybook wraps stories in `DiplodocProvider` for the standard examples. Add a nested
`MarkdownProvider` to try your own renderer. For a custom-only bundle, avoid importing
the Diplodoc adapter or standalone renderer anywhere in the client graph. The transcript
exporter still uses the `marked` lexer independently of message rendering.

## Test the packed integration

Run `npm run test:markdown-package` with Node 24, npm 11.5.1 or later and Docker.
This builds the package, installs its tarball in a temporary application and runs
three Chromium pages without Storybook. The custom renderer uses the package root
without Node fallbacks. The editor page relies on Markdown Editor 16 to load the
Transform 5 runtime. The standalone page exercises the built-in runtime, MDX and
Mermaid. The two Diplodoc pages use the browser version of `process` and empty
browser fallbacks for `fs`, `path` and `url`.

These tool versions apply to the integration fixture. The library's existing
support matrix remains in [Getting Started](./GETTING_STARTED.md).

# MarkdownRenderer

A MarkdownRenderer component for rendering Yandex Flavored Markdown (YFM) content to HTML.

## Features

- **YFM Support**: Renders Yandex Flavored Markdown content
- **Mermaid Diagrams**: Renders Mermaid code fences with theme support and readable source fallback
- **HTML Output**: Converts markdown to HTML
- **Transform Options**: Accepts custom options from the `@diplodoc/transform` package for advanced rendering control
- **MDX Support**: Optionally renders embedded MDX/JSX components via `@diplodoc/mdx-extension` (see `mdxOptions`)

## Usage

```tsx
import {MarkdownRenderer} from '@/components/atoms/MarkdownRenderer';
import type {OptionsType} from '@diplodoc/transform/lib/typings';

<MarkdownRenderer content="# Hello World\n\nThis is **bold** text." />;

const transformOptions: OptionsType = {
  // Options from @diplodoc/transform
  // See: https://github.com/diplodoc-platform/transform
};

<MarkdownRenderer content="# Hello World" transformOptions={transformOptions} />;
```

### Sharing the Diplodoc runtime

By default, the first mounted built-in renderer loads the YFM browser runtime. If the application
already imports `yfm.js` or the separate `base.js` and `_yfm-only.js` scripts, let it own the
document-wide handlers. Loading both bundles can open and immediately close a term on one click.

```tsx
import {ChatContainer, MarkdownProvider, MarkdownRenderer} from '@gravity-ui/aikit';

<MarkdownProvider renderer={MarkdownRenderer} diplodocRuntime="external">
  <ChatContainer {...chatProps} />
</MarkdownProvider>;
```

Wrap all AIKit renderers before the first render. Nested providers inherit this setting.
Switching to `external` after initialization cannot remove existing listeners. The application
supplies any required interactions, including tabs and cuts. Markdown transformation and
`transformOptions.plugins` still work in both modes.

### Mermaid diagrams

Mermaid is an optional peer dependency. Without `mermaidOptions`, fences labeled
`mermaid` remain ordinary code blocks and Mermaid is neither required nor loaded.
To enable diagrams, install `mermaid@^11.17.2` in your application and provide a
stable loader. The same option is available on `AssistantMessage`, `MessageList`,
and `ChatContainer`:

```bash
npm install mermaid@^11.17.2
```

````tsx
const mermaidOptions = {load: () => import('mermaid')};

const content = [
  'AIKit message rendering:',
  '',
  '```mermaid',
  'graph TD',
  '    ChatContainer --> ChatContent',
  '    ChatContent --> MessageList',
  '    MessageList --> AssistantMessage',
  '    AssistantMessage --> MarkdownRenderer',
  '```',
].join('\n');

<MarkdownRenderer content={content} mermaidOptions={mermaidOptions} />;
<ChatContainer messages={messages} mermaidOptions={mermaidOptions} />;
````

The application owns the import, so builds that do not use diagrams do not need to
resolve Mermaid. Keep the options outside the component or memoize them. Remove
`mermaidOptions` to disable diagrams again.

Mermaid loads lazily in the browser. Diagrams follow the nearest Gravity UI
`ThemeProvider`, including theme changes; without a provider they use the light theme.
Wide diagrams scroll horizontally inside the message to keep labels readable on narrow
and mobile screens. Other message content does not scroll with them.

During streaming, rapid updates are coalesced. Until rendering succeeds, the escaped
Mermaid source remains visible. Incomplete or invalid syntax, unsupported diagram types,
and loading failures leave that source block in place without affecting other content.
A subsequent valid update renders normally. This also works with
`shouldParseIncompleteMarkdown` enabled. Server rendering shows the source block.

Diagrams use Mermaid's strict security mode. Diagram directives cannot override the
host theme or security settings. JavaScript click callbacks are disabled. Diagram links
follow `openLinksInNewTab`, including its same-document anchor exceptions.

### MDX components

Pass `mdxOptions` to render embedded MDX/JSX tags as React components. Providing `mdxOptions`
enables MDX processing (powered by [`@diplodoc/mdx-extension`](https://www.npmjs.com/package/@diplodoc/mdx-extension)).

> **Security** — Providing `mdxOptions`, including an empty object, enables MDX that can execute JavaScript in the page. Enable it only for content your application authors and controls. Omit `mdxOptions` for user input, LLM responses, and content retrieved from external sources.

```tsx
import {MarkdownRenderer} from '@/components/atoms/MarkdownRenderer';

const Callout = ({title, children}: {title?: string; children?: React.ReactNode}) => (
  <div className="callout">
    <b>{title}</b>
    <div>{children}</div>
  </div>
);

const content = `# Notes

<Callout title="Heads up">
This block is rendered by a **React component**.
</Callout>`;

<MarkdownRenderer
  content={content}
  mdxOptions={{
    components: {Callout},
    // Optional: only treat these tags as MDX components
    tagNames: ['Callout'],
    // Optional: pass the nonce explicitly instead of discovering it from the page
    nonce: cspNonce,
  }}
/>;
```

> **Note:** When `mdxOptions` is provided, the content is transformed in a single full-content pass
> (block-level streaming caching is bypassed) because an MDX component can span multiple markdown
> blocks and its artifacts must be collected from the whole document.

Compiled MDX artifacts are executed through an inline `<script>` instead of `eval` or
`new Function`. Services with a nonce-based `script-src` Content Security Policy can pass the
nonce through `mdxOptions.nonce`; the renderer applies it to every temporary MDX script. When the
option is omitted, the renderer reuses the first non-empty nonce from a
`<script nonce="...">` in the document. If no nonce is available, the renderer preserves the
extension's legacy `new Function` execution path for backward compatibility.

### Per-message context (`mdxContext` + `useMdxContext`)

`mdxOptions.components` is a shared map, so the same component instance is reused for every message.
To pass data that is unique to a single message (its id, metadata, callbacks, etc.) into an embedded
MDX component, use `mdxContext`. The MDX portals rendered by `MarkdownRenderer` are wrapped in a
React context provider whose value is the `mdxContext` prop, and embedded components read it with the
`useMdxContext<T>()` hook. Because every message renders its own `MarkdownRenderer`, the value is
naturally scoped per message.

```tsx
import {MarkdownRenderer, useMdxContext} from '@/components/atoms/MarkdownRenderer';

type MessageMdxContext = {messageId: string; onAction: (id: string) => void};

// Read the per-message value inside an MDX component.
const ActionButton = ({label}: {label?: string}) => {
  const ctx = useMdxContext<MessageMdxContext>();
  return <button onClick={() => ctx?.onAction(ctx.messageId)}>{label}</button>;
};

<MarkdownRenderer
  content={'<ActionButton label="Run" />'}
  mdxOptions={{components: {ActionButton}}}
  mdxContext={{messageId: message.id, onAction} satisfies MessageMdxContext}
/>;
```

When rendering through `ChatContainer` / `MessageList`, supply a `getMdxContext(message)` resolver
instead of a static value. It is called with the concrete message and its return value becomes the
`mdxContext` for that message's `MarkdownRenderer`:

```tsx
<ChatContainer
  messages={messages}
  mdxProps={{
    mdxOptions: {components: {ActionButton}},
    getMdxContext: (message) => ({messageId: message.id, onAction}),
  }}
/>
```

## Props

| Prop                            | Type                         | Required | Default | Description                                                                                                                                                                                                             |
| ------------------------------- | ---------------------------- | -------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `content`                       | `string`                     | Yes      | -       | YFM markdown content to render                                                                                                                                                                                          |
| `className`                     | `string`                     | -        | -       | Additional CSS class                                                                                                                                                                                                    |
| `qa`                            | `string`                     | -        | -       | QA/test identifier                                                                                                                                                                                                      |
| `transformOptions`              | `OptionsType`                | -        | -       | Options from [@diplodoc/transform](https://github.com/diplodoc-platform/transform) package                                                                                                                              |
| `mermaidOptions`                | `MermaidOptions`             | -        | -       | Opt-in Mermaid loader; requires the optional `mermaid` peer dependency                                                                                                                                                  |
| `shouldParseIncompleteMarkdown` | `boolean`                    | -        | `false` | Fix up unterminated markdown blocks (e.g. during streaming) before rendering                                                                                                                                            |
| `openLinksInNewTab`             | `boolean`                    | -        | `false` | Open rendered markdown links in a new tab, except hash-only links (`#local`) and relative same-document anchors with matching path and query. Adds `target="_blank"` and `rel="noopener noreferrer"` to matching links. |
| `mdxOptions`                    | `MarkdownRendererMdxOptions` | -        | -       | Enables MDX rendering via [`@diplodoc/mdx-extension`](https://www.npmjs.com/package/@diplodoc/mdx-extension). When provided, embedded MDX/JSX tags are replaced with the supplied React components. See fields below.   |
| `mdxContext`                    | `unknown`                    | -        | -       | Arbitrary value exposed to the MDX components (rendered via `mdxOptions`) through a React context. Read it inside those components with `useMdxContext<T>()`. Scoped per `MarkdownRenderer` instance, i.e. per message. |

### `mdxOptions` fields

| Field        | Type            | Required | Default | Description                                                                                                       |
| ------------ | --------------- | -------- | ------- | ----------------------------------------------------------------------------------------------------------------- |
| `components` | `MDXComponents` | Yes      | -       | Map of tag name → React component used to render embedded MDX/JSX in the content (e.g. `{Callout, StatusBadge}`). |
| `tagNames`   | `string[]`      | -        | -       | Restricts which tags are processed as MDX components. When omitted, the extension's default detection is used.    |
| `nonce`      | `string`        | -        | -       | CSP nonce applied to temporary inline scripts. When omitted, it is discovered from an existing script.            |

## Styling

The component uses CSS variables for theming:

| Variable                                           | Default | Description                                                                                                                                               |
| -------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--g-color-text-primary`                           | —       | Text color (via YFM theme)                                                                                                                                |
| `--g-aikit-markdown-renderer-table-cell-max-width` | `240px` | Max width of table body cells before text wraps                                                                                                           |
| `--g-aikit-scroll-overscroll-behavior`             | `auto`  | Horizontal overscroll behavior of table and diagram containers; `contain` stops a scroll gesture from chaining to the page once the table reaches its end |

The component also imports CSS from the [`@diplodoc/transform`](https://github.com/diplodoc-platform/transform) package. Additional CSS variables are provided by that package.

**Markdown tables**: a markdown-it plugin (via `@diplodoc/transform`) wraps each `<table>` in `__table-wrap` with `overflow-x: auto` so only the table scrolls horizontally when the table is wider than the message. Long words and inline `` `code` `` in cells wrap within `--g-aikit-markdown-renderer-table-cell-max-width`. `min-width: 100%` stretches narrow tables; `width: max-content` sizes columns to content.

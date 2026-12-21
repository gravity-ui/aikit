# Quick Start

This guide walks you through installing `@gravity-ui/aikit` and rendering your first chat.

AIKit 3 requires UIKit 8.0.0+ within v8, React/React DOM 18 or 19, and Node.js 20.19+ within v20 or 22.12+. Upgrading an existing application? Follow the [v3 migration guide](./migration-to-v3.md).

## Installation

```bash
npm install @gravity-ui/aikit@3 @gravity-ui/uikit@^8.0.0 \
  @gravity-ui/icons@^2.16.0 @gravity-ui/i18n@^1.8.0 \
  @diplodoc/transform@^4.63.3 highlight.js@^11.11.1 react@19 react-dom@19
```

For an application on UIKit 7, use AIKit 2:

```bash
npm install @gravity-ui/aikit@2 @gravity-ui/uikit@^7.25.0 \
  @gravity-ui/icons@^2.16.0 @gravity-ui/i18n@^1.8.0 \
  @diplodoc/transform@^4.63.3 highlight.js@^11.11.1 react@18 react-dom@18
```

Both majors support React 18 and 19. Keep your existing matching React and React DOM versions if they are already installed. Install `mermaid@^11.17.2` when you enable [Mermaid diagrams](../src/components/atoms/MarkdownRenderer/README.md#mermaid-diagrams).

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) if `Module not found` errors appear after install.

## Theme CSS

Import UIKit styles and AIKit’s common CSS once at the application root. Load both theme stylesheets if users can switch themes:

```typescript
import '@gravity-ui/uikit/styles/styles.css';
import '@gravity-ui/uikit/styles/fonts.css';
import '@gravity-ui/aikit/themes/common';
import '@gravity-ui/aikit/themes/light';
import '@gravity-ui/aikit/themes/dark';
```

Wrap the component tree in `<Provider>` from UIKit 8. For UIKit 7, use `<ThemeProvider>`. UIKit applies `.g-root_theme_light` / `.g-root_theme_dark` to the theme root. See [Theming](./THEMING.md) for runtime switching and setup for older AIKit releases.

## Next.js App Router

Import AIKit UI components from a client entry point. A Server Component such as
`app/chat/page.tsx` can render the client component and pass serializable props.

```tsx
// app/chat/ChatClient.tsx
'use client';

import {MarkdownRenderer} from '@gravity-ui/aikit/MarkdownRenderer';

export function ChatClient({content}: {content: string}) {
  return <MarkdownRenderer content={content} />;
}
```

Place the UIKit provider in a client layout wrapper and import the global styles
listed above at the application root. For `ChatContainer`, define chat state and
event handlers such as `onSendMessage` inside the client component.

## 1. Simple Chat Out of the Box

The examples below use the [v4 preview Markdown provider](./custom-markdown.md). Published v3 installs the default renderer automatically. Keep the provider above all chat examples.

The fastest path is the `ChatContainer` page component:

```tsx
import {useState} from 'react';
import {ChatContainer} from '@gravity-ui/aikit';
import {DiplodocProvider} from '@gravity-ui/aikit/markdown/diplodoc';
import type {ChatType, TChatMessage, TSubmitData} from '@gravity-ui/aikit';

function App() {
  const [chats, setChats] = useState<ChatType[]>([]);
  const [activeChat, setActiveChat] = useState<ChatType | null>(null);
  const [messages, setMessages] = useState<TChatMessage[]>([]);

  const handleSendMessage = async (data: TSubmitData) => {
    // Append the user message immediately
    setMessages((prev) => [...prev, {role: 'user', content: data.content}]);

    // Call your backend, then append the assistant message
    const response = await fetch('/api/chat', {
      method: 'POST',
      body: JSON.stringify({message: data.content}),
    });
    const assistant = await response.json();
    setMessages((prev) => [...prev, {role: 'assistant', content: assistant.content}]);
  };

  return (
    <DiplodocProvider>
      <ChatContainer
        chats={chats}
        activeChat={activeChat}
        messages={messages}
        onSendMessage={handleSendMessage}
        onSelectChat={setActiveChat}
        onCreateChat={() => {
          /* create chat */
        }}
        onDeleteChat={async (chat) => {
          /* delete chat */
        }}
      />
    </DiplodocProvider>
  );
}
```

## 2. Composing from Organisms

For more control, compose `Header`, `MessageList`, and `PromptInput` directly:

```tsx
import {Header, MessageList, PromptInput} from '@gravity-ui/aikit';

function CustomChat() {
  return (
    <div className="custom-chat">
      <Header
        title="AI Assistant"
        onNewChat={() => {
          /* ... */
        }}
      />
      <MessageList messages={messages} status="ready" />
      <PromptInput onSubmit={handleSend} placeholder="Enter message…" />
    </div>
  );
}
```

Each organism has its own README in `src/components/organisms/<Name>/README.md` with the full props table.

## 3. Hooks

AIKit exports a small set of hooks for advanced composition (date formatting, smart scrolling, tool-message state, file-upload store, etc.). See [HOOKS.md](./HOOKS.md) for the catalog and signatures.

## Working with Message Types

Messages are typed by `role` (`'user'` | `'assistant'` | `'system'`). Assistant content supports multi-part rendering — a string, a single `TMessageContent` object, or an array of parts.

### Built-in content types

| Type       | Description                       |
| ---------- | --------------------------------- |
| `text`     | Plain text or markdown            |
| `thinking` | AI thinking process (collapsible) |
| `tool`     | Tool execution with status        |

```tsx
import type {TAssistantMessage} from '@gravity-ui/aikit';

const message: TAssistantMessage = {
  role: 'assistant',
  timestamp: new Date().toISOString(),
  content: [
    {type: 'text', data: {text: 'Let me think…'}},
    {type: 'thinking', data: {content: 'Analyzing the request', status: 'thinking'}},
    {type: 'text', data: {text: 'Here is the answer.'}},
  ],
};
```

### Custom message content types

Register a custom renderer with `MessageRendererRegistry`:

```tsx
import {
  createMessageRendererRegistry,
  registerMessageRenderer,
  type MessageRendererRegistry,
} from '@gravity-ui/aikit';

type ChartMessageContent = {
  type: 'chart';
  data: {points: number[]};
};

const renderers: MessageRendererRegistry = createMessageRendererRegistry();
registerMessageRenderer<ChartMessageContent>(renderers, 'chart', {
  render: ({content}) => <Chart points={content.data.points} />,
});

<MessageList messages={messages} messageRendererRegistry={renderers} />;
```

See [src/components/organisms/MessageList/README.md](../src/components/organisms/MessageList/README.md) for the full registry API.

## Theming

Theme switching is done via Gravity UI's `<Provider>` (applies `.g-root_theme_light` / `.g-root_theme_dark` to the theme root). AIKit ships per-theme CSS files; import them at the application root.

CSS variables follow the `--g-aikit-*` convention and are documented in [THEMING.md](./THEMING.md).

## Streaming Responses

Stream tokens by mutating an in-flight assistant message with `status: 'streaming'` on `MessageList`:

```tsx
const handleSendMessage = async (data: TSubmitData) => {
  setMessages((prev) => [...prev, {role: 'user', content: data.content}]);

  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    body: JSON.stringify({message: data.content}),
  });
  const reader = response.body!.getReader();
  let accumulated = '';

  // Insert a placeholder assistant message
  setMessages((prev) => [...prev, {role: 'assistant', content: ''}]);

  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    accumulated += new TextDecoder().decode(value);
    setMessages((prev) => {
      const next = [...prev];
      next[next.length - 1] = {role: 'assistant', content: accumulated};
      return next;
    });
  }
};
```

For an end-to-end working example with OpenAI on the server side, see [EXAMPLES.md](./EXAMPLES.md).

## Server-Side: OpenAI Adapter

A server-side helper (`@gravity-ui/aikit/server/openai`) wraps the OpenAI Responses API:

```typescript
const service = new OpenAIService({
  /* config */
});

const stream = await service.createResponseStream({input: 'Hello world'});
stream.start();
stream.onEventChunk(console.log); // typed event chunks
stream.onBufferChunk(console.log); // raw chunks (e.g. to forward over HTTP)
stream.abort(); // cancel
```

`openai` and `semver` are listed as `optionalDependencies` — install them only if you use the server adapter.

## Next Steps

- Component catalog: [COMPONENTS.md](./COMPONENTS.md)
- Theming and CSS variables: [THEMING.md](./THEMING.md)
- Hooks reference: [HOOKS.md](./HOOKS.md)
- Real-world examples: [EXAMPLES.md](./EXAMPLES.md)
- Architecture deep dive: [ARCHITECTURE.md](./ARCHITECTURE.md)
- AI agent integration in your project: [AI_AGENTS.md](./AI_AGENTS.md)

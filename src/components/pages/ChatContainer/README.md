# ChatContainer

A fully assembled chat component - the main exportable component of the library that integrates Header, ChatContent, and History.

## Features

- **Complete Integration**: Seamlessly combines Header, ChatContent, and History components
- **State Management**: Handles chat switching, message display, and history management
- **Flexible Configuration**: Extensive props API for customizing all aspects of the chat
- **I18n Support**: Built-in internationalization with customizable text labels
- **Welcome Screen**: Configurable empty state with suggestions
- **Streaming Support**: Built-in support for streaming responses
- **Chat History**: Integrated popup-based chat history with search and grouping
- **Input Autofocus**: Opt-in autofocus for the prompt input when a new chat is opened or a chat is selected from history
- **Mascot Lifecycle**: Optional welcome/chat slots with derived reveal, thinking, done, error, stopped, reading, sleeping, and idle states

## Screen navigation

`ChatContainer` owns a small screen controller with no routing dependency. The built-in `chat` screen contains both welcome and conversation states and keeps its prompt input mounted while a secondary screen is open. Sending the first message changes the chat content without creating a navigation entry.

```tsx
<ChatContainer
  messages={messages}
  onSendMessage={sendMessage}
  screens={[
    {
      id: 'help',
      title: 'Help',
      enabled: canShowHelp,
      menu: {label: 'Help'},
      render: () => <HelpContent />,
      footer: ({back}) => <Button onClick={back}>Back to chat</Button>,
    },
  ]}
/>
```

The header menu entry is optional. For external entry points or application routing, control the selection with `activeScreen` and `onScreenChange`:

```tsx
const [activeScreen, setActiveScreen] = useState('chat');

<ChatContainer
  messages={messages}
  onSendMessage={sendMessage}
  screens={screens}
  activeScreen={activeScreen}
  onScreenChange={setActiveScreen}
/>;
```

| Prop                      | Type                              | Required | Default      | Description                                                                     |
| ------------------------- | --------------------------------- | -------- | ------------ | ------------------------------------------------------------------------------- |
| `screens`                 | `readonly ChatScreenDefinition[]` | -        | `[]`         | Secondary screens; IDs must be unique and `chat` is reserved                    |
| `activeScreen`            | `string`                          | -        | Uncontrolled | Consumer-owned selection; pair with `onScreenChange` to accept requests         |
| `defaultActiveScreen`     | `string`                          | -        | `'chat'`     | Initial uncontrolled selection                                                  |
| `onScreenChange`          | `(id, details) => void`           | -        | -            | Accepted request in controlled mode; committed change in uncontrolled mode      |
| `onScreenNavigationError` | `(error: unknown) => void`        | -        | -            | Reports a rejected asynchronous leave check; the current screen remains visible |

A `ChatScreenDefinition` contains `id`, `title`, and `render(context)`, plus optional `enabled`, `menu`, `footer(context)`, and `beforeLeave(intent)`. Render callbacks return React nodes; render a component inside them when hooks are needed. Form state shared by content, footer, and the leave check belongs to their common owner. Secondary content unmounts on exit; consumer-owned state persists until the consumer clears it.

The render context exposes `open(id)`, `back()`, `requestClose()`, and `pending`. Back always returns to `chat`; opening a secondary screen replaces the current secondary screen without building a stack. `beforeLeave` receives `{action: 'open' | 'back' | 'close', nextScreen?: string}`. Returning false or rejecting keeps the current screen; while it is pending, repeated controller requests are ignored. Returning true permits the action. Close invokes the existing `onClose` callback and does not reset the chat.

`onScreenChange` receives `{previousScreen, reason}`. `open` means explicit navigation to another screen, `back` means a voluntary return to chat, and `unavailable` means forced fallback because the selected screen is disabled, removed, or unknown. An unavailable controlled selection renders chat immediately and requests reconciliation once per invalid-selection episode. Forced fallback bypasses leave checks and never saves a form automatically.

External assignments to `activeScreen` are authoritative and bypass leave checks; consumers must handle any required confirmation first. Valid external assignments do not echo `onScreenChange`. This is also useful after successful Save or explicit Cancel, when the consumer has already resolved the draft. A normal container unmount still destroys local UI state.

Welcome, conversation, and secondary screens share header/content/footer layout. Chat input and disclaimer are hidden on secondary screens; their own footer actions remain visible. Screen changes preserve the chat draft, command selections, and mounted message UI, suspend visibility-sensitive scroll effects, close built-in transient surfaces, and update chat activity visibility. Consumers must manage portals created by their custom content themselves. Streaming and persistence remain with the consumer or adapter.

See the [architecture and extension notes](../../../../docs/CHAT_SCREEN_NAVIGATION.md). If requirements grow to nested stacks, multiple instances of one screen, animated transitions, or swipe-back gestures, evaluate [Stackflow](https://github.com/daangn/stackflow) before extending the custom controller into a general-purpose navigator.

## Usage

```tsx
import {ChatContainer} from '@gravity-ui/aikit';
import type {ChatType, TMessage, TSubmitData} from '@gravity-ui/aikit';

// Basic usage
<ChatContainer
  messages={messages}
  onSendMessage={async (data) => {
    await handleSendMessage(data.content);
  }}
/>

// With chat history
<ChatContainer
  chats={chats}
  activeChat={activeChat}
  messages={messages}
  onSendMessage={handleSendMessage}
  onSelectChat={handleSelectChat}
  onCreateChat={handleCreateChat}
  onDeleteChat={handleDeleteChat}
/>

// With welcome screen and suggestions
<ChatContainer
  messages={[]}
  onSendMessage={handleSendMessage}
  welcomeConfig={{
    title: "Welcome to AI Assistant",
    description: "How can I help you today?",
    suggestions: [
      {id: '1', title: 'Explain quantum computing'},
      {id: '2', title: 'Write a poem about nature'},
      {id: '3', title: 'Help me debug my code'},
    ],
  }}
/>

// With suggestions using custom button styling
<ChatContainer
  messages={[]}
  onSendMessage={handleSendMessage}
  welcomeConfig={{
    title: "Welcome to AI Assistant",
    suggestions: [
      {
        id: '1',
        title: 'Explain quantum computing',
        view: 'outlined',
        icon: 'right',
      },
    ],
  }}
/>

// With text wrapping enabled for long suggestions
<ChatContainer
  messages={[]}
  onSendMessage={handleSendMessage}
  welcomeConfig={{
    title: "Welcome to AI Assistant",
    suggestions: [
      {id: '1', title: 'Can you explain quantum computing in simple terms with examples?'},
      {id: '2', title: 'Write a creative poem about nature and seasons'},
    ],
    wrapText: true,
  }}
/>

// With custom React elements for title and description
<ChatContainer
  messages={[]}
  onSendMessage={handleSendMessage}
  welcomeConfig={{
    title: (
      <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
        <YourCustomIcon />
        <span>Welcome to AI Assistant</span>
      </div>
    ),
    description: (
      <div>
        <p>Get started by selecting a suggestion below or typing your own message.</p>
        <strong>Available 24/7</strong>
      </div>
    ),
    suggestions: [{id: '1', title: 'Get started'}],
  }}
/>

// With welcome screen and custom alignment
<ChatContainer
  messages={[]}
  onSendMessage={handleSendMessage}
  welcomeConfig={{
    title: "Welcome to AI Assistant",
    description: "How can I help you today?",
    suggestions: [
      {id: '1', title: 'Explain quantum computing'},
    ],
    alignment: {
      image: 'center',
      title: 'center',
      description: 'center',
    },
  }}
/>

// With vertical list layout for suggestions
<ChatContainer
  messages={[]}
  onSendMessage={handleSendMessage}
  welcomeConfig={{
    title: "Welcome to AI Assistant",
    description: "Choose an option below:",
    suggestions: [
      {id: '1', title: 'Explain quantum computing'},
      {id: '2', title: 'Write a poem about nature'},
      {id: '3', title: 'Help me debug my code'},
    ],
    layout: 'list',
  }}
/>

// Full configuration with streaming and error handling
<ChatContainer
  chats={chats}
  activeChat={activeChat}
  messages={messages}
  onSendMessage={handleSendMessage}
  onCancel={handleCancel}
  onSelectChat={handleSelectChat}
  onCreateChat={handleCreateChat}
  onDeleteChat={handleDeleteChat}
  onFold={handleFolding}
  onClose={handleClose}
  status="streaming"
  error={error}
  showHistory={true}
  showNewChat={true}
  showFolding={false}
  showClose={false}
  texts={{
    headerTitle: "My AI Assistant",
    emptyStateTitle: "Start Chatting",
    emptyStateDescription: "Ask me anything!",
    promptPlaceholder: "Type your question...",
  }}
/>

// With message actions on hover
<ChatContainer
  messages={messages}
  onSendMessage={handleSendMessage}
  showActionsOnHover={true}
/>

// With default message actions and custom loader statuses
<ChatContainer
  messages={messages}
  onSendMessage={handleSendMessage}
  messageListConfig={{
    userActions: [
      {
        type: 'copy',
        onClick: (message) => handleCopy(message.content),
        icon: CopyIcon,
      },
      {
        type: 'edit',
        onClick: (message) => handleEdit(message),
        icon: EditIcon,
      },
    ],
    assistantActions: [
      {
        type: 'copy',
        onClick: (message) => handleCopy(message.content),
        icon: CopyIcon,
      },
      {
        type: 'like',
        onClick: (message) => handleLike(message.id),
        icon: LikeIcon,
      },
      {
        type: 'dislike',
        onClick: (message) => handleDislike(message.id),
        icon: DislikeIcon,
      },
    ],
    loaderStatuses: ['submitted', 'streaming'],
  }}
/>

// With component props overrides
<ChatContainer
  messages={messages}
  onSendMessage={handleSendMessage}
  headerProps={{
    icon: <CustomIcon />,
    titlePosition: 'center',
  }}
  promptInputProps={{
    view: 'full',
    maxLength: 1000,
  }}
  disclaimerProps={{
    className: 'custom-disclaimer',
    text: 'Custom disclaimer text',
    variant: 'caption-2',
  }}
  historyProps={{
    groupBy: 'date',
    searchable: true,
  }}
/>

// With custom section classes
<ChatContainer
  messages={messages}
  onSendMessage={handleSendMessage}
  className="custom-chat"
  headerClassName="custom-header"
  contentClassName="custom-content"
  footerClassName="custom-footer"
/>

// Hide header title when chat is empty
<ChatContainer
  messages={messages}
  onSendMessage={handleSendMessage}
  hideTitleOnEmptyChat={true}
  headerProps={{
    title: "My Chat Assistant",
  }}
/>
```

## Mascot support

Enable the built-in Gravity UI mascot with `showMascot`. Its animated SVG renders on the welcome screen and in the conversation.
The mascot is disabled by default. Its SVG renderer loads on demand when a built-in
mascot first appears; a placeholder preserves the mascot's size while it loads.

```tsx
<ChatContainer messages={messages} onSendMessage={handleSend} showMascot />
```

Choose a preset with `mascotConfig.builtIn.role`. The available roles are
`assistant` (pair, default), `developer` (brackets), `analyst` (tiles),
`monitoring` (loader), `researcher` (fan), and `orchestrator` (segments).
Each chat can select its own preset. Use `shape` to replace the preset's shape,
`colors` to override individual palette entries, and `blur` to choose between
`none` (default), `uniform`, and `progressive`.

```tsx
<ChatContainer
  messages={messages}
  onSendMessage={handleSend}
  showMascot
  mascotConfig={{
    builtIn: {role: 'developer', shape: 'fan', blur: 'uniform', colors: {bodyCenter: '#D6FFF4'}},
  }}
/>
```

The existing `mascotConfig` API continues to work without `showMascot`. When both are supplied,
custom SVGs or React nodes override the built-in mascot per surface and state:

```tsx
<ChatContainer
  messages={messages}
  onSendMessage={handleSend}
  showMascot
  mascotConfig={{
    mascots: {
      hero: {idle: <YourWelcomeSvg />},
      chat: {thinking: <YourThinkingSvg />},
    },
  }}
/>
```

With `showMascot`, the order is built-in SVGs → `defaultMascots` → `mascots`.
Unspecified states use the built-in SVG. Without `showMascot`, missing custom states
continue to fall back to the custom `idle` node on the same surface.
`renderMascot` takes precedence over all collections, and `assets` / `defaultAssets`
are still passed to that renderer. `showOnWelcome: false` and `showInChat: false` hide
the corresponding surface, including the built-in mascot.

`ChatContainer` derives states from chat status, prompt activity and cancel events. Use
`stateOverride` for states that aikit cannot infer, such as `listening` and `speaking`. An override
cancels the active one-shot animation; removing it recomputes the state from current inputs.

AIKit owns placement: hero mascots are centered in the welcome area; chat mascots are rendered once
as the final scrollable list row and aligned left. The built-in mascot uses a stable 8rem square on the welcome screen and a 4rem square in chat.
Custom elements or animations control their own dimensions. Use `defaultMascots` for a product-wide set and `mascots` for per-container overrides.
`renderMascot` remains available for advanced asset-driven rendering and takes precedence over the
collection.

One-shot defaults are `reveal: 480ms`, `done: 600ms`, `error: 820ms`, and `stopped: 320ms`.
Sleeping starts after 60 seconds of ready-state inactivity and can be configured or disabled with
`sleepDelayMs`. Decorative renderers should use `aria-hidden`; meaningful mascot status should have
an appropriate accessible label.

## QA (test identifiers)

Use the `qa` prop to set `data-qa` attributes for automated tests.

| Form                                 | Behavior                                                                                                                                                                      |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `qa="my-chat"`                       | Sets **only** the root container `data-qa` (same as before). Child components keep their default test ids (`submit-button-full`, `message-list`, `header-action-newChat`, …). |
| `qa={{ prefix: 'chat' }}`            | Opt-in: applies `${prefix}-${slot}` to major slots (root uses `prefix` if `root` is omitted).                                                                                 |
| `qa={{ root: '…', header: '…', … }}` | Explicit per-slot values. Each key wins over `prefix`.                                                                                                                        |

Explicit keys (all optional) on `ChatContainerQa`: `prefix`, `root`, `header`, `headerNewChat`, `headerHistory`, `headerFolding`, `headerClose`, `headerMenuButton`, `content`, `emptyState`, `messageList`, `actionPopup`, `promptInput`, `promptInputHeader`, `promptInputBody`, `promptInputFooter`, `submitButton`, `disclaimer`, `history`.

When `prefix` is set and `headerProps.menuItems` is non-empty, each menu item gets `data-qa="${prefix}-header-menu-item-${id}"` unless overridden via `headerProps.menuItemQa`.

Nested `*Props.qa` (e.g. `promptInputProps.qa`, `messageListConfig.qa`) still work; values from the top-level `qa` object take precedence when both are set.

```tsx
// Root only (backward compatible)
<ChatContainer qa="my-chat" messages={messages} onSendMessage={handleSendMessage} />

// Prefix all major slots
<ChatContainer
  qa={{ prefix: 'chat' }}
  messages={messages}
  onSendMessage={handleSendMessage}
/>

// Fine-grained
<ChatContainer
  qa={{
    root: 'chat',
    messageList: 'chat-messages',
    submitButton: 'chat-send',
    history: 'chat-history',
  }}
  messages={messages}
  onSendMessage={handleSendMessage}
/>
```

## Texts (copy overrides)

Use the `texts` prop with type `ChatContainerTexts` for a **flat** API over user-visible strings that `ChatContainer` wires into its subtree.

**`texts.*` always wins** when set. After that, each area uses the fallback order in the table below (then built-in `i18n()` defaults where applicable):

| Area                                                    | Order after `texts.*`                                       |
| ------------------------------------------------------- | ----------------------------------------------------------- |
| Header title                                            | `headerProps.title` → active chat name → default `i18n()`   |
| Header action tooltips                                  | `headerProps.actionTooltipTexts` → Header built-in `i18n()` |
| Header menu tooltip                                     | `headerProps.menuButtonTooltip` → Header built-in `i18n()`  |
| Empty / welcome copy                                    | `welcomeConfig` → `emptyContainerProps` → default `i18n()`  |
| Prompt placeholder / submit tooltips / cancelable label | `promptInputProps.*` → PromptInput defaults                 |
| Prompt suggestions title (above input chips)            | `promptInputProps.suggestionsProps.suggestTitle`            |
| Message list error text                                 | `messageListConfig.errorMessage` or `error.message`         |
| Disclaimer                                              | `disclaimerProps.text` → default `i18n()`                   |
| History empty / filtered / search placeholder           | `historyProps` → HistoryList built-in `i18n()`              |

| Key                               | Description                                                                      |
| --------------------------------- | -------------------------------------------------------------------------------- |
| `headerTitle`                     | Header title (before `headerProps.title` / active chat name)                     |
| `headerNewChatTooltip`            | Tooltip on the new-chat header action                                            |
| `headerHistoryTooltip`            | Tooltip on the history header action                                             |
| `headerCloseTooltip`              | Tooltip on the close header action                                               |
| `headerFoldingCollapsedTooltip`   | Tooltip when folding is collapsed (expand)                                       |
| `headerFoldingOpenedTooltip`      | Tooltip when folding is opened (collapse)                                        |
| `headerMenuTooltip`               | Tooltip on the header menu (`...`) button                                        |
| `emptyStateTitle`                 | Welcome / empty state title (`ReactNode`)                                        |
| `emptyStateDescription`           | Welcome description (`ReactNode`)                                                |
| `emptyStateSuggestionsTitle`      | Title above suggestions (`ReactNode`)                                            |
| `emptyStateShowMoreText`          | "Show more" button label                                                         |
| `promptPlaceholder`               | Prompt textarea placeholder                                                      |
| `promptSuggestTitle`              | Title above PromptInput inline suggestions (`promptInputProps.suggestionsProps`) |
| `submitSendTooltip`               | Submit button tooltip (ready / send)                                             |
| `submitCancelTooltip`             | Submit button tooltip (streaming / cancel)                                       |
| `submitButtonCancelableText`      | Visible label next to the stop icon in cancelable submit state                   |
| `errorText`                       | Message list error alert main text                                               |
| `historySearchPlaceholder`        | History list search/filter field placeholder                                     |
| `historyEmptyPlaceholder`         | History list when there are no chats (`ReactNode`)                               |
| `historyEmptyFilteredPlaceholder` | History list when search has no results (`ReactNode`)                            |
| `disclaimerText`                  | Disclaimer body (string; matches `DisclaimerProps.text`)                         |

```tsx
<ChatContainer
  messages={messages}
  onSendMessage={onSendMessage}
  texts={{
    headerTitle: 'My AI',
    promptPlaceholder: 'Ask anything...',
    submitSendTooltip: 'Send',
    disclaimerText: 'AI may be wrong.',
  }}
/>
```

## MDX in messages

`mdxProps.mdxOptions` enables [MDX rendering](../../atoms/MarkdownRenderer/README.md#mdx-components). Message content can then execute JavaScript in the page. Use this option only for content your application authors and controls. Leave it unset for chats that display user input, LLM responses, or content retrieved from external sources.

## Props

| Prop                        | Type                                   | Required           | Default   | Description                                                                                                                                                                   |
| --------------------------- | -------------------------------------- | ------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `messages`                  | `TMessage[]`                           | -                  | `[]`      | Array of messages in current chat                                                                                                                                             |
| `onSendMessage`             | `(data: TSubmitData) => Promise<void>` | ✓                  | -         | Callback when user sends a message                                                                                                                                            |
| `chats`                     | `ChatType[]`                           | -                  | `[]`      | Array of chats for history                                                                                                                                                    |
| `preserveDrafts`            | `boolean`                              | -                  | `false`   | Keep unsent text separately for each chat and for New chat.                                                                                                                   |
| `draftStorage`              | `ChatDraftStorageConfig`               | -                  | -         | Persist unsent text between sessions when `preserveDrafts` is enabled.                                                                                                        |
| `activeChat`                | `ChatType \| null`                     | -                  | `null`    | Currently active chat                                                                                                                                                         |
| `onSelectChat`              | `(chat: ChatType) => void`             | -                  | -         | Callback when user selects a chat from history                                                                                                                                |
| `onCreateChat`              | `() => void`                           | -                  | -         | Callback when user creates a new chat                                                                                                                                         |
| `onDeleteChat`              | `(chat: ChatType) => void`             | -                  | -         | Callback when user deletes a chat                                                                                                                                             |
| `onDeleteAllChats`          | `() => Promise<void>`                  | -                  | -         | Callback when user deletes all chats                                                                                                                                          |
| `onFold`                    | `(value: 'collapsed'                   | 'opened') => void` | -         | -                                                                                                                                                                             | Callback when user folds/unfolds the chat |
| `onClose`                   | `() => void`                           | -                  | -         | Callback when user closes the chat                                                                                                                                            |
| `onCancel`                  | `() => Promise<void>`                  | -                  | -         | Callback when user cancels streaming                                                                                                                                          |
| `status`                    | `ChatStatus`                           | -                  | `'ready'` | Chat status: `'submitted'` \| `'streaming'` \| `'ready'` \| `'error'`                                                                                                         |
| `error`                     | `Error \| null`                        | -                  | `null`    | Error state                                                                                                                                                                   |
| `onRetry`                   | `() => void`                           | -                  | -         | Callback to retry after error                                                                                                                                                 |
| `showActionsOnHover`        | `boolean`                              | -                  | `false`   | Show message actions (copy, like, edit) on hover                                                                                                                              |
| `contextItems`              | `ContextItemConfig[]`                  | -                  | `[]`      | Array of context items to display in prompt input header                                                                                                                      |
| `transformOptions`          | `OptionsType`                          | -                  | -         | Transform options for markdown rendering                                                                                                                                      |
| `mermaidOptions`            | `MermaidOptions`                       | -                  | -         | Opt-in Mermaid loader; requires the optional `mermaid` peer dependency                                                                                                        |
| `openMarkdownLinksInNewTab` | `boolean`                              | -                  | `false`   | Open markdown links rendered by default message renderers in a new tab, except hash-only and relative same-document anchors                                                   |
| `showMascot`                | `boolean`                              | -                  | `false`   | Enable the built-in Gravity mascot; custom SVGs and renderers take precedence                                                                                                 |
| `mascotConfig`              | `MascotConfig`                         | -                  | -         | Custom mascot nodes, renderer, visibility and lifecycle settings; works without `showMascot`                                                                                  |
| `messageListConfig`         | `MessageListConfig`                    | -                  | -         | Configuration for MessageList (actions, loader statuses)                                                                                                                      |
| `headerProps`               | `Partial<HeaderProps>`                 | -                  | -         | Props override for Header component                                                                                                                                           |
| `contentProps`              | `Partial<ChatContentProps>`            | -                  | -         | Props override for ChatContent component                                                                                                                                      |
| `emptyContainerProps`       | `Partial<EmptyContainerProps>`         | -                  | -         | Props override for EmptyContainer                                                                                                                                             |
| `promptInputProps`          | `Partial<PromptInputProps>`            | -                  | -         | Props override for PromptInput component                                                                                                                                      |
| `disclaimerProps`           | `Partial<DisclaimerProps>`             | -                  | -         | Props override for Disclaimer component                                                                                                                                       |
| `historyProps`              | `Partial<HistoryProps>`                | -                  | -         | Props override for History component                                                                                                                                          |
| `welcomeConfig`             | `WelcomeConfig`                        | -                  | -         | Welcome screen configuration for empty state                                                                                                                                  |
| `texts`                     | `ChatContainerTexts`                   | -                  | -         | Flat unified copy overrides (see **Texts**)                                                                                                                                   |
| `showHistory`               | `boolean`                              | -                  | `true`    | Show chat history feature                                                                                                                                                     |
| `historyLayout`             | `'popup'` or `'adaptive'`              | -                  | `'popup'` | Use an overlay or switch to a sidebar on wide desktop layouts.                                                                                                                |
| `historySidebarResize`      | `boolean` or `object`                  | -                  | `false`   | Enable [resizable history](#resizable-history) in the adaptive layout.                                                                                                        |
| `showNewChat`               | `boolean`                              | -                  | `true`    | Show new chat button                                                                                                                                                          |
| `showFolding`               | `boolean`                              | -                  | `false`   | Show folding button                                                                                                                                                           |
| `showClose`                 | `boolean`                              | -                  | `false`   | Show close button                                                                                                                                                             |
| `hideTitleOnEmptyChat`      | `boolean`                              | -                  | `false`   | Hide header title and preview when chat is empty                                                                                                                              |
| `isMobile`                  | `boolean`                              | -                  | -         | Mobile mode for the chat and all inner components; falls back to `useMobile()` from `@gravity-ui/uikit` `MobileProvider`                                                      |
| `adjustToKeyboard`          | `boolean`                              | -                  | `true`    | In mobile mode, shrink the container to the visible viewport while the on-screen keyboard is open                                                                             |
| `floatingHeader`            | `boolean`                              | -                  | `false`   | Render the header above the content instead of stacking it, so the content scrolls underneath; the content offset is on the consumer, see [Floating header](#floating-header) |
| `className`                 | `string`                               | -                  | -         | Additional CSS class                                                                                                                                                          |
| `headerClassName`           | `string`                               | -                  | -         | Additional CSS class for header section                                                                                                                                       |
| `contentClassName`          | `string`                               | -                  | -         | Additional CSS class for content section                                                                                                                                      |
| `footerClassName`           | `string`                               | -                  | -         | Additional CSS class for footer section                                                                                                                                       |
| `qa`                        | `string \| ChatContainerQa`            | -                  | -         | QA/test identifiers: string = root only; object = map or `prefix` (see **QA**)                                                                                                |
| `chatActivity`              | `ChatContainerProps['chatActivity']`   | -                  | -         | Shared activity and visibility of the response actually rendered for the selected chat.                                                                                       |

## Types

### ChatContainerQa

See **QA (test identifiers)**. Exported as `ChatContainerQa` from `@gravity-ui/aikit`.

### ChatContainerTexts

See **Texts (copy overrides)**. Exported as `ChatContainerTexts` from `@gravity-ui/aikit`.

### WelcomeConfig

Configuration for the welcome screen displayed when there are no messages:

```tsx
interface WelcomeConfig {
  image?: React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
  suggestionTitle?: string;
  suggestions?: SuggestionsItem[];
  alignment?: AlignmentConfig;
  wrapText?: boolean;
  showDefaultTitle?: boolean;
  showDefaultDescription?: boolean;
  showMore?: () => void;
  showMoreText?: string;
}
```

#### WelcomeConfig Properties

- **`image`**: React element to display as welcome image/icon
- **`title`**: Welcome screen title - can be a string or custom React element
- **`description`**: Welcome screen description - can be a string or custom React element
- **`suggestionTitle`**: Title text above the suggestions section
- **`suggestions`**: Array of `SuggestionsItem` objects (see below)
- **`alignment`**: Alignment configuration for image, title, and description (see Alignment section)
- **`layout`**: Layout orientation for suggestions - `'grid'` for horizontal (default on desktop), `'list'` for vertical (default in mobile mode)
- **`wrapText`**: Enable text wrapping inside suggestion buttons instead of ellipsis (default: `false` on desktop, `true` in mobile mode)
- **`showDefaultTitle`**: Enable default title when neither `title` nor `texts.emptyStateTitle` / `emptyContainerProps.title` are provided (default: `true`)
- **`showDefaultDescription`**: Enable default description when neither `description` nor `texts.emptyStateDescription` / `emptyContainerProps.description` are provided (default: `true`)
- **`showMore`**: Callback function for "Show More" button
- **`showMoreText`**: Custom text for the "Show More" button

#### Suggestions Properties

The `suggestions` array uses the `SuggestionsItem` type. When a suggestion is clicked, its optional `onClick` callback is called before `onSendMessage` is invoked with the suggestion context.

```tsx
welcomeConfig={{
  suggestions: [{
    id: 'explain-cloud',
    title: 'Explain Yandex Cloud',
    data: {source: 'welcome-screen', category: 'getting-started'},
    onClick: (content, id, data) => {
      sendMetric('welcome_suggestion_click', {content, id, data});
    },
  }],
}}

// In onSendMessage:
onSendMessage={async ({content, suggestion}) => {
  // content — suggestion title
  // suggestion?.id — stable identifier
  // suggestion?.data — optional custom payload from the suggestion item
}}
```

**SuggestionsItem Properties:**

- **`title`** (required): The text displayed on the button and sent as message content
- **`id`** (optional): Unique identifier for the suggestion
- **`data`** (optional): Custom payload passed through to click handlers and `TSubmitData.suggestion.data`
- **`view`** (optional): Button styling - `'normal'`, `'action'`, `'outlined'`, `'flat'`, `'flat-secondary'`, `'outlined-info'`
- **`icon`** (optional): Icon position - `'left'` displays ChevronLeft, `'right'` displays ChevronRight
- **`onClick`** (optional): Additional callback called with `title`, optional `id`, and optional `data` before the default click handler

**Text Wrapping:**

By default, long suggestion text is truncated with an ellipsis. Enable `wrapText: true` in `WelcomeConfig` to allow text to wrap to multiple lines within the button.

**Examples:**

```tsx
// Simple suggestion
{
  id: '1',
  title: 'Explain quantum computing',
}

// Suggestion with custom styling and icon
{
  id: '2',
  title: 'Write a creative poem about nature',
  view: 'outlined',
  icon: 'right',
}

// Suggestion with different button view
{
  id: '3',
  title: 'Help me debug my code',
  view: 'flat-secondary',
}
```

### MessageListConfig

Configuration for MessageList component behavior (actions and loader):

```tsx
interface MessageListConfig {
  userActions?: DefaultMessageAction<TUserMessage>[];
  assistantActions?: DefaultMessageAction<TAssistantMessage>[];
  loaderStatuses?: ChatStatus[];
}
```

#### MessageListConfig Properties

- **`userActions`**: Array of default actions for user messages (optional)
- **`assistantActions`**: Array of default actions for assistant messages (optional)
- **`loaderStatuses`**: Array of chat statuses that should display the loader (default: `['submitted']`)

**Example:**

```tsx
<ChatContainer
  messages={messages}
  onSendMessage={handleSendMessage}
  messageListConfig={{
    userActions: [
      {
        type: 'copy',
        onClick: (message) => navigator.clipboard.writeText(message.content),
        icon: CopyIcon,
      },
      {
        type: 'edit',
        onClick: (message) => handleEdit(message),
        icon: EditIcon,
      },
    ],
    assistantActions: [
      {
        type: 'copy',
        onClick: (message) => navigator.clipboard.writeText(message.content),
        icon: CopyIcon,
      },
      {
        type: 'like',
        onClick: (message) => handleLike(message.id),
        icon: LikeIcon,
      },
    ],
    loaderStatuses: ['submitted', 'streaming'],
  }}
/>
```

## States

The component automatically manages different states through the `status` prop:

- **Empty State**: Displayed when there is no active chat and `messages` array is empty, shows welcome screen with suggestions
- **Chat State**: Displayed when there are messages OR when a chat is selected from history (even if messages are not yet loaded), shows message list and input
- **Submitted State** (`status='submitted'`): Shows loading indicator while waiting for response
- **Streaming State** (`status='streaming'`): Shows cancel button during response streaming
- **Ready State** (`status='ready'`): Normal state, ready for user input
- **Error State** (`status='error'`): Displays error message with retry option when combined with `error` prop

### View Logic

The component automatically determines which view to display:

1. If `activeChat` is set (a chat is selected from history), the **Chat State** is shown regardless of whether messages have been loaded yet
2. If `activeChat` is not set and `messages.length === 0`, the **Empty State** is shown
3. If `activeChat` is not set and `messages.length > 0`, the **Chat State** is shown

This ensures that selecting a chat from history immediately switches to the chat view, allowing the parent component to load messages asynchronously.

## Hiding Title on Empty Chat

The `hideTitleOnEmptyChat` prop allows you to hide the header title and preview when the chat is in empty state (no messages). This is useful for creating a cleaner welcome screen where the title appears only after starting a conversation.

**Example:**

```tsx
<ChatContainer
  messages={messages}
  onSendMessage={handleSendMessage}
  hideTitleOnEmptyChat={true}
  headerProps={{
    title: 'AI Chat Assistant',
    preview: <span>Beta</span>,
  }}
/>
```

**Behavior:**

- When `hideTitleOnEmptyChat={false}` (default): Title and preview are always visible
- When `hideTitleOnEmptyChat={true}`:
  - Empty chat (no messages): Title and preview are hidden
  - Chat with messages: Title and preview are visible

**Note:** If you explicitly set `showTitle` in `headerProps`, it takes precedence over `hideTitleOnEmptyChat`.

## Chat History Integration

History is integrated through a popup anchored to the history button in the Header:

- Click the history button to open/close the popup
- Select a chat to switch to it
- Delete individual chats with the delete action
- Search and filter chats
- Automatic grouping by date (configurable)

## Message Actions

There are two ways to provide actions for messages:

### 1. Per-Message Actions

Actions can be provided in the `actions` field of each message. These actions appear on hover (when `showActionsOnHover` is enabled) or permanently:

```tsx
const messages: TMessage[] = [
  {
    id: '1',
    role: 'user',
    content: 'Hello!',
    actions: [
      {type: 'copy', onClick: () => handleCopy('1')},
      {type: 'edit', onClick: () => handleEdit('1')},
    ],
  },
  {
    id: '2',
    role: 'assistant',
    content: 'Hi there!',
    actions: [
      {type: 'copy', onClick: () => handleCopy('2')},
      {type: 'like', onClick: () => handleLike('2')},
      {type: 'dislike', onClick: () => handleDislike('2')},
    ],
  },
];

<ChatContainer messages={messages} onSendMessage={handleSendMessage} showActionsOnHover={true} />;
```

When `showActionsOnHover` is enabled and an action opens a popup (for example, a dislike feedback form), action buttons on that message stay visible while the popup is open so users can fill the form without losing the anchor buttons. This is handled by the library; no extra configuration is required.

### 2. Default Actions (Recommended)

Use `messageListConfig` prop with `userActions` and `assistantActions` to provide default actions for all messages of that role. This is cleaner and more maintainable than adding actions to each message individually:

```tsx
<ChatContainer
  messages={messages}
  onSendMessage={handleSendMessage}
  messageListConfig={{
    userActions: [
      {
        type: 'copy',
        onClick: (message) => {
          navigator.clipboard.writeText(message.content);
        },
        icon: CopyIcon,
      },
      {
        type: 'edit',
        onClick: (message) => {
          handleEditMessage(message.id, message.content);
        },
        icon: EditIcon,
      },
    ],
    assistantActions: [
      {
        type: 'copy',
        onClick: (message) => {
          navigator.clipboard.writeText(message.content);
        },
        icon: CopyIcon,
      },
      {
        type: 'like',
        onClick: (message) => {
          handleRating(message.id, 'like');
        },
        icon: LikeIcon,
      },
      {
        type: 'dislike',
        onClick: (message) => {
          handleRating(message.id, 'dislike');
        },
        icon: DislikeIcon,
      },
    ],
  }}
/>
```

**How Default Actions Work:**

- Default actions are applied to messages that don't have their own `actions` field
- If a message has its own `actions` field, it takes precedence over default actions
- The `onClick` callback receives the entire message object as parameter
- You can access any message property (id, content, metadata, etc.) in the callback

**DefaultMessageAction Type:**

```tsx
type DefaultMessageAction<TMessage> = {
  type: string;
  onClick: (message: TMessage) => void;
  icon?: IconData;
};
```

### Available Action Types

Built-in action types with predefined icons:

- `copy` - Copy message content
- `edit` - Edit message (typically for user messages)
- `retry` - Retry sending/generating
- `like` - Like the message (typically for assistant messages)
- `dislike` - Dislike the message (typically for assistant messages)
- `delete` - Delete message

You can also provide custom actions with your own icons:

```tsx
{
  type: 'custom-action',
  onClick: () => handleCustom(),
  icon: MyCustomIcon,
}
```

## Component Props Overrides

You can override props for all integrated components:

### headerProps

Override Header component props (icon, title, actions, etc.):

```tsx
<ChatContainer
  headerProps={{
    icon: <CustomIcon />,
    titlePosition: 'center',
    additionalActions: [
      {
        buttonProps: {
          view: 'outlined',
          children: 'Settings',
          onClick: handleSettings,
        },
      },
    ],
  }}
/>
```

Header menu (`...` button) — pass `menuItems` (rendered only when the array is non-empty):

```tsx
<ChatContainer
  headerProps={{
    menuItems: [
      {
        id: 'settings',
        label: 'Settings',
        onClick: handleSettings,
      },
    ],
  }}
/>
```

### promptInputProps

Override PromptInput component props (view, maxLength, etc.):

```tsx
<ChatContainer
  promptInputProps={{
    view: 'full',
    maxLength: 2000,
    bodyProps: {
      minRows: 3,
      maxRows: 10,
    },
  }}
/>
```

#### Chat drafts

Enable `preserveDrafts` and update `activeChat` on selection. A stable `activeChat.id` identifies
each draft. Passing `null` or `undefined` selects a separate **New chat** draft. Switches work
independently of autofocus, including when the application changes `activeChat` directly.

```tsx
<ChatContainer
  {...props}
  preserveDrafts
  activeChat={activeChat}
  onSelectChat={setActiveChat}
  onCreateChat={() => setActiveChat(undefined)}
/>
```

Only unsent text is kept, including whitespace. Attachments and command selections are not
restored. `promptInputProps.initialValue` seeds the initial conversation only. Sending clears
the originating draft. A rejected send or a `false` result restores it unless it was edited
in the meantime. Successful deletion from history discards that chat's draft.

By default, drafts live in memory until you unmount the container or disable `preserveDrafts`.
Use a different React `key` when switching accounts or workspaces.

##### Persistent drafts

To restore drafts after a reload, enable `preserveDrafts` and pass `draftStorage`. Give each
account and workspace a unique, stable scope. An empty scope keeps drafts in memory.

```tsx
const scope = JSON.stringify([accountId, workspaceId]);

<ChatContainer {...props} preserveDrafts draftStorage={{scope, storage: 'localStorage'}} />;
```

The browser stores plain text on this origin. Use this option only for text that may stay on
the device. Changing scopes or disabling drafts leaves saved data in place. Clearing the
input, sending the message or deleting the chat removes its saved text. A saved draft takes
precedence over `initialValue`. Typing while a read is pending takes precedence over that read.

For server persistence, pass a stable `ChatDraftStorage` adapter. Both methods can return a
promise. `chatId` is undefined for **New chat**. Return `null` for a missing draft and delete
the record when `write` receives `null`. The application handles authentication and access.

```tsx
import type {ChatDraftStorage} from '@gravity-ui/aikit';

const storage: ChatDraftStorage = {
  read: ({scope, chatId}) => api.loadDraft(scope, chatId),
  write: ({scope, chatId}, text) =>
    text === null ? api.deleteDraft(scope, chatId) : api.saveDraft(scope, chatId, text),
};

<ChatContainer {...props} preserveDrafts draftStorage={{scope, storage}} />;
```

Writes to the same draft run in order. While one is pending, only the latest queued edit
needs to be saved. If storage is unavailable, the current session keeps working in memory.
Handle reporting and retries inside the adapter. Pending server requests may be interrupted
when the browser tab closes.

#### bodyProps autofocus options

Two opt-in flags control automatic focusing of the prompt input:

| Prop                    | Type      | Default | Description                                                  |
| ----------------------- | --------- | ------- | ------------------------------------------------------------ |
| `autoFocusOnNewChat`    | `boolean` | `true`  | Focus the input when the user clicks the new chat (+) button |
| `autoFocusOnChatSelect` | `boolean` | `true`  | Focus the input when the user selects a chat from history    |

```tsx
<ChatContainer
  promptInputProps={{
    bodyProps: {
      autoFocusOnNewChat: true,
      autoFocusOnChatSelect: true,
    },
  }}
/>
```

These flags remount and focus `PromptInput` on the corresponding action. By default the remount clears the text. With `preserveDrafts`, the destination draft is restored instead.

To keep the draft-clearing without the cursor - on a touch device the focus raises the on-screen keyboard over half the screen - leave the flags alone and pass `autoFocus: false`: an explicit value wins over the focus that comes with the remount.

```tsx
<ChatContainer
  promptInputProps={{
    bodyProps: {
      autoFocus: false,
    },
  }}
/>
```

### History layout

Set `historyLayout="adaptive"` to show the history in a left sidebar when the desktop chat
container is at least 720px wide. The sidebar starts open and takes 30% of the chat width, up to
240px. When the sidebar is open, the New chat action appears to the right of history search. When the
sidebar is collapsed, the action is in the chat header. The history button in the header hides
and reopens the sidebar, which remembers its last state when the container resizes. On smaller
desktop containers history opens in a popup, and on mobile it opens in a sheet. The default
`historyLayout="popup"` keeps the overlay at all widths. Set `showHistory={false}` to disable both.

#### Resizable history

Set `historySidebarResize` to `true` to enable the divider in the expanded adaptive sidebar.
Drag it or focus it and use Left/Right (8px steps), Home (minimum) or End (maximum).
The sidebar ranges from 216px to 480px and leaves at least 480px for the conversation.
Narrowing the container temporarily limits the width without overwriting the user's preference.

```tsx
<ChatContainer
  {...props}
  historyLayout="adaptive"
  historySidebarResize={{defaultWidth: 280, storageKey: 'assistant-history-width'}}
/>
```

With a `storageKey`, the sidebar reads the saved width before using `defaultWidth` and saves
the new width after a drag or keyboard change. Without a key, changes last until unmount.
Pass `historySidebarResize={{width, onWidthChange: setWidth}}` to control the preferred width
in pixels yourself. Controlled mode ignores localStorage. Only user actions call `onWidthChange`.

### historyProps

Override History component props (grouping, search, etc.):

```tsx
<ChatContainer
  historyProps={{
    groupBy: 'none',
    searchable: false,
    showActions: true,
  }}
/>
```

Pass `historyProps.actionRequiredChatIds` to mark chats that need user input. Derive the IDs
from pending requests across all chats. Keep each ID until its last request is answered or
cancelled. Opening a chat does not dismiss the yellow dot. It takes precedence over the spinner
and the blue unread dot in history rows, without changing the activity store or header indicator.
This works without `chatActivity`.

```tsx
<ChatContainer
  {...props}
  historyProps={{actionRequiredChatIds: pendingConfirmations.map(({chatId}) => chatId)}}
/>
```

Pass `onOpenChange` to observe when the history popup opens or closes. Your handler runs before the internal state update, so the internal popup behavior is preserved:

```tsx
<ChatContainer
  historyProps={{
    onOpenChange: (open) => {
      analytics.track('chat_history_toggle', {open});
    },
  }}
/>
```

## Welcome Screen Alignment

The welcome screen supports custom alignment for the image, title, and description elements through the `alignment` property in `welcomeConfig`:

```tsx
<ChatContainer
  messages={[]}
  onSendMessage={handleSendMessage}
  welcomeConfig={{
    image: <MyIcon />,
    title: 'Welcome!',
    description: 'Get started with AI Chat',
    // Center all elements
    alignment: {
      image: 'center',
      title: 'center',
      description: 'center',
    },
  }}
/>
```

### Alignment Options

Each element can be aligned independently:

- **`image`**: Alignment for the welcome image/icon (`'left'` | `'center'` | `'right'`)
- **`title`**: Alignment for the title text (`'left'` | `'center'` | `'right'`)
- **`description`**: Alignment for the description text (`'left'` | `'center'` | `'right'`)

Default alignment is `'left'` for all elements if not specified.

### Alignment Examples

```tsx
// Left alignment (default)
alignment: {
  image: 'left',
  title: 'left',
  description: 'left',
}

// Centered layout (recommended for hero-style welcome screens)
alignment: {
  image: 'center',
  title: 'center',
  description: 'center',
}

// Right alignment
alignment: {
  image: 'right',
  title: 'right',
  description: 'right',
}

// Mixed alignment (centered image, left-aligned text)
alignment: {
  image: 'center',
  title: 'left',
  description: 'left',
}
```

## Persistent chat alert

Set `messageListConfig.persistentAlert` to display a notice above the scrolling messages in the
active chat. To hide the notice temporarily, keep the prop and pass `null`. Removing the prop
when the scroll-to-bottom button is disabled remounts the list and can reset the reading position.

```tsx
<ChatContainer
  messages={messages}
  onSendMessage={handleSendMessage}
  messageListConfig={{persistentAlert: showNotice ? chatNotice : null}}
/>
```

## Automatic message scrolling

Set `autoScroll={false}` on `ChatContainer` to turn off automatic following in its message
list. A fresh history opens at the top, and a saved reading position is restored. The Scroll to
bottom button continues to work.

## Internationalization

Default copy comes from the ChatContainer locale JSON (`i18n('…')`). Override any visible string with the **`texts`** prop (`ChatContainerTexts`); see **Texts (copy overrides)** above.

## Streaming Example

Example with streaming API integration:

```tsx
import {useState} from 'react';
import {ChatContainer} from '@gravity-ui/aikit';
import type {ChatStatus, TMessage, TSubmitData} from '@gravity-ui/aikit';

function App() {
  const [messages, setMessages] = useState<TMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>('ready');
  const [controller, setController] = useState<AbortController | null>(null);

  const handleSendMessage = async (data: TSubmitData) => {
    // Add user message
    const userMessage: TMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: data.content,
    };
    setMessages((prev) => [...prev, userMessage]);

    // Start streaming
    setStatus('streaming');
    const abortController = new AbortController();
    setController(abortController);

    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({message: data.content}),
        signal: abortController.signal,
      });

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      let assistantMessage: TMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '',
      };

      setMessages((prev) => [...prev, assistantMessage]);

      while (true) {
        const {done, value} = await reader!.read();
        if (done) {
          break;
        }

        const chunk = decoder.decode(value);
        assistantMessage.content += chunk;

        setMessages((prev) =>
          prev.map((msg) => (msg.id === assistantMessage.id ? {...assistantMessage} : msg)),
        );
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Streaming error:', error);
      }
    } finally {
      setStatus('ready');
      setController(null);
    }
  };

  const handleCancel = async () => {
    controller?.abort();
    setStatus('ready');
  };

  return (
    <ChatContainer
      messages={messages}
      onSendMessage={handleSendMessage}
      onCancel={handleCancel}
      status={status}
    />
  );
}
```

## Styling

### Built-in mascot

The SVGs render inline, so these variables can be set on `ChatContainer` or any ancestor.
The built-in mascot is decorative and respects `prefers-reduced-motion`.

Try **pages/ChatContainer → MascotColors** to select a role, shape, palette, and blur. Explicit `builtIn.colors` override the inherited CSS variables. Send a message to see the same colors in chat.

| Variable                             | Default      | Description                            |
| ------------------------------------ | ------------ | -------------------------------------- |
| `--g-aikit-mascot-body-center-color` | Role palette | Center color of the body gradient      |
| `--g-aikit-mascot-body-edge-color`   | Role palette | Edge color of the body gradient        |
| `--g-aikit-mascot-eye-color`         | `#FFFFFF`    | Eye color                              |
| `--g-aikit-mascot-pupil-color`       | `#000000`    | Pupil color                            |
| `--g-aikit-mascot-hero-size`         | `8rem`       | Width and height of the welcome mascot |
| `--g-aikit-mascot-chat-size`         | `4rem`       | Width and height of the chat mascot    |

```css
.custom-chat {
  --g-aikit-mascot-body-center-color: #b24dff;
  --g-aikit-mascot-body-edge-color: #4cb2ff;
  --g-aikit-mascot-eye-color: #ffffff;
  --g-aikit-mascot-pupil-color: #171717;
  --g-aikit-mascot-hero-size: 144px;
  --g-aikit-mascot-chat-size: 72px;
}
```

```tsx
<ChatContainer className="custom-chat" messages={messages} onSendMessage={handleSend} showMascot />
```

For dynamic colors, set the variables on a wrapper using React styles:

```tsx
import type {CSSProperties} from 'react';

const mascotColors = {
  '--g-aikit-mascot-body-center-color': '#b24dff',
  '--g-aikit-mascot-body-edge-color': '#4cb2ff',
  '--g-aikit-mascot-eye-color': '#ffffff',
  '--g-aikit-mascot-pupil-color': '#171717',
} as CSSProperties;

<div style={mascotColors}>
  <ChatContainer messages={messages} onSendMessage={handleSend} showMascot />
</div>;
```

The component uses CSS variables for theming:

| Variable                                             | Description                                                                                                                             |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `--g-aikit-chat-container-background`                | Background color of the entire chat container                                                                                           |
| `--g-aikit-chat-container-header-background`         | Background color of the header section                                                                                                  |
| `--g-aikit-chat-container-content-background`        | Background color of the content section (general)                                                                                       |
| `--g-aikit-chat-container-content-empty-background`  | Background color of the content section in empty view                                                                                   |
| `--g-aikit-chat-container-content-chat-background`   | Background color of the content section in chat view                                                                                    |
| `--g-aikit-chat-container-footer-background`         | Background color of the footer section (general)                                                                                        |
| `--g-aikit-chat-container-footer-empty-background`   | Background color of the footer section in empty view                                                                                    |
| `--g-aikit-chat-container-footer-chat-background`    | Background color of the footer section in chat view                                                                                     |
| `--g-aikit-layout-base-padding-m`                    | Padding for header, content, and footer sections (default: 12px; 16px in mobile mode)                                                   |
| `--g-aikit-chat-container-mobile-font-size`          | Body text size inside the chat in mobile mode (default: 16px)                                                                           |
| `--g-aikit-chat-container-mobile-line-height`        | Body line height inside the chat in mobile mode (default: 24px)                                                                         |
| `--g-aikit-chat-container-mobile-body-2-font-size`   | `body-2` text size in mobile mode, mapped onto `--g-text-body-2-font-size` (default: 16px)                                              |
| `--g-aikit-chat-container-mobile-body-2-line-height` | `body-2` line height in mobile mode, mapped onto `--g-text-body-2-line-height` (default: 20px)                                          |
| `--g-aikit-scroll-overscroll-behavior`               | `overscroll-behavior` of every scroller inside the chat (default: `auto`; the mobile modifier sets `contain` for its whole subtree)     |
| `--g-aikit-prompt-input-body-textarea-max-height`    | Height cap of the prompt textarea (default: `none`); written by the component at runtime, see [On-screen keyboard](#on-screen-keyboard) |
| `--g-spacing-1`                                      | Gap between footer elements (default: 4px)                                                                                              |
| `--g-spacing-2`                                      | Gap between header elements (default: 8px)                                                                                              |
| `--g-spacing-4`                                      | Bottom padding for content section (default: 16px)                                                                                      |

Header and footer metrics, each with a `mobile-` counterpart applied in mobile mode:

| Variable                                                       | Description                                                                                                                                                |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--g-aikit-chat-container-header-height`                       | Header height (default: `auto`)                                                                                                                            |
| `--g-aikit-chat-container-header-padding`                      | Header padding (default: `var(--g-aikit-layout-base-padding-m)`)                                                                                           |
| `--g-aikit-chat-container-mobile-header-height`                | Minimum header height in mobile mode (default: `60px`)                                                                                                     |
| `--g-aikit-chat-container-mobile-header-padding`               | Header padding in mobile mode                                                                                                                              |
| `--g-aikit-chat-container-footer-padding`                      | Footer padding (default: `var(--g-aikit-layout-base-padding-m)`)                                                                                           |
| `--g-aikit-chat-container-footer-empty-padding`                | Footer padding on the welcome screen                                                                                                                       |
| `--g-aikit-chat-container-mobile-footer-padding`               | Footer padding in mobile mode                                                                                                                              |
| `--g-aikit-chat-container-mobile-footer-empty-padding`         | Welcome-screen footer padding in mobile mode                                                                                                               |
| `--g-aikit-chat-container-mobile-suggestions-max-height`       | Max height of the suggestions block above the input in mobile mode; it scrolls beyond that (default: `40vh`)                                               |
| `--g-aikit-chat-container-mobile-suggestions-title-min-height` | Floor of the suggestions title in mobile mode: it shrinks down to this height and scrolls inside itself, so the buttons keep their place (default: `48px`) |

### Floating header

With `floatingHeader` the header is taken out of the flow and the content scrolls underneath it.
The header keeps its own height, and the offset of the content is left to the consumer, because
it depends on the layout - a `padding-top` keeps the content background under the header, a
`margin-top` leaves the container background visible above it. Set an explicit header height
first: `--g-aikit-chat-container-header-height` is `auto` by default (and `auto` in a
`padding-top` resolves to `0`), in mobile mode the height comes from
`--g-aikit-chat-container-mobile-header-height` (`60px`). In mobile mode this token becomes the
fixed height of the floating header, so the header cannot grow past the offset the content uses
and cover the beginning of the conversation.

```css
.my-chat {
  --g-aikit-chat-container-header-height: 60px;
  --g-aikit-chat-container-header-background: transparent;
}

.my-chat .g-aikit-chat-container__content {
  padding-top: var(--g-aikit-chat-container-header-height);
}
```

### Mobile mode

In mobile mode (`isMobile` prop, or the uikit `MobileProvider` context) the container
rebinds its layout tokens to the mobile ones:

| Token bound on the container                         | Mobile source token                                           | Default                                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `--g-aikit-layout-base-padding-m`                    | `--g-aikit-chat-container-mobile-padding`                     | `var(--g-spacing-4)`                                                         |
| `--g-aikit-empty-container-mobile-padding`           | `--g-aikit-chat-container-mobile-empty-container-padding`     | `80px var(--g-spacing-4) 0`                                                  |
| `--g-aikit-chat-content-message-list-inline-padding` | `--g-aikit-chat-container-mobile-message-list-inline-padding` | `calc(var(--g-aikit-layout-base-padding-m) + var(--g-spacing-2))` (= `20px`) |

The empty state adds its own inline padding on top of the padding the content section
already provides, so the mobile welcome screen is inset by
`var(--g-aikit-chat-container-mobile-padding) + var(--g-spacing-4)` per side in total.
The remaining mobile values of the empty state
(`--g-aikit-empty-container-mobile-content-gap`, `--g-aikit-empty-container-mobile-welcome-gap`)
are applied by `EmptyContainer` itself and work the same way standalone.

The mobile header padding is intentionally decoupled from
`--g-aikit-chat-container-mobile-padding`: overriding the base mobile padding moves the
content and the footer, while the header keeps its own
`--g-aikit-chat-container-mobile-header-padding`.

All mobile values, including typography
(`--g-aikit-chat-container-mobile-font-size` / `--g-aikit-chat-container-mobile-line-height`),
are declared in the themes and can be overridden from `.g-root`.

Secondary text states scale to `body-2` in mobile mode on the component level:
message timestamps (`ChatDate`), the loader message, the context indicator value,
the context chip (`ContextItem`, `s` → `m` label), sent file-attachment names
(`UserMessage`) and the disclaimer.

### On-screen keyboard

Mobile browsers keep the layout viewport at full height while the keyboard is open - iOS Safari
always, Chrome and Firefox since they made `interactive-widget=resizes-visual` the default
(Chrome 108, Firefox 132). `100vh`, `100dvh` and `height: 100%` therefore all leave the bottom of
the chat - the prompt input and the disclaimer - hidden behind the keyboard. In mobile mode the
container tracks `window.visualViewport` and clamps its own height to the visible area, which
pins the prompt input right above the keyboard and lets the message list and the welcome screen
scroll inside the remaining space. The message list re-pins to the last message whenever its
viewport resizes, so auto-scroll survives the keyboard opening and closing. Pinch zoom shrinks
the visual viewport as well, so the measurement is scaled back by `visualViewport.scale` and a
zoomed page is not mistaken for an open keyboard.

`visualViewport.height` is not always the whole visible area - iOS Safari reports it short by the
height of its own bottom bar, which would shrink the chat with no keyboard open at all. While
keyboard tracking is on, the container renders a hidden zero-width probe sized with
`height: 100dvh` and compares the two readings: a shortfall below `VIEWPORT_HEIGHT_TOLERANCE`
(`100px`) is that bar and the measured height wins, anything larger is the keyboard itself and is
left alone. The correction can only raise the visible height, and in a browser without `dvh`
support the probe collapses to zero, which turns the correction off.

Which viewport the container is measured against differs between browsers: client rectangles come
back relative to the layout viewport almost everywhere and relative to the visual viewport in
Safari. The same probe tells the two apart - pinned to the top of the layout viewport, it stays at
zero in the first case and drops to minus the viewport offset in the second - so the chat reads the
answer instead of guessing it, and never adds the viewport offset twice. A reading that is neither
of the two is dropped and the limit falls back to the formula without a probe: `position: fixed`
counts from an ancestor carrying a `transform`, a `filter` or a `contain: paint`, and panels that
slide in are animated with exactly those. The container does have to
be anchored to the top of the viewport: a bottom-anchored one moves its own top as soon as the
returned limit shrinks it.

A keyboard raised by a field that lives above the chat - the search input of the history sheet, an
input in a dialog of the host application - is ignored: the chat keeps its layout instead of
reflowing behind that overlay. Only an explicit foreign focus counts as such a field. An empty
focus does not stop the tracking, because the field that raised the keyboard can be remounted
away while the keyboard is still up: sending a message does exactly that.

Set `adjustToKeyboard={false}` when the host application already handles the keyboard - for
example with `interactive-widget=resizes-content` in the viewport meta tag, which shrinks the
layout viewport itself. Such pages are left alone anyway: nothing of the layout viewport stays
under the keyboard, so there is nothing to clamp.

The host page has to pin the document rather than compensate the viewport offset on the panel
that holds the chat. Pin it: `html` and `body` both `position: fixed` with `overflow: clip`, and
their height driven by `visualViewport.height`; never write `visualViewport.offsetTop` onto the
panel. Chasing that offset loses either way, and measurably so on iOS: Safari shifts the visible
area by the keyboard height within about 90ms of the tap, so following it late leaves the panel a
keyboard height out of place, while following it immediately doubles the miss, because Safari
takes the offset back inside the same frame. With the document pinned the offset stays at zero and
there is nothing to chase; keyboard tracking is unstable without it.

While the keyboard is open, the root gets a `_keyboard-open` modifier: the welcome screen trades
its large top padding for the remaining space and gives up its suggestions, which do not fit next
to a keyboard taking more than half the screen.

| Token bound on the container                    | Keyboard source token                                              | Default                                   |
| ----------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------- |
| `--g-aikit-empty-container-mobile-padding`      | `--g-aikit-chat-container-mobile-keyboard-empty-container-padding` | `var(--g-spacing-4) var(--g-spacing-4) 0` |
| `--g-aikit-empty-container-suggestions-display` | `--g-aikit-chat-container-mobile-keyboard-suggestions-display`     | `none`                                    |

Set `--g-aikit-chat-container-mobile-keyboard-suggestions-display: flex` to keep the welcome
suggestions next to the open keyboard.

On iOS the browser scrolls the page to the focused input, which drags fixed layout along with it and makes a chat pinned to the visible viewport dive and come back. In mobile mode the chat runs a plain opacity animation on the focused textarea, which suppresses that scroll; there is no JavaScript equivalent. Its duration is `--g-aikit-chat-container-focus-guard-time` (`0.01s`) - Safari decides about the scroll at the moment of focus, so a single frame is enough - and setting it to `0s` turns the guard off.

The welcome hero follows the same idea: while the prompt input grows it eats the welcome screen from the bottom up, and as soon as the hero stops fitting the chat sets `--g-aikit-empty-container-hero-visibility: hidden` on its root. The hero keeps its box, so the measurement cannot flip between fitting and not fitting.

The prompt input stops growing at the header: the container measures what its own height leaves
between the header and the part of the footer that is not the textarea, and writes the result to
the root as `--g-aikit-prompt-input-body-textarea-max-height`. A long draft then scrolls inside
the field instead of pushing the footer out of the visible area. This value is written by the
component at runtime rather than set by the consumer, and the token stays `none` everywhere else.

`--g-aikit-chat-container-mobile-suggestions-max-height` is relative to the layout viewport,
which does not shrink with the keyboard, so the suggestions block above the input is also
shrinkable: when the clamped height leaves it less than its cap, it gives the space back to the
prompt input and scrolls inside itself instead of pushing the input out of the container.

```css
/* Example: Custom theme */
.custom-chat {
  --g-aikit-chat-container-background: #ffffff;
  --g-aikit-chat-container-header-background: #f5f5f5;
  --g-aikit-chat-container-content-background: #fafafa;
  --g-aikit-chat-container-footer-background: #f5f5f5;
  --g-aikit-layout-base-padding-m: 16px;
}
```

```css
/* Example: Different backgrounds for empty and chat views */
.custom-chat {
  --g-aikit-chat-container-content-empty-background: #f9f9f9;
  --g-aikit-chat-container-content-chat-background: #ffffff;
  --g-aikit-chat-container-footer-empty-background: #f9f9f9;
  --g-aikit-chat-container-footer-chat-background: #ffffff;
}
```

```tsx
/* Example: Inline styles */
<ChatContainer
  className="custom-chat"
  style={{
    '--g-aikit-chat-container-background': '#ffffff',
    '--g-aikit-layout-base-padding-m': '16px',
  }}
/>
```

## Implementation Details

The bundled SVG renderer loads dynamically when a built-in mascot appears.
The Gravity UI prototype SVGs are generated as React components and split by shape.
Gradient IDs are scoped to each rendered instance. Run
`npm run generate:mascot` to regenerate the SVG components and their playback durations
from the prototype engine bundled with the generator. Run `npm run generate:mascot:check`
to verify the generated files, as CI does.

The component uses the `useChatContainer` hook for state management:

- Manages chat history popup state
- Switches between empty and chat views based on message count
- Integrates History with Header through refs
- Merges i18n configuration with default texts
- Forwards all callbacks to child components
- Tracks an internal `promptInputKey` counter that triggers a `PromptInput` remount with `autoFocus` when `autoFocusOnNewChat` or `autoFocusOnChatSelect` are enabled

The component architecture follows atomic design principles:

- **Header** (Organism): Navigation and actions
- **ChatContent** (Template): Message list display area (EmptyContainer or MessageList)
- **Footer**: PromptInput and Disclaimer for user interaction
- **History** (Template): Chat history in popup
- **EmptyContainer** (Template): Welcome screen with suggestions

## Layout Structure

```
┌─────────────────────────────────┐
│          Header                 │ ← Navigation and actions
├─────────────────────────────────┤
│         ChatContent             │
│  (EmptyContainer or MessageList)│
│         (scrollable)            │
│                                 │
├─────────────────────────────────┤
│          Footer                 │ ← PromptInput + Disclaimer
│      (PromptInput)              │
│      (Disclaimer)               │
└─────────────────────────────────┘
```

The footer section contains:

- **PromptInput**: User input area with send/cancel functionality
- **Disclaimer**: Optional legal or informational text

## Compact thinking history

Set `messageListConfig={{thinkingMessageView: 'grouped'}}` to opt in to compact thinking history
without changing existing message data. Merge this property with your existing config.
Adjacent thinking parts inside one assistant message are grouped; custom thinking renderers
take precedence. See [ActivityList](../../organisms/ActivityList/README.md)
for migration and explicit cross-message grouping.

### Markdown export

Enable the header actions for copying the conversation, downloading a `.md` file,
and selecting individual messages:

```tsx
<ChatContainer
  activeChat={chat}
  messages={allMessages}
  status={status}
  onSendMessage={sendMessage}
  chatExport={{loading: isHistoryLoading, filename: 'conversation.md'}}
/>
```

| Option                          | Type                                        | Required | Default          | Description                                            |
| ------------------------------- | ------------------------------------------- | -------- | ---------------- | ------------------------------------------------------ |
| `chatExport`                    | `ChatExportConfig`                          | -        | -                | Opt in to conversation export                          |
| `chatExport.onResult`           | `(result: ChatExportResult) => void`        | -        | -                | Replace built-in export feedback                       |
| `chatExport.loading`            | `boolean`                                   | -        | `false`          | Disable export until the complete history is available |
| `chatExport.filename`           | `string`                                    | -        | `'chat.md'`      | Markdown download filename                             |
| `chatExport.roleLabels`         | `{user: string; assistant: string}`         | -        | Localized labels | Headings for exported messages                         |
| `chatExport.getContentMarkdown` | `(content, message) => string \| undefined` | -        | -                | Public Markdown for custom message content             |

Supply the **complete chronological history** in `messages`, including messages
outside the virtualized viewport. Set `loading` while fetching history, including
older pages. Export is disabled for empty conversations and while a response is
being generated. Keep `activeChat.id` stable and unique per conversation so pending
clipboard results and message selection remain scoped to the originating chat.

Markdown formatting is preserved; plain user messages are escaped. Open code fences
are closed at message boundaries, and reference links keep their own destinations. System messages, reasoning, tool calls, metadata,
and unknown content are excluded. File attachment names and HTTP(S) image links
are included; inline image data and private attachment IDs are omitted. For custom
cards, use `getContentMarkdown` to return their user-visible title, result, and link.
Do not return raw card payloads or private metadata. Built-in reasoning and tool
content never invoke this callback.

Copy and download feedback is localized in English and Russian and appears in the
bottom-right corner of the chat, above its content and the selection dialog. Clipboard failures leave the action available for retry.
The same actions use the header's mobile menu on small screens. Updating message
content or order closes the selection dialog to prevent exporting a different selection.
Recreating an equivalent message array preserves the selection. Custom serializers run
only when opening the message picker or exporting. Failed previews fall back to
built-in text; exporting a failing message reports the serializer error.

For custom integrations, `getMessageMarkdown`, `serializeChatMarkdown`,
`downloadChatMarkdown`, and `ChatMarkdownOptions` are available from the package
root. The serializer defaults to English role headings; pass `roleLabels` for
another language.

#### Custom export notifications

Pass `chatExport.onResult` to replace the built-in alerts with your application's
notification mechanism. The callback applies to both full-chat and selected-message
exports, including copy and download. Without it, AIKit keeps its default feedback.

```tsx
<ChatContainer
  activeChat={chat}
  messages={allMessages}
  onSendMessage={sendMessage}
  chatExport={{
    onResult: ({action, status, chatId, ...details}) => {
      notifyExportResult({action, status, chatId, ...details});
    },
  }}
/>
```

| Field    | Type                   | Description                                                 |
| -------- | ---------------------- | ----------------------------------------------------------- |
| `action` | `'copy' \| 'download'` | The requested operation                                     |
| `status` | `'success' \| 'error'` | The operation outcome                                       |
| `chatId` | `string \| undefined`  | Originating `activeChat.id`; undefined for a draft          |
| `error`  | `unknown`              | Original exception; present only when `status` is `'error'` |

`onResult` has type `(result: ChatExportResult) => void`. `ChatExportConfig` and
`ChatExportResult` are exported from the package root and the `ChatContainer` entry.
The callback supplied when the operation starts is called once on completion.
Results are discarded after changing conversations, disabling export, or unmounting.
Download success means the browser download was initiated, not that the file was saved.
Notification callbacks should handle their own errors; they do not change the export
outcome or leave the action pending.

## Chat activity

See the [chat activity integration guide](../../../../docs/chat-activity.md) for request lifecycle, persistence and visibility handling.

For a ready-made instructions form, use [UserInstructionsScreen](../../templates/UserInstructionsScreen/README.md) with `value`, `maxLength`, and `onSave`. It supplies the field, character counter, Save/Cancel actions, and persistence states; ChatContainer supplies Back/Close and the shared header. See the ScreenNavigation story for composition.

### Renaming chats

Pass `historyProps.rename` to enable **Rename chat** in the history row menu.
The editor starts with the current title. The user can save or cancel. An empty
title or a title that matches the original cannot be saved. While saving, the
editor shows progress and blocks duplicate submissions. A failed save keeps the
draft available for editing and retry.

To keep custom titles in the browser, call `useLocalStorageChatNames` and pass
its result as the rename configuration. Scope the storage key to the account or
workspace. Names are saved in that browser and synced to its other tabs.

```tsx
const rename = useLocalStorageChatNames(`my-chat-names:${accountId}`);

return <ChatContainer chats={chats} activeChat={activeChat} historyProps={{rename}} />;
```

With a backend, pass a `ChatRenameConfig` and update the chat data or supply a
`names` map when the server confirms the change. The manual name appears in the
history and in the active chat header when it uses the chat title. Explicit
header title overrides retain their priority.

```tsx
const rename: ChatRenameConfig = {
  scope: accountId,
  validateName: (name) => (name.length > 100 ? 'Use 100 characters or fewer.' : undefined),
  onRename: async (id, name) => {
    const result = await api.renameChat(id, name);
    if (result.validationError) {
      return {error: result.validationError};
    }
    setChats((previous) =>
      previous.map((chat) => (chat.id === id ? {...chat, name: result.name} : chat)),
    );
    return undefined;
  },
};
```

The promise controls the saving state. Use `isSaving(chatId)` if the application
also tracks a save outside this editor. Rejected promises show a generic error.
Return `{error}` for a user-facing server validation message. Omit
`historyProps.rename` to keep renaming disabled. Standalone `History` and
`HistoryList` accept the same configuration through their `rename` prop.

Storybook includes **Rename Chat In Local Storage** and **Rename Chat With
Backend**, with controls for saving, errors and disabling the action.

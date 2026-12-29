# History

A comprehensive chat history component that displays a list of chats in a popup with integrated search, grouping, and action capabilities.

## Features

- **Popup Interface**: Controlled popup component for displaying chat list
- **Mobile Sheet**: In mobile mode (uikit `MobileProvider`) the list is rendered in a bottom sheet with visible chat menu buttons
- **Integrated Search**: Built-in search using List component's filter API
- **Date Grouping**: Automatically groups chats by date with relative date display (today, yesterday, N days ago)
- **Pagination**: Supports "Load more" functionality for large chat lists
- **Chat Actions**: Pin, unpin, and delete individual chats from the `…` menu
- **Selected State**: Visual indication of the currently selected chat
- **Empty State**: Customizable empty state placeholder
- **Responsive**: Fixed width with scrollable content area
- **Internationalization**: Full i18n support for English and Russian

## Usage

```tsx
import {useRef, useState} from 'react';
import {History} from '@gravity-ui/aikit';
import {Button, Icon, ActionTooltip} from '@gravity-ui/uikit';
import {ClockArrowRotateLeft} from '@gravity-ui/icons';

// Basic usage with trigger button
function MyComponent() {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <ActionTooltip title="Chat History">
        <Button
          ref={anchorRef}
          view="flat"
          size="m"
          onClick={() => setOpen(!open)}
        >
          <Icon data={ClockArrowRotateLeft} size={16} />
        </Button>
      </ActionTooltip>
      <History
        chats={chats}
        open={open}
        onOpenChange={setOpen}
        anchorElement={anchorRef.current}
        onSelectChat={handleSelectChat}
      />
    </>
  );
}

import ruLocale from 'dayjs/locale/ru.js';

// With all features
<History
  chats={chats}
  selectedChat={selectedChat}
  onSelectChat={handleSelectChat}
  onDeleteChat={handleDeleteChat}
  onLoadMore={handleLoadMore}
  hasMore={hasMore}
  searchable={true}
  groupBy="date"
  dateFormat="DD/MM/YYYY"
  dateLocale="ru-RU"
  dateLocaleConfig={ruLocale}
  showActions={true}
  open={open}
  onOpenChange={setOpen}
  anchorElement={anchorRef.current}
/>

// Custom empty placeholder
<History
  chats={[]}
  open={open}
  onOpenChange={setOpen}
  anchorElement={anchorRef.current}
  emptyPlaceholder={
    <div>Custom empty state</div>
  }
/>
```

## Pinned chats

Pinning is opt-in. Pass `pinnedChatIds` and `onPinnedChange` to `History` or
`HistoryList`. Omit both to retain the existing behavior. Passing only identifiers
shows read-only pin indicators. `showActions={false}` hides the menu and keeps the pin indicators visible.
The `…` button appears on hover or keyboard focus on desktop and opens a menu by the row.
On mobile it stays visible and opens a bottom sheet with the available actions.
Its space is reserved to avoid shifting row content. While a pin change
is pending, the pin action is disabled and other available actions remain accessible.
Pinning leaves history open and keeps the current chat selected.

The inline desktop sidebar shows pinned copies in a **Quick access** section.
Every chat stays in its original date group. Use the pin button on hover or
keyboard focus, including from a quick-access copy. The sidebar search returns one
result per chat. The supplied IDs and update callback stay the same across layouts.

In the popup and mobile sheet, pinned chats precede other chats, preserving the application's
input order within both groups. Pinned rows have no date headers; regular rows keep
date headers in input order (a date can repeat). Search applies to both groups.
Only supplied or lazily loaded chats can be displayed: the application must include
pinned chats in its data even when they are outside the current page. Missing IDs
are retained in storage. Deleting a chat does not implicitly delete its pin.

### Local persistence

```tsx
import {useState} from 'react';
import {
  HistoryList,
  createLocalStoragePinnedChatsStore,
  usePinnedChatsStore,
} from '@gravity-ui/aikit';

function AccountHistory({chats}) {
  const [store] = useState(() =>
    createLocalStoragePinnedChatsStore('my-app:user-123:pinned-chats'),
  );
  const {pinnedChatIds, setPinned, isLoading, error, load} = usePinnedChatsStore(store);
  return (
    <>
      {Boolean(error) && <button onClick={() => void load()}>Retry loading pins</button>}
      <HistoryList
        chats={chats}
        pinnedChatIds={pinnedChatIds}
        onPinnedChange={setPinned}
        pinningDisabled={isLoading}
      />
    </>
  );
}
```

`localStorage` suits a small array of IDs and survives page reloads. Use an
application/account-specific key and recreate the store on account changes (for
example, remount the account history using React's `key`). Storage is accessed
only when loading or saving, so store creation is safe during server rendering.
Unavailable storage, invalid JSON, and quota errors are exposed through `error`;
existing data is not silently overwritten. Separate tabs do not synchronize live.

### Server persistence

```tsx
import {createPinnedChatsStore} from '@gravity-ui/aikit';

const store = createPinnedChatsStore({
  load: () => appApi.loadPinnedChatIds(),
  save: (ids) => appApi.savePinnedChatIds([...ids]),
});
```

Use this store with `usePinnedChatsStore` in the same way as local persistence.
The application owns authentication, API requests, account scoping, error UI, and
loading chat records. Create a stable store per account, never a shared server-side
singleton. The factories are also exported from `@gravity-ui/aikit/utils`; the hook
is exported from `@gravity-ui/aikit/hooks`.

The store loads before the first mutation and serializes writes to avoid lost
updates. It updates confirmed IDs only after a successful save. Failed operations
resolve and expose `error`; retry a failed save by repeating the pin action.
`load()` initializes once, or retries an unsuccessful initial load; it does not
refresh already loaded data. `isLoading` covers queued loading and saving. Duplicate
IDs are removed; identifiers absent from the visible page remain stored. Stores
are independent, so results from an old account cannot update the new store.

## Props

| Prop                       | Type                                        | Required | Default             | Description                                                                                                                        |
| -------------------------- | ------------------------------------------- | -------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `pinnedChatIds`            | `readonly string[]`                         | -        | -                   | Controlled pin state; omission disables pinning.                                                                                   |
| `onPinnedChange`           | `(chatId: string, pinned: boolean) => void` | -        | -                   | Requests a pin state change.                                                                                                       |
| `pinningDisabled`          | `boolean`                                   | -        | `false`             | Disables pin actions during persistence.                                                                                           |
| `chats`                    | `ChatType[]`                                | ✓        | -                   | Array of chat items                                                                                                                |
| `anchorElement`            | `HTMLElement \| null`                       | ✓        | -                   | Anchor element for the popup                                                                                                       |
| `open`                     | `boolean`                                   | -        | `false`             | Control popup open state                                                                                                           |
| `onOpenChange`             | `(open: boolean) => void`                   | -        | -                   | Callback when popup state changes                                                                                                  |
| `selectedChat`             | `ChatType \| null`                          | -        | -                   | Currently selected chat                                                                                                            |
| `onSelectChat`             | `(chat) => void`                            | -        | -                   | Callback when a chat is selected                                                                                                   |
| `onDeleteChat`             | `(chat) => void`                            | -        | -                   | Callback when a chat is deleted                                                                                                    |
| `confirmDeleteOnMobile`    | `boolean`                                   | -        | `false`             | Ask for confirmation before deleting on mobile                                                                                     |
| `onLoadMore`               | `() => void` or `OnLoadMoreLazy`            | -        | -                   | Callback to load more chats (see Load modes)                                                                                       |
| `hasMore`                  | `boolean`                                   | -        | `false`             | Whether there are more chats to load                                                                                               |
| `loadMode`                 | `'full' \| 'lazy'`                          | -        | `'full'`            | Load mode: button (full) or scroll (lazy)                                                                                          |
| `searchable`               | `boolean`                                   | -        | `true`              | Enable search functionality                                                                                                        |
| `messageSearch`            | `HistoryMessageSearch`                      | -        | -                   | [Search message text](#message-search) locally or on a server.                                                                     |
| `groupBy`                  | `'date' \| 'none'`                          | -        | `'date'`            | Group chats by date or show flat list                                                                                              |
| `dateFormat`               | `string`                                    | -        | `YYYY.MM.DD`        | Dayjs format for non-relative date headers                                                                                         |
| `dateLocale`               | `string`                                    | -        | Browser             | Locale for non-relative date headers                                                                                               |
| `dateLocaleConfig`         | `DateLocaleConfig`                          | -        | -                   | Dayjs locale configuration for date headers                                                                                        |
| `showActions`              | `boolean`                                   | -        | `true`              | Show the chat actions menu                                                                                                         |
| `emptyPlaceholder`         | `React.ReactNode`                           | -        | -                   | Custom empty state placeholder                                                                                                     |
| `emptyFilteredPlaceholder` | `React.ReactNode`                           | -        | -                   | Placeholder shown when search returns no results                                                                                   |
| `loading`                  | `boolean`                                   | -        | `false`             | Show loading state                                                                                                                 |
| `className`                | `string`                                    | -        | -                   | Additional CSS class                                                                                                               |
| `qa`                       | `string`                                    | -        | -                   | QA/test identifier                                                                                                                 |
| `style`                    | `CSSProperties`                             | -        | -                   | Inline styles                                                                                                                      |
| `filterFunction`           | `ChatFilterFunction`                        | -        | `defaultChatFilter` | Custom filter function for search                                                                                                  |
| `size`                     | `'s' \| 'm' \| 'l' \| 'xl'`                 | -        | `m`, `xl` on mobile | Controls the size of the list and the chat menu button                                                                             |
| `showSheetTitle`           | `boolean`                                   | -        | `true`              | Show the mobile sheet title (stays in `aria-label`)                                                                                |
| `modal`                    | `boolean`                                   | -        | `true`              | Keep the keyboard focus inside the desktop popup                                                                                   |
| `toolbarAction`            | `React.ReactNode`                           | -        | -                   | Optional action beside the search field                                                                                            |
| `initialFocus`             | `PopupProps['initialFocus']`                | -        | -                   | Element to focus when the desktop popup opens                                                                                      |
| `actionRequiredChatIds`    | `readonly string[]`                         | -        | -                   | Chats with unanswered requests. A yellow dot takes priority over generation and unread indicators.                                 |
| `activityStore`            | `ChatActivityStore`                         | -        | -                   | Shared activity and deletion cleanup.                                                                                              |
| `preserveOrder`            | `boolean`                                   | -        | `false`             | Keep existing row order within pin/date groups. History enables it while open with activityStore; explicit false takes precedence. |

Without an explicit `size` the list is `m` on desktop and `xl` in mobile mode, and the row delete
button follows it: `s` on desktop, `xl` with a `20px` icon on mobile, so a row keeps a comfortable
touch target. Pass `size` to opt out.

## Chat Type

The component expects chats to conform to the `ChatType` interface:

```typescript
type ChatType = {
  id: string;
  name: string;
  createTime: string | null;
  lastMessage?: string;
  metadata?: Record<string, unknown>;
};
```

## Grouping

When `groupBy` is set to `"date"`, chats are automatically grouped by creation date. Date headers use the `ChatDate` component with `relative` prop, showing:

- "Today" for chats created today
- "Yesterday" for chats created yesterday
- "N days ago" for chats created 2-7 days ago
- Standard date format for older chats

Use `dateFormat`, `dateLocale`, and `dateLocaleConfig` to customize older date headers. Pass a Dayjs locale configuration for locales that are not built into Dayjs. Relative labels for recent dates are unchanged.

Groups are sorted with newest dates first.

## Search

Search functionality is integrated using the List component's `filterable` and `filterItem` props. The search input appears at the top of the list when `searchable={true}`.

The default filter searches in both chat name and last message (case-insensitive).

### Custom Filter Function

You can provide a custom filter function through the `filterFunction` prop:

```typescript
import {History, defaultChatFilter} from '@gravity-ui/aikit';
import type {ChatFilterFunction} from '@gravity-ui/aikit';

// Custom filter that searches only in chat names
const nameOnlyFilter: ChatFilterFunction = (filter) => (item) => {
  if (item.type === 'date-header') {
    return true;
  }
  return item.name.toLowerCase().includes(filter.toLowerCase());
};

<History
  chats={chats}
  searchable={true}
  filterFunction={nameOnlyFilter}
/>
```

The filter function should have the following signature:

```typescript
type ChatFilterFunction = (filter: string) => (item: ListItemData<ListItemChatData>) => boolean;
```

The `defaultChatFilter` utility function is exported from `@gravity-ui/aikit` and can be used as reference or extended.

**Note:** Date headers are automatically hidden when search is active to avoid showing empty date groups. Your filter function should always return `true` for `date-header` items - the component handles their visibility internally during search.

### Message search

Use `messageSearch` on `HistoryList`, `History` or `ChatContainer.historyProps` to search
message text instead of filtering chat labels. Omit it to keep the default filter or your
custom `filterFunction`. Clearing the query restores the normal history. Setting
`searchable={false}` disables both modes.

For local search, supply a stable array of plain text messages in display order. A result
is identified by the pair of chat ID and message ID. Local matching ignores case and
returns 20 matches per page by default.

```tsx
const messages = [
  {chat, messageId: 'message-1', text: 'Schedule the migration before the freeze.'},
];

<HistoryList chats={chats} messageSearch={{messages, pageSize: 10}} onSelectChat={openChat} />;
```

For server search, provide a stable function that returns `{items, nextCursor?}`. Each item
has the same shape as a local message. Include the chat even if the application has not
loaded it yet. The text may be an excerpt. AIKit highlights literal matches and displays
the start of the excerpt when the server returns a nonliteral match.

```tsx
import type {HistorySearchPage, HistorySearchRequest} from '@gravity-ui/aikit';

async function search({query, cursor, signal}: HistorySearchRequest): Promise<HistorySearchPage> {
  return api.searchMessages({query, cursor, signal});
}

<HistoryList chats={chats} messageSearch={{scope: workspaceId, search}} onSelectChat={openChat} />;
```

The default delay is 250 ms. Set `debounceMs` to customize it. Change `scope` when switching
accounts or workspaces. Pass the abort signal to your client. A failed request can be retried
without losing earlier pages. Selecting a result calls `onSelectChat` with its chat and
closes an overlay. It does not navigate to a particular message.

## Load Modes

The component supports two load modes via the `loadMode` prop:

### Full mode (default)

Parent manages all data. When user clicks "Load more" button, `onLoadMore()` is called. Parent fetches and updates the `chats` prop with the full list.

```typescript
const [chats, setChats] = useState(initialChats);
const [hasMore, setHasMore] = useState(true);

const handleLoadMore = () => {
  fetchMoreChats().then(newChats => {
    setChats(prev => [...prev, ...newChats]);
    setHasMore(newChats.length > 0);
  });
};

<History
  chats={chats}
  hasMore={hasMore}
  onLoadMore={handleLoadMore}
  loadMode="full"
/>
```

### Lazy mode (scroll)

Callback returns only new chats. Component accumulates data internally. Loads automatically when user scrolls to the bottom.

```typescript
const handleLoadMoreLazy = async (offset: number) => {
  const newChats = await fetchChats(offset, pageSize);
  return { chats: newChats, hasMore: newChats.length === pageSize };
};

<History
  chats={initialChats}
  hasMore={true}
  onLoadMore={handleLoadMoreLazy}
  loadMode="lazy"
/>
```

The lazy callback receives `offset` (current total count) and returns either:

- `ChatType[]` - new chats only (empty array means no more)
- `{ chats: ChatType[]; hasMore?: boolean }` - new chats and optional hasMore flag

## Actions

### Delete Chat

Provide `onDeleteChat` to add **Delete chat** to the `…` menu:

```typescript
<History
  chats={chats}
  onDeleteChat={handleDeleteChat}
  showActions={true}
/>
```

To hide chat menus, set `showActions={false}`.

Set `confirmDeleteOnMobile` on `History`, `HistoryList`, or `ChatContainer.historyProps`
to show a confirmation sheet in mobile mode. Cancel leaves the chat in the list.
Confirm calls `onDeleteChat` and removes the chat from the list once the callback resolves.

## Empty State

When no chats are available, the component displays an empty state. You can customize it with `emptyPlaceholder`:

```typescript
<History
  chats={[]}
  emptyPlaceholder={
    <div style={{padding: '40px', textAlign: 'center'}}>
      <div>No conversations yet</div>
      <div>Start a new chat to begin</div>
    </div>
  }
/>
```

## Examples

### Basic Integration

```typescript
import {useState} from 'react';
import {History} from '@gravity-ui/aikit';

function ChatApp() {
  const [chats, setChats] = useState([...]);
  const [selectedChat, setSelectedChat] = useState(null);

  return (
    <div>
      <History
        chats={chats}
        selectedChat={selectedChat}
        onSelectChat={setSelectedChat}
      />
    </div>
  );
}
```

### Full-Featured Example

```typescript
import {useState} from 'react';
import {History} from '@gravity-ui/aikit';

function AdvancedChatApp() {
  const [chats, setChats] = useState([...]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  const handleSelectChat = (chat) => {
    setSelectedChat(chat);
  };

  const handleDeleteChat = (chat) => {
    setChats(prev => prev.filter(c => c.id !== chat.id));
    if (selectedChat?.id === chat.id) {
      setSelectedChat(null);
    }
  };

  const handleLoadMore = () => {
    fetchMoreChats().then(newChats => {
      setChats(prev => [...prev, ...newChats]);
      setHasMore(newChats.length > 0);
    });
  };

  return (
    <History
      chats={chats}
      selectedChat={selectedChat}
      onSelectChat={handleSelectChat}
      onDeleteChat={handleDeleteChat}
      onLoadMore={handleLoadMore}
      hasMore={hasMore}
      searchable={true}
      groupBy="date"
      showActions={true}
    />
  );
}
```

## Styling

The component uses CSS variables for theming:

### Color and Layout Variables

| Variable                               | Description                                                                                                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--g-color-base-background`            | Background color                                                                                                                                        |
| `--g-color-line-generic`               | Border color                                                                                                                                            |
| `--g-color-text-primary`               | Primary text color                                                                                                                                      |
| `--g-color-text-secondary`             | Secondary text color (dates, etc.)                                                                                                                      |
| `--g-color-base-simple-hover`          | Hover background color                                                                                                                                  |
| `--g-color-base-selection`             | Selected chat background                                                                                                                                |
| `--g-color-base-selection-hover`       | Selected chat hover background                                                                                                                          |
| `--g-spacing-*`                        | Spacing variables                                                                                                                                       |
| `--g-aikit-scroll-overscroll-behavior` | Overscroll behavior of the chat list scroll (default: `auto`); `contain` stops a scroll gesture from chaining to the page once the list reaches its end |

### Component Size Variables

| Variable                             | Description                                                     |
| ------------------------------------ | --------------------------------------------------------------- |
| `--g-aikit-chat-history-width`       | Width of the chat history container (default: `360px`)          |
| `--g-aikit-chat-history-max-height`  | Maximum height of the chat history container (default: `560px`) |
| `--g-aikit-chat-history-item-height` | Height of chat content item (default: `24px`)                   |

### Mobile Sheet Variables

In mobile mode the history opens in a `Sheet`: the list is flush with the sheet edges, the search
field has no border, and chat names are `16px/24px`. `env(safe-area-inset-*)` is added by the
component. Every metric is a variable:

| Variable                                          | Description                                                                                    |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `--g-aikit-history-sheet-inline-padding`          | Side padding of the sheet (default: `var(--g-spacing-3)`)                                      |
| `--g-aikit-history-sheet-bottom-padding`          | Bottom padding of the sheet (default: `var(--g-spacing-5)`)                                    |
| `--g-aikit-history-sheet-list-padding`            | Padding of the chat list (default: `0`)                                                        |
| `--g-aikit-history-sheet-filter-inline-padding`   | Side padding of the search field (default: `0`)                                                |
| `--g-aikit-history-sheet-filter-border-bottom`    | Border under the search field (default: `none`)                                                |
| `--g-aikit-history-sheet-item-inline-end-padding` | Padding between a row and the right edge (default: `0`)                                        |
| `--g-aikit-history-mobile-item-font-size`         | Chat name size (default: `16px`)                                                               |
| `--g-aikit-history-mobile-item-line-height`       | Chat name line height (default: `24px`)                                                        |
| `--g-aikit-sheet-inline-padding`                  | Shared side padding for chat actions and delete confirmation (default: `var(--g-spacing-5)`)   |
| `--g-aikit-sheet-bottom-padding`                  | Shared bottom padding for chat actions and delete confirmation (default: `var(--g-spacing-5)`) |

To bring the desktop metrics back into the sheet:

```css
.g-root {
  --g-aikit-history-sheet-list-padding: 0 var(--g-spacing-2) var(--g-spacing-2);
  --g-aikit-history-sheet-filter-inline-padding: var(--g-spacing-2);
  --g-aikit-history-sheet-filter-border-bottom: 1px solid var(--g-color-line-generic);
  --g-aikit-history-sheet-item-inline-end-padding: var(--g-spacing-4);
}
```

### On-screen keyboard

The search field raises the on-screen keyboard, and mobile browsers keep the layout viewport at
full height while it is open - iOS Safari always, Chrome and Firefox under the
`interactive-widget=resizes-visual` default. A uikit `Sheet` is measured against that viewport and
pins its window to the bottom of it, so the sheet ends up below the keyboard with only the search
field left on screen. On the focus of the search field the sheet is fitted to the area the keyboard
is about to leave: its content is capped to `--g-aikit-sheet-visible-height` and its root is cut to
`--g-aikit-sheet-visible-bottom`, both published on the document element, so the sheet rises
together with the keyboard instead of jumping after it. The height of the keyboard is remembered
per screen size; the first time on a screen the fit waits for the visual viewport to settle. The
search field stays put while the chat list scrolls under it.

```css
/* Example: Custom dimensions */
.custom-chat-history {
  --g-aikit-chat-history-width: 400px;
  --g-aikit-chat-history-max-height: 600px;
  --g-aikit-chat-history-item-height: 28px;
}
```

```tsx
/* Example: Inline styles */
<History
  className="custom-chat-history"
  style={{
    '--g-aikit-chat-history-width': '450px',
  }}
  chats={chats}
  anchorElement={anchorRef.current}
/>
```

## Accessibility

- Uses semantic HTML with proper button elements
- Keyboard navigation support through Popup and List components
- Click areas are properly sized for touch devices
- On desktop the popup is a modal dialog: opening it moves the focus inside, `Tab` and
  `Shift + Tab` cycle through the search field and the chat list, and `Escape` closes the popup and
  returns the focus to the trigger button. Pass `modal={false}` to opt out — the focus then stays on
  the trigger and the popup is only reachable after tabbing through the rest of the page, because it
  is rendered in a portal
- The popup is labelled with the same "Chat history" string as the mobile sheet

## Internationalization

The component includes translations for:

- English (`en`)
- Russian (`ru`)

Translations cover:

- Search placeholder
- Empty state message
- Load more button text

## Components Structure

The History component is composed of several sub-components:

- **History**: Main component that manages the popup and list
- **ChatItem**: Individual chat item with a chat actions menu
- **DateHeaderItem**: Date header for grouping chats by date

All these components are exported and can be used independently if needed.

## Utilities

The following utilities are exported from `@gravity-ui/aikit`:

- **`groupChatsByDate(chats: ChatType[]): Map<string, ChatType[]>`**: Groups chats by date
- **`defaultChatFilter(filter: string): FilterFunction`**: Default filter function for searching chats
- **`ChatFilterFunction`**: Type for custom filter functions

## Types

The following types are exported from `@gravity-ui/aikit`:

- **`ChatType`**: Base chat type with id, name, createTime, lastMessage, and metadata
- **`ListItemChatData`**: Union type for list items (chat or date header)

## Dependencies

- `@gravity-ui/uikit`: Button, Icon, List, Popup, ActionTooltip
- `@gravity-ui/icons`: ClockArrowRotateLeft, TrashBin
- Internal components: ChatDate

## Related Components

- **ChatDate**: Used for displaying relative dates in group headers
- **ChatItem**: Individual chat list item (exported from History)
- **DateHeaderItem**: Date group header (exported from History)
- **Header**: May contain the History trigger button
- **PromptBox**: Often used alongside History in chat interfaces

## Chat activity

See the [chat activity integration guide](../../../../docs/chat-activity.md) for request lifecycle, persistence and visibility handling.

import type {OptionsType} from '@diplodoc/transform/lib/typings';

import {MdxProps, MessageListProps} from 'src/components/organisms/MessageList';

import type {MermaidOptions} from '../../../markdown/types';
import type {
    ChatStatus,
    ChatType,
    MascotAssets,
    MascotCollection,
    MascotRenderContext,
    MascotState,
    TChatMessage,
    TSubmitData,
} from '../../../types';
import type {SuggestionsItem} from '../../../types/common';
import type {ChatActivityStore} from '../../../utils/chatActivity';
import type {ChatMarkdownOptions} from '../../../utils/chatMarkdown';
import type {ContextIndicatorProps} from '../../atoms/ContextIndicator';
import type {DisclaimerProps} from '../../atoms/Disclaimer';
import type {ContextItemConfig} from '../../molecules/PromptInputHeader';
import type {HeaderProps} from '../../organisms/Header';
import type {PromptInputProps} from '../../organisms/PromptInput';
import type {ChatDraftStorageConfig} from '../../organisms/PromptInput/draftStorage';
import type {ChatContentProps} from '../../templates/ChatContent';
import type {AlignmentConfig, EmptyContainerProps} from '../../templates/EmptyContainer';
import type {HistoryProps} from '../../templates/History';

import type {BuiltInMascotConfig} from './builtInMascot';
import type {ChatScreenNavigationProps} from './screenTypes';

/**
 * Welcome screen configuration
 */
export interface WelcomeConfig {
    /** Image or icon to display */
    image?: React.ReactNode;
    /** Title text or custom React element */
    title?: React.ReactNode;
    /** Description text or custom React element */
    description?: React.ReactNode;
    /** Suggestions section title - can be string or custom React element */
    suggestionTitle?: React.ReactNode;
    /** Array of suggestions (title will be used as message content) */
    suggestions?: SuggestionsItem[];
    /** Alignment configuration for image, title, and description */
    alignment?: AlignmentConfig;
    /** Layout orientation for suggestions: 'grid' for horizontal, 'list' for vertical */
    layout?: 'grid' | 'list';
    /** Enable text wrapping inside suggestion buttons instead of ellipsis */
    wrapText?: boolean;
    /** Show default title when neither title nor `texts.emptyStateTitle` / `emptyContainerProps.title` are provided */
    showDefaultTitle?: boolean;
    /** Show default description when neither description nor `texts.emptyStateDescription` / `emptyContainerProps.description` are provided */
    showDefaultDescription?: boolean;
    /** Show more suggestions callback */
    showMore?: () => void;
    /** Show more button text */
    showMoreText?: string;
}

export interface MascotConfig<TAsset = string> {
    /** External state override, primarily for audio states or full consumer control. */
    stateOverride?: MascotState;
    /** Appearance of the bundled mascot when `showMascot` is enabled. */
    builtIn?: BuiltInMascotConfig;
    assets?: MascotAssets<TAsset>;
    defaultAssets?: MascotAssets<TAsset>;
    /** Ready-to-render animated mascots grouped by welcome/chat surface and state. */
    mascots?: MascotCollection;
    /** Product-wide fallback mascots merged underneath `mascots`. */
    defaultMascots?: MascotCollection;
    /** Advanced renderer. Takes precedence over `mascots` when provided. */
    renderMascot?: (context: MascotRenderContext<TAsset>) => React.ReactNode;
    showOnWelcome?: boolean;
    showInChat?: boolean;
    sleepDelayMs?: number | null;
    onceDurations?: Partial<Record<'reveal' | 'done' | 'error' | 'stopped', number>>;
    onStateChange?: (state: MascotState) => void;
}

/**
 * MessageList configuration
 */
export type MessageListConfig = Omit<
    MessageListProps,
    | 'messages'
    | 'status'
    | 'onRetry'
    | 'showActionsOnHover'
    | 'autoScroll'
    | 'transformOptions'
    | 'openMarkdownLinksInNewTab'
    | 'mermaidOptions'
    | 'mdxProps'
>;

/**
 * Unified visible strings for ChatContainer and its subtree.
 *
 * `texts.*` always wins. Below that, each area uses `welcomeConfig`, per-section `*Props` text fields,
 * then built-in defaults from `i18n()`.
 */
export interface ChatContainerTexts {
    /** Default header title when not using `headerProps.title` or active chat name */
    headerTitle?: string;
    /** Tooltip for the "new chat" header button */
    headerNewChatTooltip?: string;
    /** Tooltip for the "history" header button */
    headerHistoryTooltip?: string;
    /** Tooltip for the "close" header button */
    headerCloseTooltip?: string;
    /** Tooltip for the folding header button when collapsed (expand action) */
    headerFoldingCollapsedTooltip?: string;
    /** Tooltip for the folding header button when opened (collapse action) */
    headerFoldingOpenedTooltip?: string;
    /** Tooltip for the header menu button */
    headerMenuTooltip?: string;
    /** Empty state / welcome title */
    emptyStateTitle?: React.ReactNode;
    /** Empty state / welcome description */
    emptyStateDescription?: React.ReactNode;
    /** Title above suggestions on welcome screen */
    emptyStateSuggestionsTitle?: React.ReactNode;
    /** "Show more" button label on welcome screen */
    emptyStateShowMoreText?: string;
    /** Prompt textarea placeholder */
    promptPlaceholder?: string;
    /** Title above suggestions rendered inside PromptInput (`promptInputProps.suggestionsProps.suggestTitle`) */
    promptSuggestTitle?: React.ReactNode;
    /** Submit button tooltip (send / ready state) */
    submitSendTooltip?: string;
    /** Submit button tooltip (cancel / streaming state) */
    submitCancelTooltip?: string;
    /** Label rendered next to the submit button in cancelable state (`submitButtonCancelableText`) */
    submitButtonCancelableText?: string;
    /** Message list error alert main text */
    errorText?: string;
    /** History search/filter placeholder */
    historySearchPlaceholder?: string;
    /** History panel empty state when there are no chats */
    historyEmptyPlaceholder?: React.ReactNode;
    /** History panel empty state when search has no results */
    historyEmptyFilteredPlaceholder?: React.ReactNode;
    /** Disclaimer body text (must be a string; use `disclaimerProps.children` for custom nodes) */
    disclaimerText?: string;
}

/**
 * Unified test identifiers (`data-qa`) for ChatContainer and its subtree.
 *
 * - Pass a **string** for backward compatibility: only the root container gets `data-qa`.
 * - Pass **`{ prefix: 'x' }`** to opt in to `${prefix}-${suffix}` for every slot below (see README).
 * - Pass **explicit keys** to override individual elements; they win over `prefix` and nested `*Props.qa`.
 */
export interface ChatContainerQa {
    /** Applied to child slots when explicit keys are omitted; also used as root if `root` is omitted */
    prefix?: string;
    /** Root chat container */
    root?: string;
    /** Header root */
    header?: string;
    /** Overrides default `header-action-newChat` */
    headerNewChat?: string;
    /** Overrides default `header-action-history` */
    headerHistory?: string;
    /** Overrides default `header-action-folding` */
    headerFolding?: string;
    /** Overrides default `header-action-close` */
    headerClose?: string;
    /** Overrides default `header-menu-button` */
    headerMenuButton?: string;
    /** ChatContent root */
    content?: string;
    /** Empty state (EmptyContainer) */
    emptyState?: string;
    /** MessageList scroll area */
    messageList?: string;
    /** Action popup in MessageList */
    actionPopup?: string;
    /** PromptInput root */
    promptInput?: string;
    promptInputHeader?: string;
    promptInputBody?: string;
    promptInputFooter?: string;
    /** Submit button in prompt footer */
    submitButton?: string;
    /** Disclaimer text block */
    disclaimer?: string;
    /** History list (inside popup) */
    history?: string;
}

/** Outcome of an export operation for its originating conversation. */
export type ChatExportResult = {
    action: 'copy' | 'download';
    /** Undefined for an unsaved conversation. */
    chatId?: string;
} & ({status: 'success'} | {status: 'error'; error: unknown});

export interface ChatExportConfig extends ChatMarkdownOptions {
    /** Disable export until the full conversation history is loaded. */
    loading?: boolean;
    filename?: string;
    /** Replace built-in feedback. Stale results after switching chats are not delivered. */
    onResult?: (result: ChatExportResult) => void;
}

export interface HistorySidebarResizeConfig {
    /** Controlled preferred width in pixels. Disables local persistence. */
    width?: number;
    /** Initial width in pixels when there is no saved preference. */
    defaultWidth?: number;
    /** Called for user changes, not for layout constraints. */
    onWidthChange?: (width: number) => void;
    /** Persist the uncontrolled preference under this localStorage key. */
    storageKey?: string;
}

/**
 * Props for ChatContainer component
 */
export interface ChatContainerProps extends ChatScreenNavigationProps {
    /** Stable account-scoped activity source; accepts local and server-backed stores. */
    chatActivity?: {
        store: ChatActivityStore;
        /** False while the host panel is closed or collapsed. */
        isPanelVisible: boolean;
        /** The completed response actually rendered for activeChat; omit while loading it. */
        renderedResponseId?: string;
    };
    /** Opt-in Markdown export. Supply complete history in messages, including off-screen messages. */
    chatExport?: ChatExportConfig;
    // Chat data
    /** Array of chats for history */
    chats?: ChatType[];
    /** Currently active chat */
    activeChat?: ChatType | null;
    /** Keep unsent text per chat and separately for New chat while this container is mounted. */
    preserveDrafts?: boolean;
    /** Persist draft text between sessions when preserveDrafts is enabled. */
    draftStorage?: ChatDraftStorageConfig;
    /** Array of messages in current chat */
    messages?: TChatMessage[];

    // Main callbacks
    /** Callback when user sends a message */
    onSendMessage: (data: TSubmitData) => Promise<void | false>;
    /** Callback when user selects a chat from history */
    onSelectChat?: (chat: ChatType) => void;
    /** Callback when user creates a new chat */
    onCreateChat?: () => void;
    /** Callback when user deletes a chat */
    onDeleteChat?: (chat: ChatType) => Promise<void>;
    /** Callback when user deletes all chats */
    onDeleteAllChats?: () => Promise<void>;
    /** Callback when user folds or unfolds the chat */
    onFold?: (value: 'collapsed' | 'opened') => void;
    /** Callback when user closes the chat */
    onClose?: () => void;
    /** Callback when user cancels streaming */
    onCancel?: () => Promise<void>;

    // Layout
    /**
     * Enables mobile mode for the chat and all inner components.
     * When omitted, falls back to the `useMobile()` value from the
     * `@gravity-ui/uikit` `MobileProvider` context.
     */
    isMobile?: boolean;
    /**
     * In mobile mode, shrinks the container to the visible part of the viewport while the
     * on-screen keyboard is open, so the prompt input and the disclaimer stay above it.
     * Set to `false` when the host application handles the keyboard itself.
     *
     * @default true
     */
    adjustToKeyboard?: boolean;
    /**
     * Renders the header above the content instead of stacking it on top: the message list and
     * the welcome screen scroll underneath. The header is taken out of the flow, so the content
     * has to be offset by its height manually — the offset depends on the layout. Set an explicit
     * height first: `--g-aikit-chat-container-header-height` is `auto` by default and
     * `--g-aikit-chat-container-mobile-header-height` is `60px` in mobile mode. Pair it with a
     * transparent `--g-aikit-chat-container-header-background` to let the content show through.
     *
     * @example
     * .my-chat {
     *     --g-aikit-chat-container-header-height: 60px;
     *     --g-aikit-chat-container-header-background: transparent;
     * }
     * .my-chat .g-aikit-chat-container__content {
     *     padding-top: var(--g-aikit-chat-container-header-height);
     * }
     */
    floatingHeader?: boolean;

    // States
    /** Chat status: submitted, streaming, ready, error */
    status?: ChatStatus;
    /** Error state */
    error?: Error | null;
    /** Show message actions on hover */
    showActionsOnHover?: boolean;
    /** Callback to retry after error */
    onRetry?: () => void;

    // Context
    /** Array of context items to display in prompt input header */
    contextItems?: ContextItemConfig[];
    /** Show context indicator in prompt input header */
    showContextIndicator?: boolean;
    /** Props for the context indicator */
    contextIndicatorProps?: ContextIndicatorProps;
    /** Transform options for markdown rendering */
    transformOptions?: OptionsType;
    /** Should parse incomplete markdown (e.g., during streaming) */
    shouldParseIncompleteMarkdown?: boolean;
    /** Enables Mermaid diagrams with an application-provided lazy loader. */
    mermaidOptions?: MermaidOptions;
    /** Open all markdown links rendered by the default message renderers in a new tab */
    openMarkdownLinksInNewTab?: boolean;
    /**
     * Grouped MDX/markdown rendering props forwarded to the message list:
     * `mdxOptions`, `getMarkdownExtraProps` and `getMdxContext`.
     */
    mdxProps?: MdxProps;

    // Configuration
    /** MessageList configuration for actions and loader behavior */
    messageListConfig?: MessageListConfig;
    /** Follow new content automatically in the message list. Defaults to true. */
    autoScroll?: boolean;
    /** Enable the built-in Gravity mascot. Custom mascot configuration takes precedence. */
    showMascot?: boolean;
    /** Mascot renderer, assets and lifecycle configuration. Enables custom mascots independently of `showMascot`. */
    mascotConfig?: MascotConfig;

    // Component props overrides
    /** Props override for Header component */
    headerProps?: Partial<
        Omit<
            HeaderProps,
            | 'handleNewChat'
            | 'handleHistoryToggle'
            | 'historySidebarExpanded'
            | 'handleFolding'
            | 'handleClose'
        >
    >;
    /** Props override for ChatContent component */
    contentProps?: Partial<Omit<ChatContentProps, 'view' | 'messageListProps'>>;
    /** Props override for EmptyContainer (welcome screen) */
    emptyContainerProps?: Partial<EmptyContainerProps>;
    /** Props override for PromptInput component */
    promptInputProps?: Partial<Omit<PromptInputProps, 'onSend' | 'onCancel'>>;
    /** Props override for Disclaimer component */
    disclaimerProps?: Partial<DisclaimerProps>;
    /** Props override for History component */
    historyProps?: Partial<
        Omit<
            HistoryProps,
            | 'chats'
            | 'selectedChat'
            | 'onSelectChat'
            | 'onDeleteChat'
            | 'anchorElement'
            | 'inline'
            | 'toolbarAction'
        >
    >;

    // Configuration
    /** Welcome screen configuration for empty state */
    welcomeConfig?: WelcomeConfig;
    /** Unified flat text overrides for ChatContainer subtree */
    texts?: ChatContainerTexts;
    /** Show chat history feature */
    showHistory?: boolean;
    /**
     * Use a collapsible sidebar for desktop chat containers at least 720px wide.
     * Narrow containers and mobile continue to use an overlay. Defaults to 'popup'.
     */
    historyLayout?: 'popup' | 'adaptive';
    /** Enable resizing of the expanded adaptive history sidebar. */
    historySidebarResize?: boolean | HistorySidebarResizeConfig;
    /** Show new chat button */
    showNewChat?: boolean;
    /** Show folding button */
    showFolding?: boolean;
    /** Show close button */
    showClose?: boolean;
    /** Hide header title when chat is empty */
    hideTitleOnEmptyChat?: boolean;

    // Styling
    /** Additional CSS class */
    className?: string;
    /** Additional CSS class for header section */
    headerClassName?: string;
    /** Additional CSS class for content section */
    contentClassName?: string;
    /** Additional CSS class for footer section */
    footerClassName?: string;
    /**
     * QA/test identifiers. A string sets only the root `data-qa`. Use {@link ChatContainerQa} for a full map or `prefix`.
     */
    qa?: string | ChatContainerQa;
}

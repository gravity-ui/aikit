import type {Meta} from '@storybook/react-webpack5';

import {ChatContainer} from '..';

import MDXDocs from './Docs.mdx';

export default {
    title: 'pages/ChatContainer',
    component: ChatContainer,
    parameters: {
        docs: {
            page: MDXDocs,
        },
    },
} as Meta;

// Stories are split across grouped modules under `./parts` for readability.
// They are re-exported here so Storybook renders them under a single
// `pages/ChatContainer` entry. The export order below defines the sidebar order.

export {
    Playground,
    EmptyState,
    WithAutoScrollDisabled,
    WithSuggestionItemCallback,
    WithSuggestionDataCallback,
    WithMessages,
    WithThemeSwitch,
    WithStreaming,
    WithVirtualizedStreaming,
    VirtualizationComparison,
    WithMarkdownLinksInNewTab,
    WithHistory,
} from './parts/basic';

export {
    AdaptiveEmptyHistory,
    AdaptiveHistory,
    ResizableHistory,
    HistoryActionRequired,
    ChatDrafts,
    PersistentChatDrafts,
} from './parts/adaptiveHistory';

export {
    EmptyStateWithTextWrap,
    EmptyStateWithCustomElements,
    EmptyStateWithCenteredAlignment,
    MobileMode,
    MobileModeWithMessages,
} from './parts/welcome';

export {
    MobilePlayground,
    MobileModeWithContext,
    MobileFloatingHeader,
    MobileSuggestionsOverflow,
    MobileFloatingHeaderTallContent,
} from './parts/mobile';

export {
    WithCustomTexts,
    WithComponentPropsOverride,
    WithQaString,
    WithQaPrefix,
    WithQaExplicit,
    WithTexts,
    WithTextsStreaming,
    WithTextsError,
} from './parts/customization';

export {
    WithContextItems,
    WithContextItemsAndIndicator,
    WithContextIndicatorTooltip,
} from './parts/context';

export {LoadingState, ErrorState, FullStreamingExample, BackgroundActivity} from './parts/states';

export {HiddenTitleOnEmpty} from './parts/welcome';

export {EmbeddedInPageWithStreaming} from './parts/states';

export {
    WithAdditionalActions,
    WithHeaderMenu,
    WithLikeDislikeActions,
    WithRatingBlock,
    WithRatingBlockDynamicScenarios,
} from './parts/actions';

export {WithFileAttachments} from './parts/attachments';

export {WithActionPopup} from './parts/actions';

export {WithAttachmentInput} from './parts/attachments';

export {WithCustomMessageTypes, WithLazyCustomMessageType} from './parts/customMessageTypes';

export {WithMascot, MascotColors} from './parts/mascot';

export {WithInlineCitations} from './parts/citations';

export {WithMarkdownExport} from './parts/actions';

export {
    ScreenNavigation,
    ReviewScenarios,
    MobileScreenNavigation,
    StreamingScreenNavigation,
    VirtualizedScreenNavigation,
    AnonymousScreenNavigation,
    AnonymousVirtualizedScreenNavigation,
} from './parts/screens';

export {RenameChatInLocalStorage, RenameChatWithBackend} from './parts/renaming';

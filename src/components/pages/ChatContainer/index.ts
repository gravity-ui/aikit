'use client';

import {withDefaultMarkdown} from '../../../markdown/withDefaultMarkdown';

import {ChatContainer as ChatContainerCore} from './ChatContainer';

export const ChatContainer = withDefaultMarkdown(ChatContainerCore);

export type {
    ChatDraftKey,
    ChatDraftStorage,
    ChatDraftStorageConfig,
} from '../../organisms/PromptInput/draftStorage';

export type {
    ChatContainerProps,
    HistorySidebarResizeConfig,
    ChatExportConfig,
    ChatExportResult,
    ChatContainerQa,
    ChatContainerTexts,
    WelcomeConfig,
    MessageListConfig,
    MascotConfig,
} from './types';

export type {
    ChatScreenDefinition,
    ChatScreenContext,
    ChatScreenChangeDetails,
    ChatScreenChangeReason,
    ChatScreenLeaveIntent,
    ChatScreenNavigationProps,
} from './screenTypes';

export type {
    BuiltInMascotBlur,
    BuiltInMascotColors,
    BuiltInMascotConfig,
    BuiltInMascotRole,
    BuiltInMascotShape,
} from './builtInMascot';

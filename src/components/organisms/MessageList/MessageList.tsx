import type {HTMLAttributes, ReactNode} from 'react';

import type {OptionsType} from '@diplodoc/transform/lib/typings';
import type {PopupPlacement} from '@gravity-ui/uikit';

import {
    type MessageListScrollPositionRef,
    useScrollPreservation,
    useSmartScroll,
} from '../../../hooks';
import type {MarkdownRendererMdxOptions, MermaidOptions} from '../../../markdown/types';
import {ChatStatus} from '../../../types';
import type {
    DefaultMessageAction,
    MessageExtraInfoComponent,
    TAssistantMessage,
    TChatMessage,
    TMessageContent,
    TMessageMetadata,
    TUserMessage,
} from '../../../types/messages';
import {block} from '../../../utils/cn';
import {type MessageRendererRegistry} from '../../../utils/messageTypeRegistry';
import {AlertProps} from '../../atoms/Alert';
import {IntersectionContainer} from '../../atoms/IntersectionContainer';
import {Loader} from '../../atoms/Loader';
import {type RatingBlockProps} from '../../molecules/RatingBlock/RatingBlock';

import {MessageItem} from './MessageItem';
import {VirtualizedMessageList} from './MessageList.virtualized';
import {MessageListFooter} from './MessageListFooter';
import {MessageListScrollToBottom} from './MessageListScrollToBottom';
import {isActionPopupOpenForMessage, usePopup} from './usePopup';

import './MessageList.scss';

const b = block('message-list');

export enum MessageListQa {
    Root = 'message-list',
    Messages = 'message-list-messages',
}

/** Configuration for action popup behavior */
export interface MessageListActionPopupConfig {
    /** Override title for all popups (overrides action-specific title) */
    title?: string;
    /** Override subtitle for all popups (overrides action-specific subtitle) */
    subtitle?: string;
    /** Override placement for all popups (overrides action-specific placement) */
    placement?: PopupPlacement;
    /** Additional CSS class for popup */
    className?: string;
    /** QA/test identifier for popup */
    qa?: string;
}

/**
 * Grouped MDX/markdown rendering props exposed as a single object on `MessageList` and
 * `ChatContainer`. They are destructured back into individual props before being handed to
 * the low-level `MessageItem` renderer.
 */
export type MdxProps<TContent extends TMessageContent = never> = {
    /** Options for rendering MDX (`@diplodoc/mdx-extension`) in the default message renderers */
    mdxOptions?: MarkdownRendererMdxOptions;
    /**
     * Resolves the extra props forwarded to the root container `div` of each rendered
     * markdown block. Called with the concrete message so handlers (e.g. `onClick`) can
     * identify the message they belong to.
     */
    getMarkdownExtraProps?: (
        message: TChatMessage<TContent, TMessageMetadata>,
    ) => HTMLAttributes<HTMLDivElement> | undefined;
    /**
     * Resolves the per-message value exposed to MDX components (via `useMdxContext`).
     * Called with the concrete message so embedded MDX components can read data
     * unique to the message they belong to.
     */
    getMdxContext?: (
        message: TChatMessage<TContent, TMessageMetadata>,
    ) => Record<string, unknown> | undefined;
};

export type MessageListProps<TContent extends TMessageContent = never> = {
    messages: TChatMessage<TContent, TMessageMetadata>[];
    /** Host-owned reading position. Use a separate ref and list key for each conversation. */
    scrollPositionRef?: MessageListScrollPositionRef;
    /** Render message-local content before assistant actions and timestamp. */
    renderAssistantFooter?: (message: TAssistantMessage<TContent, TMessageMetadata>) => ReactNode;
    /** Delegate scrolling to a surrounding layout such as ChatContentV2. */
    scrollMode?: 'internal' | 'external';
    /** Follow new content automatically in an internally scrolling list. Defaults to true. */
    autoScroll?: boolean;
    /** Show a button that returns to the latest messages in an internally scrolling list. */
    showScrollToBottomButton?: boolean;
    status?: ChatStatus;
    errorMessage?: AlertProps;
    loaderMessage?: string;
    withLoaderShimmer?: boolean;
    onRetry?: () => void;
    messageRendererRegistry?: MessageRendererRegistry;
    thinkingMessageView?: 'default' | 'grouped';
    transformOptions?: OptionsType;
    shouldParseIncompleteMarkdown?: boolean;
    mermaidOptions?: MermaidOptions;
    openMarkdownLinksInNewTab?: boolean;
    /** Grouped MDX/markdown rendering props (`mdxOptions`, `getMarkdownExtraProps`, `getMdxContext`). */
    mdxProps?: MdxProps<TContent>;
    showActionsOnHover?: boolean;
    showTimestamp?: boolean;
    showAvatar?: boolean;
    userActions?: DefaultMessageAction<TUserMessage<TMessageMetadata>>[];
    assistantActions?: DefaultMessageAction<TAssistantMessage<TContent, TMessageMetadata>>[];
    /** Component rendered alongside action buttons for each user message. Receives message as prop. */
    userExtraInfo?: MessageExtraInfoComponent<TUserMessage<TMessageMetadata>>;
    /** Component rendered alongside action buttons for each assistant message. Receives message as prop. */
    assistantExtraInfo?: MessageExtraInfoComponent<TAssistantMessage<TContent, TMessageMetadata>>;
    /** Array of chat statuses that should display the loader */
    loaderStatuses?: ChatStatus[];
    className?: string;
    qa?: string;
    hasPreviousMessages?: boolean;
    onLoadPreviousMessages?: () => void;
    /** Rating block configuration (for CSAT or other feedback use cases) - renders after messages list */
    ratingBlockProps?: RatingBlockProps;
    /** Action popup configuration - applies to all action popups */
    actionPopupProps?: MessageListActionPopupConfig;
    /**
     * Enable windowed rendering via react-window for very large histories.
     * Off by default to preserve the existing rendering/scroll behavior.
     */
    virtualized?: boolean;
    /** Persistent notice displayed above the scrolling messages. */
    persistentAlert?: ReactNode;
    /** Last scrollable row rendered after all messages. */
    footerContent?: React.ReactNode;
};

export function MessageList<TContent extends TMessageContent = never>(
    props: MessageListProps<TContent>,
) {
    const {persistentAlert} = props;
    const List = props.virtualized ? VirtualizedMessageList<TContent> : PlainMessageList<TContent>;
    const externalScroll = props.scrollMode === 'external' && !props.virtualized;
    const showScrollToBottomButton = Boolean(
        props.showScrollToBottomButton && props.scrollMode !== 'external',
    );
    const hasAlert =
        persistentAlert !== null &&
        persistentAlert !== undefined &&
        typeof persistentAlert !== 'boolean' &&
        persistentAlert !== '';

    const list = <List {...props} showScrollToBottomButton={showScrollToBottomButton} />;
    // Keep the frame while an opted-in caller toggles the alert between content and null.
    if (!showScrollToBottomButton && !('persistentAlert' in props)) {
        return list;
    }

    return (
        <div className={b('scroll-frame')}>
            {hasAlert && (
                <div className={b('persistent-alert', {sticky: externalScroll})}>
                    {persistentAlert}
                </div>
            )}
            {list}
        </div>
    );
}

function PlainMessageList<TContent extends TMessageContent = never>({
    messages,
    scrollPositionRef,
    scrollMode = 'internal',
    autoScroll,
    showScrollToBottomButton,
    messageRendererRegistry,
    thinkingMessageView,
    transformOptions,
    shouldParseIncompleteMarkdown,
    mermaidOptions,
    openMarkdownLinksInNewTab,
    mdxProps,
    showActionsOnHover,
    showTimestamp,
    showAvatar,
    userActions,
    assistantActions,
    renderAssistantFooter,
    userExtraInfo: UserExtraInfo,
    assistantExtraInfo: AssistantExtraInfo,
    loaderStatuses = ['submitted', 'streaming_loading'],
    className,
    qa,
    status,
    errorMessage,
    loaderMessage,
    withLoaderShimmer,
    onRetry,
    hasPreviousMessages = false,
    onLoadPreviousMessages,
    ratingBlockProps,
    actionPopupProps,
    footerContent,
}: MessageListProps<TContent>) {
    const isStreaming = status === 'streaming' || status === 'streaming_loading';
    const isSubmitted = status === 'submitted';
    const showLoader = status && loaderStatuses.includes(status);

    // Use popup hook for managing popup state
    const {popupState, handleActionPopup, handlePopupOpenChange, showActionPopup} = usePopup<
        TContent,
        TMessageMetadata
    >();

    const {containerRef, scrollToLatest} = useSmartScroll<HTMLDivElement>({
        isStreaming: isStreaming || isSubmitted,
        messagesCount: messages.length,
        status,
        scrollPositionRef,
        autoScroll,
    });

    // Preserve scroll position when older messages are loaded
    useScrollPreservation(containerRef, messages.length, messages);

    const isNotCompleted = isSubmitted || isStreaming;

    const list = (
        <div
            ref={scrollMode === 'internal' ? containerRef : undefined}
            tabIndex={showScrollToBottomButton ? -1 : undefined}
            style={scrollMode === 'external' ? {overflow: 'visible', flex: 'none'} : undefined}
            className={b(null, className)}
            data-qa={qa ?? MessageListQa.Root}
        >
            {hasPreviousMessages && (
                <IntersectionContainer
                    onIntersect={onLoadPreviousMessages}
                    className={b('load-trigger')}
                >
                    <Loader view="loading" />
                </IntersectionContainer>
            )}
            <div className={b('messages')} data-qa={qa ? `${qa}-messages` : MessageListQa.Messages}>
                {messages.map((message, index) => (
                    <MessageItem<TContent>
                        key={message.id || `message-${index}`}
                        message={message}
                        suppressActions={index === messages.length - 1 && isNotCompleted}
                        showActionsOnHover={
                            showActionsOnHover &&
                            !isActionPopupOpenForMessage(popupState, message.id)
                        }
                        messageRendererRegistry={messageRendererRegistry}
                        thinkingMessageView={thinkingMessageView}
                        transformOptions={transformOptions}
                        shouldParseIncompleteMarkdown={shouldParseIncompleteMarkdown}
                        mermaidOptions={mermaidOptions}
                        openMarkdownLinksInNewTab={openMarkdownLinksInNewTab}
                        mdxOptions={mdxProps?.mdxOptions}
                        getMarkdownExtraProps={mdxProps?.getMarkdownExtraProps}
                        getMdxContext={mdxProps?.getMdxContext}
                        showTimestamp={showTimestamp}
                        showAvatar={showAvatar}
                        userActions={userActions}
                        assistantActions={assistantActions}
                        renderAssistantFooter={renderAssistantFooter}
                        userExtraInfo={UserExtraInfo}
                        assistantExtraInfo={AssistantExtraInfo}
                        onActionPopup={handleActionPopup}
                    />
                ))}
            </div>
            <MessageListFooter
                showLoader={showLoader}
                status={status}
                errorMessage={errorMessage}
                loaderMessage={loaderMessage}
                withLoaderShimmer={withLoaderShimmer}
                onRetry={onRetry}
                ratingBlockProps={ratingBlockProps}
                actionPopupProps={actionPopupProps}
                qa={qa}
                showActionPopup={showActionPopup}
                popupState={popupState}
                onPopupOpenChange={handlePopupOpenChange}
            />
            {footerContent !== undefined && footerContent !== null && (
                <div className={b('footer-content')}>{footerContent}</div>
            )}
        </div>
    );

    return (
        <>
            {list}
            {showScrollToBottomButton && (
                <MessageListScrollToBottom
                    viewport={containerRef}
                    streaming={isStreaming}
                    onScrollToLatest={scrollToLatest}
                />
            )}
        </>
    );
}

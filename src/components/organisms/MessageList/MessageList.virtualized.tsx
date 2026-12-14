import {useCallback, useEffect, useMemo} from 'react';

import {useVirtualStickToBottom} from '../../../hooks';
import type {TChatMessage, TMessageContent, TMessageMetadata} from '../../../types/messages';
import {block} from '../../../utils/cn';
import {IntersectionContainer} from '../../atoms/IntersectionContainer';
import {Loader} from '../../atoms/Loader';

import {MeasuredMessageList, type MessageRowComponentProps} from './MeasuredMessageList';
import {MessageItem, type MessageItemConfig} from './MessageItem';
import {type MessageListProps, MessageListQa} from './MessageList';
import {MessageListFooter} from './MessageListFooter';
import {MessageListScrollToBottom} from './MessageListScrollToBottom';
import {getMessageAnchor} from './messageAnchor';
import {type PopupState, isActionPopupOpenForMessage, usePopup} from './usePopup';

const b = block('message-list');

/** Estimated row height used before a row has been measured (and for SSR). */
const DEFAULT_ROW_HEIGHT = 80;
/** Extra rows rendered outside the viewport to reduce flicker while scrolling. */
const OVERSCAN_COUNT = 5;

type MessageRowProps = {
    messages: TChatMessage<TMessageContent, TMessageMetadata>[];
    /** Whether the current response is still streaming/submitted (hide actions on last row). */
    isNotCompleted: boolean;
    /** Number of non-message rows before the messages (the load-more trigger). */
    headerOffset: number;
    hasPreviousMessages: boolean;
    onLoadPreviousMessages?: () => void;
    popupState: PopupState;
    config: MessageItemConfig<TMessageContent>;
    footerContent?: React.ReactNode;
};

function MessageRow({
    index,
    style,
    ariaAttributes,
    messages,
    isNotCompleted,
    headerOffset,
    hasPreviousMessages,
    onLoadPreviousMessages,
    popupState,
    config,
    footerContent,
}: MessageRowComponentProps<MessageRowProps>) {
    // Header row: the "load previous messages" intersection trigger.
    if (hasPreviousMessages && index === 0) {
        return (
            <div style={style} {...ariaAttributes}>
                <IntersectionContainer
                    onIntersect={onLoadPreviousMessages}
                    className={b('load-trigger')}
                >
                    <Loader view="loading" />
                </IntersectionContainer>
            </div>
        );
    }

    const messageIndex = index - headerOffset;
    const message = messages[messageIndex];
    if (!message) {
        if (messageIndex === messages.length && footerContent !== undefined) {
            return (
                <div style={style} {...ariaAttributes}>
                    <div className={b('footer-content')}>{footerContent}</div>
                </div>
            );
        }
        return <div style={style} {...ariaAttributes} />;
    }

    const isLast = messageIndex === messages.length - 1;

    return (
        <div style={style} {...ariaAttributes}>
            <div className={b('row')}>
                <MessageItem
                    message={message}
                    suppressActions={isLast && isNotCompleted}
                    {...config}
                    showActionsOnHover={
                        Boolean(config.showActionsOnHover) &&
                        !isActionPopupOpenForMessage(popupState, message.id)
                    }
                />
            </div>
        </div>
    );
}

export function VirtualizedMessageList<TContent extends TMessageContent = never>({
    messages,
    scrollPositionRef,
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
    const isNotCompleted = isSubmitted || isStreaming;
    const showLoader = status && loaderStatuses.includes(status);

    const {popupState, handleActionPopup, handlePopupOpenChange, showActionPopup} = usePopup<
        TContent,
        TMessageMetadata
    >();

    const headerOffset = hasPreviousMessages ? 1 : 0;
    const hasFooterContent = footerContent !== undefined && footerContent !== null;
    const footerOffset = hasFooterContent ? 1 : 0;
    const rowCount = messages.length + headerOffset + footerOffset;

    const config = useMemo<MessageItemConfig<TContent>>(
        () => ({
            messageRendererRegistry,
            thinkingMessageView,
            transformOptions,
            shouldParseIncompleteMarkdown,
            mermaidOptions,
            openMarkdownLinksInNewTab,
            mdxOptions: mdxProps?.mdxOptions,
            getMarkdownExtraProps: mdxProps?.getMarkdownExtraProps,
            getMdxContext: mdxProps?.getMdxContext,
            showActionsOnHover,
            showTimestamp,
            showAvatar,
            userActions,
            assistantActions,
            renderAssistantFooter,
            userExtraInfo: UserExtraInfo,
            assistantExtraInfo: AssistantExtraInfo,
            onActionPopup: handleActionPopup,
        }),
        [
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
            UserExtraInfo,
            AssistantExtraInfo,
            renderAssistantFooter,
            handleActionPopup,
        ],
    );

    const rowProps = useMemo<MessageRowProps>(
        () => ({
            messages: messages as TChatMessage<TMessageContent, TMessageMetadata>[],
            isNotCompleted,
            headerOffset,
            hasPreviousMessages,
            onLoadPreviousMessages,
            popupState,
            config: config as unknown as MessageItemConfig<TMessageContent>,
            footerContent: hasFooterContent ? footerContent : undefined,
        }),
        [
            messages,
            isNotCompleted,
            headerOffset,
            hasPreviousMessages,
            onLoadPreviousMessages,
            popupState,
            config,
            hasFooterContent,
            footerContent,
        ],
    );

    const {listRef, isPrepending, scrollElement, scrollToLatest} = useVirtualStickToBottom({
        messageIds: messages.map(getMessageAnchor),
        rowCount,
        scrollPositionRef,
        autoScroll,
        isStreaming: isNotCompleted,
        status,
        messagesCount: messages.length,
        firstMessageId: messages[0]?.id,
        headerOffset,
        // The last message reference changes on every streamed token, so it pins the view to the
        // growing last row even while react-window keeps the same set of rows mounted.
        streamingSignal: isNotCompleted ? messages[messages.length - 1] : undefined,
        trailingContentSignal: footerOffset,
    });

    useEffect(() => {
        if (
            popupState.open &&
            popupState.messageId !== null &&
            !messages.some((message) => message.id === popupState.messageId)
        ) {
            handlePopupOpenChange(false);
        }
    }, [messages, popupState.open, popupState.messageId, handlePopupOpenChange]);

    // Close a popup whose anchor row scrolls out of view (react-window unmounts off-screen rows,
    // detaching the popup's anchor element).
    const onRowsRendered = useCallback(
        (visibleRows: {startIndex: number; stopIndex: number}) => {
            if (!popupState.open || popupState.messageId === null) {
                return;
            }
            const messageIndex = messages.findIndex(
                (message) => message.id === popupState.messageId,
            );
            // Anchor message no longer in the list - its row is gone, so close the popup.
            if (messageIndex === -1) {
                handlePopupOpenChange(false);
                return;
            }
            const anchorIndex = messageIndex + headerOffset;
            if (anchorIndex < visibleRows.startIndex || anchorIndex > visibleRows.stopIndex) {
                handlePopupOpenChange(false);
            }
        },
        [popupState.open, popupState.messageId, messages, headerOffset, handlePopupOpenChange],
    );

    const list = (
        <div className={b({virtualized: true}, className)} data-qa={qa ?? MessageListQa.Root}>
            {isPrepending && (
                <div className={b('shimmer')} aria-hidden="true">
                    {Array.from({length: 6}, (_, i) => (
                        <div key={i} className={b('shimmer-row', {assistant: i % 2 === 1})} />
                    ))}
                </div>
            )}
            <MeasuredMessageList<MessageRowProps>
                className={b('list')}
                tabIndex={showScrollToBottomButton ? -1 : undefined}
                listRef={listRef}
                rowComponent={MessageRow}
                rowCount={rowCount}
                defaultRowHeight={DEFAULT_ROW_HEIGHT}
                rowKeys={[
                    ...(hasPreviousMessages ? ['header'] : []),
                    ...messages.map((message, index) =>
                        message.id === undefined ? `index:${index}` : `message:${message.id}`,
                    ),
                    ...(hasFooterContent ? ['footer'] : []),
                ]}
                rowVersions={[
                    ...(hasPreviousMessages ? [onLoadPreviousMessages] : []),
                    ...messages,
                    ...(hasFooterContent ? [footerContent] : []),
                ]}
                rowProps={rowProps}
                overscanCount={OVERSCAN_COUNT}
                onRowsRendered={onRowsRendered}
                data-qa={qa ? `${qa}-messages` : MessageListQa.Messages}
            />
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
        </div>
    );

    return (
        <>
            {list}
            {showScrollToBottomButton && scrollElement && !isPrepending && (
                <MessageListScrollToBottom
                    viewport={scrollElement}
                    streaming={isStreaming}
                    onScrollToLatest={scrollToLatest}
                />
            )}
        </>
    );
}

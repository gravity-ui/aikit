import {
    type CSSProperties,
    Fragment,
    type ReactNode,
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import {ArrowLeft, CommentPlus} from '@gravity-ui/icons';
import {
    Alert,
    Button,
    Icon,
    MobileProvider,
    Portal,
    useForkRef,
    useMobile,
} from '@gravity-ui/uikit';

import {getMascotAnimationType, useKeyboardViewportFit} from '../../../hooks';
import {ChatViewActivityContext} from '../../../hooks/ChatViewActivity';
import {useChatActivity} from '../../../hooks/useChatActivity';
import {getControlIconSize} from '../../../hooks/useMobileControlSize';
import type {ChatType} from '../../../types/chat';
import type {TSuggestionContext} from '../../../types/messages';
import {block} from '../../../utils/cn';
import {getMascotNode, resolveMascotAssets, resolveMascotCollection} from '../../../utils/mascot';
import {ActionButton} from '../../atoms/ActionButton';
import {Disclaimer} from '../../atoms/Disclaimer';
import {Header, HeaderAction, type HeaderProps} from '../../organisms/Header';
import {i18n as headerI18n} from '../../organisms/Header/i18n';
import {
    PromptInput,
    type PromptInputHandle,
    type PromptInputProps,
} from '../../organisms/PromptInput';
import {PromptDraftContext, usePromptDrafts} from '../../organisms/PromptInput/promptDrafts';
import {ChatContent} from '../../templates/ChatContent/ChatContent';
import {History} from '../../templates/History';

import {ChatExportDialog} from './ChatExportDialog';
import {ChatLayout} from './ChatLayout';
import {createGravityMascots} from './GravityMascot';
import {HistoryResizer, useHistoryResize} from './HistoryResizer';
import {
    normalizeChatContainerQa,
    resolveChatContainerQa,
    resolveChatContainerRootQa,
    resolveHeaderMenuItemQa,
} from './chatContainerQa';
import {i18n} from './i18n';
import type {ChatContainerProps, ChatContainerTexts, MascotConfig} from './types';
import {useChatContainer} from './useChatContainer';
import {useChatContainerMascot} from './useChatContainerMascot';
import {useChatExport} from './useChatExport';
import {useChatExportFeedbackPosition} from './useChatExportFeedbackPosition';
import {useChatScreenNavigation} from './useChatScreenNavigation';
import {useKeyboardLayoutFit} from './useKeyboardLayoutFit';

import './ChatContainer.scss';

const b = block('chat-container');
const MIN_HISTORY_SIDEBAR_LAYOUT_WIDTH = 720;
const DEFAULT_MASCOT_CONFIG: MascotConfig = {};

type NormalizedChatContainerQa = ReturnType<typeof normalizeChatContainerQa>;

function toSuggestionContext(
    id?: string,
    data?: Record<string, unknown>,
): TSuggestionContext | undefined {
    if (!id && !data) {
        return undefined;
    }

    return {
        ...(id && {id}),
        ...(data && {data}),
    };
}

function mergePromptInputSuggestionsProps(
    fromProps: PromptInputProps['suggestionsProps'] | undefined,
    textsSuggestTitle: ReactNode | undefined,
): PromptInputProps['suggestionsProps'] | undefined {
    const hasSuggestionsFromProps = Boolean(fromProps);
    const hasSuggestTitleFromTexts = textsSuggestTitle !== undefined;
    if (!hasSuggestionsFromProps && !hasSuggestTitleFromTexts) {
        return undefined;
    }
    return {
        ...fromProps,
        suggestTitle: textsSuggestTitle ?? fromProps?.suggestTitle,
    };
}

function buildFinalPromptInputHeaderProps(args: {
    headerProps: NonNullable<ChatContainerProps['promptInputProps']>['headerProps'];
    contextItems: ChatContainerProps['contextItems'];
    showContextIndicator: ChatContainerProps['showContextIndicator'];
    contextIndicatorProps: ChatContainerProps['contextIndicatorProps'];
    qa: string | undefined;
}): NonNullable<ChatContainerProps['promptInputProps']>['headerProps'] {
    const {headerProps, contextItems, showContextIndicator, contextIndicatorProps, qa} = args;

    // topContent replaces the default header entirely, so context-related
    // props are not allowed (and would be ignored) alongside it
    if (headerProps?.topContent) {
        return {topContent: headerProps.topContent, qa};
    }

    return {
        contextItems,
        showContextIndicator: showContextIndicator ?? headerProps?.showContextIndicator,
        contextIndicatorProps: contextIndicatorProps ?? headerProps?.contextIndicatorProps,
        qa,
    };
}

function buildFinalPromptInputProps(args: {
    t: ReturnType<typeof i18n.useTranslation>['t'];
    promptInputProps: ChatContainerProps['promptInputProps'];
    onSendMessage: ChatContainerProps['onSendMessage'];
    onCancel: ChatContainerProps['onCancel'];
    status: ChatContainerProps['status'];
    contextItems: ChatContainerProps['contextItems'];
    showContextIndicator: ChatContainerProps['showContextIndicator'];
    contextIndicatorProps: ChatContainerProps['contextIndicatorProps'];
    texts: ChatContainerTexts;
    focusOnRemount: boolean;
    commandsResetKey: string | number;
    qaMap: NormalizedChatContainerQa;
    onValueChange?: (value: string) => void;
}) {
    const {
        t,
        promptInputProps,
        onSendMessage,
        onCancel,
        status,
        contextItems,
        showContextIndicator,
        contextIndicatorProps,
        texts: textsArg,
        focusOnRemount,
        commandsResetKey,
        qaMap,
        onValueChange,
    } = args;

    const texts = textsArg ?? {};

    const {
        autoFocusOnNewChat: _autoFocusOnNewChat,
        autoFocusOnChatSelect: _autoFocusOnChatSelect,
        ...restBodyProps
    } = promptInputProps?.bodyProps ?? {};

    const suggestionsProps = mergePromptInputSuggestionsProps(
        promptInputProps?.suggestionsProps,
        texts.promptSuggestTitle,
    );

    return {
        ...promptInputProps,
        commandsResetKey,
        onValueChange:
            onValueChange || promptInputProps?.onValueChange
                ? (value: string) => {
                      onValueChange?.(value);
                      promptInputProps?.onValueChange?.(value);
                  }
                : undefined,
        qa: resolveChatContainerQa(qaMap, 'promptInput', 'prompt-input') ?? promptInputProps?.qa,
        onSend: onSendMessage,
        onCancel,
        status,
        suggestionsProps,
        headerProps: buildFinalPromptInputHeaderProps({
            headerProps: promptInputProps?.headerProps,
            contextItems,
            showContextIndicator,
            contextIndicatorProps,
            qa:
                resolveChatContainerQa(qaMap, 'promptInputHeader', 'prompt-input-header') ??
                promptInputProps?.headerProps?.qa,
        }),
        bodyProps: {
            ...restBodyProps,
            placeholder:
                texts.promptPlaceholder || restBodyProps?.placeholder || t('prompt-placeholder'),
            // The remount that clears the draft on a new or a freshly picked chat also puts the
            // cursor in the field by default. When drafts are restored, explicit autofocus
            // preferences still take precedence, especially on devices with a touch keyboard.
            autoFocus: restBodyProps?.autoFocus ?? focusOnRemount,
            qa:
                resolveChatContainerQa(qaMap, 'promptInputBody', 'prompt-input-body') ??
                restBodyProps?.qa,
        },
        footerProps: {
            ...promptInputProps?.footerProps,
            submitButtonTooltipSend:
                texts?.submitSendTooltip ?? promptInputProps?.footerProps?.submitButtonTooltipSend,
            submitButtonTooltipCancel:
                texts?.submitCancelTooltip ??
                promptInputProps?.footerProps?.submitButtonTooltipCancel,
            submitButtonCancelableText:
                texts?.submitButtonCancelableText ??
                promptInputProps?.footerProps?.submitButtonCancelableText,
            qa:
                resolveChatContainerQa(qaMap, 'promptInputFooter', 'prompt-input-footer') ??
                promptInputProps?.footerProps?.qa,
            submitButtonQa:
                resolveChatContainerQa(qaMap, 'submitButton', 'submit-button') ??
                promptInputProps?.footerProps?.submitButtonQa,
        },
    };
}

/**
 * ChatContainer - fully assembled chat component, the main exportable component of the library.
 * Integrates Header, ChatContent, History and manages their state.
 *
 * @param props - component props
 * @returns React component
 */
export function ChatContainer(props: ChatContainerProps) {
    const {t} = i18n.useTranslation();
    const {t: headerT} = headerI18n.useTranslation();
    const {
        chats = [],
        messages = [],
        onSendMessage,
        onDeleteChat,
        onCancel,
        onRetry,
        status = 'ready',
        error = null,
        showActionsOnHover = false,
        contextItems = [],
        showContextIndicator,
        contextIndicatorProps,
        transformOptions,
        shouldParseIncompleteMarkdown,
        mermaidOptions,
        openMarkdownLinksInNewTab,
        mdxProps,
        messageListConfig,
        autoScroll,
        showMascot = false,
        mascotConfig: customMascotConfig,
        headerProps = {},
        contentProps = {},
        emptyContainerProps = {},
        promptInputProps = {},
        disclaimerProps = {},
        historyProps = {},
        historyLayout = 'popup',
        historySidebarResize,
        showHistory = true,
        welcomeConfig,
        texts = {},
        hideTitleOnEmptyChat = false,
        isMobile: isMobileProp,
        adjustToKeyboard = true,
        floatingHeader = false,
        className,
        headerClassName,
        contentClassName,
        footerClassName,
        qa,
    } = props;

    const {t: screenT} = i18n.useTranslation();
    const navigation = useChatScreenNavigation(props);
    const trackScrollRef = useRef(false);
    if (props.screens?.length) {
        trackScrollRef.current = true;
    }
    const isChatVisible = navigation.current === 'chat';
    const isMobileContext = useMobile();
    const isMobile = isMobileProp ?? isMobileContext;

    const rootRef = useRef<HTMLDivElement>(null);
    const [layoutWidth, setLayoutWidth] = useState(0);
    const hasHistorySidebarSpace = layoutWidth >= MIN_HISTORY_SIDEBAR_LAYOUT_WIDTH;
    const [isHistorySidebarExpanded, setIsHistorySidebarExpanded] = useState(true);
    const canUseHistorySidebar = showHistory && historyLayout === 'adaptive' && !isMobile;
    const isHistorySidebarLayout = canUseHistorySidebar && hasHistorySidebarSpace && isChatVisible;
    const showHistorySidebar = isHistorySidebarLayout && isHistorySidebarExpanded;
    const resizeEnabled = canUseHistorySidebar && Boolean(historySidebarResize);
    const resize = useHistoryResize(historySidebarResize, layoutWidth);
    const onHistoryToggle = headerProps.onHistoryToggle;

    const handleHistorySidebarToggle = useCallback(() => {
        const expanded = !isHistorySidebarExpanded;
        setIsHistorySidebarExpanded(expanded);
        onHistoryToggle?.(expanded);
    }, [isHistorySidebarExpanded, onHistoryToggle]);

    useLayoutEffect(() => {
        const root = rootRef.current;
        if (!canUseHistorySidebar || !root) {
            setLayoutWidth(0);
            return undefined;
        }
        const measure = () => {
            const width = root.clientWidth;
            const wideWidth = resizeEnabled ? width : MIN_HISTORY_SIDEBAR_LAYOUT_WIDTH;
            setLayoutWidth(width < MIN_HISTORY_SIDEBAR_LAYOUT_WIDTH ? 0 : wideWidth);
        };

        measure();
        if (typeof ResizeObserver === 'undefined') {
            return undefined;
        }
        const observer = new ResizeObserver(measure);
        observer.observe(root);
        return () => observer.disconnect();
    }, [canUseHistorySidebar, resizeEnabled]);

    const headerRef = useRef<HTMLDivElement>(null);
    const footerRef = useRef<HTMLDivElement>(null);
    const viewportProbeRef = useRef<HTMLDivElement>(null);
    const isKeyboardTracked = isMobile && adjustToKeyboard;
    // Keeps the footer (prompt input + disclaimer) above the on-screen keyboard on iOS Safari,
    // where the layout viewport stays full-height while the keyboard is open.
    const {isKeyboardOpen, maxHeight} = useKeyboardViewportFit(rootRef, isKeyboardTracked, {
        viewportProbeRef,
    });
    // Measured at all times, not only while the keyboard is open: otherwise the field grows by
    // its own row counter while the keyboard is away, and by the next time it comes back the
    // field is already taller than the space left, with the cap long gone.
    const {promptInputMaxHeight, isHeroFitting} = useKeyboardLayoutFit(
        rootRef,
        headerRef,
        footerRef,
        isKeyboardTracked && isChatVisible,
    );

    const hookState = useChatContainer(props);
    const {draft, removeDraft} = usePromptDrafts(
        Boolean(props.preserveDrafts),
        hookState.activeChat?.id,
        promptInputProps?.initialValue,
        props.draftStorage,
    );
    const chatActivity = useChatActivity(props.chatActivity?.store, {
        chatId: hookState.activeChat?.id,
        isPanelVisible: isChatVisible && (props.chatActivity?.isPanelVisible ?? false),
        renderedResponseId: props.chatActivity?.renderedResponseId,
    });

    const chatExport = useChatExport({
        conversationKey: hookState.chatExportKey,
        chatId: props.activeChat?.id,
        messages,
        status,
        config: props.chatExport,
    });
    const exportFeedbackPosition = useChatExportFeedbackPosition(
        rootRef,
        Boolean(chatExport.notice),
    );
    const exportFeedback = chatExport.notice && (
        <Portal>
            <div className={b('export-overlay')} style={exportFeedbackPosition}>
                <div role="status" className={b('export-feedback')}>
                    <Alert
                        theme={chatExport.notice.error ? 'danger' : 'success'}
                        message={chatExport.notice.text}
                        onClose={chatExport.dismissNotice}
                    />
                </div>
            </div>
        </Portal>
    );

    const mascotConfig = customMascotConfig ?? (showMascot ? DEFAULT_MASCOT_CONFIG : undefined);
    const mascotState = useChatContainerMascot({
        config: mascotConfig,
        showMascot,
        view: hookState.chatContentView === 'empty' ? 'hero' : 'chat',
        status,
        messagesCount: messages.length,
        activeChatId: hookState.activeChat?.id,
        promptInputKey: hookState.promptInputKey,
    });

    const promptApiRef = useRef<PromptInputHandle>(null);
    const mergedPromptApiRef = useForkRef(promptApiRef, promptInputProps?.apiRef);
    const promptInputRef = useRef<HTMLTextAreaElement>(null);
    const mergedPromptInputRef = useForkRef(promptInputRef, promptInputProps?.bodyProps?.inputRef);
    const focusPromptInput = useCallback(() => promptInputRef.current?.focus(), []);

    const wrappedOnSendMessage = useCallback(
        async (...args: Parameters<typeof onSendMessage>) => {
            mascotState.notifyActivity();
            return onSendMessage(...args);
        },
        [mascotState.notifyActivity, onSendMessage],
    );
    const wrappedOnCancel = useMemo(() => {
        if (!onCancel) {
            return undefined;
        }
        return async () => {
            await onCancel();
            mascotState.handleCancelResolved();
        };
    }, [mascotState.handleCancelResolved, onCancel]);
    const wrappedOnRetry = useMemo(() => {
        if (!onRetry) {
            return undefined;
        }
        return () => {
            mascotState.notifyActivity();
            onRetry();
        };
    }, [mascotState.notifyActivity, onRetry]);

    const resolvedMascotAssets = useMemo(
        () => resolveMascotAssets(mascotConfig?.defaultAssets, mascotConfig?.assets),
        [mascotConfig?.assets, mascotConfig?.defaultAssets],
    );
    const resolvedMascots = useMemo(
        () =>
            resolveMascotCollection(
                resolveMascotCollection(
                    showMascot ? createGravityMascots(mascotConfig?.builtIn) : undefined,
                    mascotConfig?.defaultMascots,
                ),
                mascotConfig?.mascots,
            ),
        [showMascot, mascotConfig?.builtIn, mascotConfig?.defaultMascots, mascotConfig?.mascots],
    );
    const mascotView = hookState.chatContentView === 'empty' ? 'hero' : 'chat';
    const mascotNode = useMemo(() => {
        if (!mascotConfig) {
            return undefined;
        }
        if (mascotView === 'hero' && mascotConfig.showOnWelcome === false) {
            return undefined;
        }
        if (mascotView === 'chat' && mascotConfig.showInChat === false) {
            return undefined;
        }
        const node = mascotConfig.renderMascot
            ? mascotConfig.renderMascot({
                  view: mascotView,
                  state: mascotState.state,
                  animationType: getMascotAnimationType(mascotState.state),
                  assets: resolvedMascotAssets,
              })
            : getMascotNode(resolvedMascots, mascotView, mascotState.state);
        if (node === undefined || node === null) {
            return undefined;
        }
        return <div className={b('mascot', {view: mascotView})}>{node}</div>;
    }, [mascotConfig, mascotState.state, mascotView, resolvedMascotAssets, resolvedMascots]);

    const qaMap = useMemo(() => normalizeChatContainerQa(qa), [qa]);

    // Collect i18n texts with overrides
    const activeChat = hookState.activeChat;
    const rename = historyProps.rename;
    const activeChatName =
        rename && activeChat
            ? (rename.names?.get(activeChat.id) ??
              chats.find((chat) => chat.id === activeChat.id)?.name ??
              activeChat.name)
            : activeChat?.name;

    const headerTitle = useMemo(
        () => texts.headerTitle || headerProps.title || activeChatName || t('header-default-title'),
        [texts.headerTitle, headerProps.title, activeChatName, t],
    );

    // Determine if chat is empty
    const isChatEmpty = hookState.chatContentView === 'empty';

    // Calculate showTitle based on hideTitleOnEmptyChat option
    const showTitle = useMemo(() => {
        // If explicit showTitle is provided in headerProps, use it
        if (headerProps.showTitle !== undefined) {
            return headerProps.showTitle;
        }
        // If hideTitleOnEmptyChat is enabled, show title only when chat has messages
        if (hideTitleOnEmptyChat && isChatEmpty) {
            return false;
        }
        return true;
    }, [hideTitleOnEmptyChat, isChatEmpty, headerProps.showTitle]);

    const moveNewChatToHistory =
        showHistorySidebar && hookState.baseActions.includes(HeaderAction.NewChat);
    const newChatLabel =
        texts.headerNewChatTooltip ??
        headerProps.actionTooltipTexts?.[HeaderAction.NewChat] ??
        headerT('action-tooltip-newChat');
    const newChatButton = useRef<HTMLButtonElement | null>(null);
    const restoreNewChatFocus = useRef(false);
    const trackNewChatButton = useCallback((button: HTMLButtonElement | null) => {
        const previous = newChatButton.current;
        if (!button && previous) {
            restoreNewChatFocus.current = previous.ownerDocument.activeElement === previous;
        }
        newChatButton.current = button;
    }, []);
    const newChatButtonRef = useForkRef(trackNewChatButton, headerProps.newChatButtonRef);

    useLayoutEffect(() => {
        const button = newChatButton.current;
        // Focus may already have moved to another control during the same commit.
        if (
            restoreNewChatFocus.current &&
            button &&
            button.ownerDocument.activeElement === button.ownerDocument.body
        ) {
            button.focus({preventScroll: true});
        }
        restoreNewChatFocus.current = false;
    });

    // Build props for Header
    const finalHeaderProps = useMemo<HeaderProps>(() => {
        const actionQa: Partial<Record<HeaderAction, string>> = {
            ...headerProps.actionQa,
        };
        const setHeaderActionQa = (
            action: HeaderAction,
            key: 'headerNewChat' | 'headerHistory' | 'headerFolding' | 'headerClose',
            suffix: string,
        ) => {
            const resolved = resolveChatContainerQa(qaMap, key, suffix);
            if (resolved !== undefined) {
                actionQa[action] = resolved;
            }
        };
        setHeaderActionQa(HeaderAction.NewChat, 'headerNewChat', 'header-action-newChat');
        setHeaderActionQa(HeaderAction.History, 'headerHistory', 'header-action-history');
        setHeaderActionQa(HeaderAction.Folding, 'headerFolding', 'header-action-folding');
        setHeaderActionQa(HeaderAction.Close, 'headerClose', 'header-action-close');

        const actionTooltipTexts: NonNullable<HeaderProps['actionTooltipTexts']> = {
            [HeaderAction.NewChat]: newChatLabel,
            [HeaderAction.History]:
                texts.headerHistoryTooltip ??
                headerProps.actionTooltipTexts?.[HeaderAction.History],
            [HeaderAction.Close]:
                texts.headerCloseTooltip ?? headerProps.actionTooltipTexts?.[HeaderAction.Close],
            [HeaderAction.Folding]: {
                collapsed:
                    texts.headerFoldingCollapsedTooltip ??
                    headerProps.actionTooltipTexts?.[HeaderAction.Folding]?.collapsed,
                opened:
                    texts.headerFoldingOpenedTooltip ??
                    headerProps.actionTooltipTexts?.[HeaderAction.Folding]?.opened,
            },
        };

        return {
            ...headerProps,
            historyActivity: props.chatActivity
                ? {
                      isGenerating: chatActivity.isGenerating,
                      hasUnread:
                          chatActivity.hasUnread &&
                          Object.entries(chatActivity.chats).some(
                              ([id, activity]) =>
                                  id !== activeChat?.id &&
                                  !activity.isGenerating &&
                                  activity.hasUnread,
                          ),
                  }
                : headerProps.historyActivity,
            title: headerTitle,
            showTitle,
            baseActions: moveNewChatToHistory
                ? hookState.baseActions.filter((action) => action !== HeaderAction.NewChat)
                : hookState.baseActions,
            actionsPlacement: canUseHistorySidebar
                ? {
                      ...headerProps.actionsPlacement,
                      base: {[HeaderAction.History]: 'left', ...headerProps.actionsPlacement?.base},
                  }
                : headerProps.actionsPlacement,
            historySidebarExpanded: isHistorySidebarLayout ? isHistorySidebarExpanded : undefined,
            handleNewChat: hookState.handleNewChat,
            handleHistoryToggle: isHistorySidebarLayout
                ? handleHistorySidebarToggle
                : hookState.handleHistoryToggle,
            handleFolding: hookState.handleFolding,
            handleClose: hookState.handleClose,
            historyButtonRef: hookState.historyButtonRef,
            newChatButtonRef,
            qa: resolveChatContainerQa(qaMap, 'header', 'header') ?? headerProps.qa,
            actionQa,
            actionTooltipTexts,
            menuButtonQa:
                resolveChatContainerQa(qaMap, 'headerMenuButton', 'header-menu-button') ??
                headerProps.menuButtonQa,
            menuButtonTooltip: texts.headerMenuTooltip ?? headerProps.menuButtonTooltip,
            menuItemQa: resolveHeaderMenuItemQa(
                qaMap,
                headerProps.menuItems,
                headerProps.menuItemQa,
            ),
        };
    }, [
        headerTitle,
        props.chatActivity,
        activeChat?.id,
        chatActivity,
        showTitle,
        canUseHistorySidebar,
        isHistorySidebarLayout,
        isHistorySidebarExpanded,
        handleHistorySidebarToggle,
        hookState.baseActions,
        moveNewChatToHistory,
        hookState.handleNewChat,
        hookState.handleHistoryToggle,
        hookState.handleFolding,
        hookState.handleClose,
        hookState.historyButtonRef,
        headerProps,
        qaMap,
        newChatButtonRef,
        newChatLabel,
        texts.headerHistoryTooltip,
        texts.headerCloseTooltip,
        texts.headerFoldingCollapsedTooltip,
        texts.headerFoldingOpenedTooltip,
        texts.headerMenuTooltip,
    ]);

    // Build props for EmptyContainer
    const finalEmptyContainerProps = useMemo(() => {
        const {showDefaultTitle = true, showDefaultDescription = true} = welcomeConfig || {};

        return {
            ...emptyContainerProps,
            qa:
                resolveChatContainerQa(qaMap, 'emptyState', 'empty-state') ??
                emptyContainerProps.qa,
            image: welcomeConfig?.image,
            title:
                texts.emptyStateTitle ??
                welcomeConfig?.title ??
                emptyContainerProps.title ??
                (showDefaultTitle ? t('empty-state-title') : undefined),
            description:
                texts.emptyStateDescription ??
                welcomeConfig?.description ??
                emptyContainerProps.description ??
                (showDefaultDescription ? t('empty-state-description') : undefined),
            suggestionTitle:
                texts.emptyStateSuggestionsTitle ??
                welcomeConfig?.suggestionTitle ??
                emptyContainerProps.suggestionTitle,
            suggestions: welcomeConfig?.suggestions,
            alignment: {
                ...emptyContainerProps.alignment,
                ...welcomeConfig?.alignment,
                ...(mascotView === 'hero' &&
                mascotNode &&
                emptyContainerProps.alignment?.hero === undefined &&
                welcomeConfig?.alignment?.hero === undefined
                    ? {hero: 'center' as const}
                    : {}),
            },
            heroContent:
                emptyContainerProps.heroContent ?? (mascotView === 'hero' ? mascotNode : undefined),
            layout: welcomeConfig?.layout ?? emptyContainerProps.layout,
            wrapText: welcomeConfig?.wrapText ?? emptyContainerProps.wrapText,
            showMore: welcomeConfig?.showMore,
            showMoreText:
                texts.emptyStateShowMoreText ??
                welcomeConfig?.showMoreText ??
                emptyContainerProps.showMoreText ??
                t('empty-state-show-more'),
            onSuggestionClick: async (
                content: string,
                suggestionId?: string,
                suggestionData?: Record<string, unknown>,
            ) => {
                const suggestion = toSuggestionContext(suggestionId, suggestionData);

                await promptApiRef.current?.submit({
                    content,
                    ...(suggestion && {suggestion}),
                });
            },
        };
    }, [
        welcomeConfig,
        emptyContainerProps,
        wrappedOnSendMessage,
        qaMap,
        texts.emptyStateTitle,
        texts.emptyStateDescription,
        texts.emptyStateSuggestionsTitle,
        texts.emptyStateShowMoreText,
        mascotNode,
        mascotView,
        t,
    ]);

    // Build props for MessageList
    const messageListProps = useMemo(
        () => ({
            ...messageListConfig,
            autoScroll,
            showScrollToBottomButton: messageListConfig?.showScrollToBottomButton ?? true,
            messages,
            status,
            errorMessage: texts.errorText
                ? {...(messageListConfig?.errorMessage ?? {}), text: texts.errorText}
                : messageListConfig?.errorMessage || (error ? {text: error.message} : undefined),
            onRetry: wrappedOnRetry,
            showActionsOnHover,
            transformOptions,
            shouldParseIncompleteMarkdown,
            mermaidOptions,
            openMarkdownLinksInNewTab,
            mdxProps,
            qa:
                resolveChatContainerQa(qaMap, 'messageList', 'message-list') ??
                messageListConfig?.qa,
            actionPopupProps: {
                ...messageListConfig?.actionPopupProps,
                qa:
                    resolveChatContainerQa(qaMap, 'actionPopup', 'action-popup') ??
                    messageListConfig?.actionPopupProps?.qa,
            },
            footerContent:
                mascotView === 'chat' && mascotNode !== undefined && mascotNode !== null ? (
                    <Fragment>
                        {messageListConfig?.footerContent}
                        {mascotNode}
                    </Fragment>
                ) : (
                    messageListConfig?.footerContent
                ),
        }),
        [
            messages,
            status,
            error,
            wrappedOnRetry,
            showActionsOnHover,
            transformOptions,
            shouldParseIncompleteMarkdown,
            mermaidOptions,
            openMarkdownLinksInNewTab,
            mdxProps,
            messageListConfig,
            autoScroll,
            qaMap,
            texts.errorText,
            mascotNode,
            mascotView,
        ],
    );

    // Draft identity follows controlled selection even when autofocus is disabled.
    const promptKey = draft
        ? JSON.stringify([draft.scope, draft.id, hookState.promptInputKey])
        : hookState.promptInputKey;

    // Build props for PromptInput
    const focusOnSwitch = hookState.activeChat
        ? promptInputProps?.bodyProps?.autoFocusOnChatSelect
        : promptInputProps?.bodyProps?.autoFocusOnNewChat;
    const focusOnRemount = hookState.promptInputKey > 0 && (!draft || focusOnSwitch !== false);
    const finalPromptInputProps = useMemo(
        () =>
            buildFinalPromptInputProps({
                t,
                promptInputProps: {
                    ...promptInputProps,
                    apiRef: mergedPromptApiRef,
                    bodyProps: {...promptInputProps?.bodyProps, inputRef: mergedPromptInputRef},
                },
                onSendMessage: wrappedOnSendMessage,
                onCancel: wrappedOnCancel,
                status,
                contextItems,
                showContextIndicator,
                contextIndicatorProps,
                texts,
                focusOnRemount,
                commandsResetKey: hookState.commandsResetKey,
                qaMap,
                onValueChange: mascotConfig ? mascotState.handleValueChange : undefined,
            }),
        [
            wrappedOnSendMessage,
            wrappedOnCancel,
            status,
            contextItems,
            showContextIndicator,
            contextIndicatorProps,
            promptInputProps,
            mergedPromptApiRef,
            mergedPromptInputRef,
            focusOnRemount,
            hookState.commandsResetKey,
            qaMap,
            texts.promptPlaceholder,
            texts.promptSuggestTitle,
            texts.submitSendTooltip,
            texts.submitCancelTooltip,
            texts.submitButtonCancelableText,
            mascotState.handleValueChange,
            mascotConfig,
            t,
        ],
    );

    // Build props for Disclaimer
    const finalDisclaimerProps = useMemo(() => {
        const disclaimerText = texts.disclaimerText ?? disclaimerProps.text ?? t('disclaimer-text');

        return {
            ...disclaimerProps,
            text: disclaimerText,
            qa: resolveChatContainerQa(qaMap, 'disclaimer', 'disclaimer') ?? disclaimerProps.qa,
        };
    }, [disclaimerProps, qaMap, texts.disclaimerText, t]);

    // Build props for ChatContent
    const finalContentProps = useMemo(
        () => ({
            ...contentProps,
            qa: resolveChatContainerQa(qaMap, 'content', 'content') ?? contentProps.qa,
            view: hookState.chatContentView as 'empty' | 'chat',
            emptyContainerProps: finalEmptyContainerProps,
            messageListProps,
        }),
        [
            hookState.chatContentView,
            finalEmptyContainerProps,
            messageListProps,
            contentProps,
            qaMap,
        ],
    );

    // Build props for History
    const finalHistoryProps = useMemo(
        () => ({
            ...historyProps,
            qa: resolveChatContainerQa(qaMap, 'history', 'history') ?? historyProps.qa,
            chats,
            activityStore: props.chatActivity?.store ?? historyProps.activityStore,
            selectedChat: hookState.activeChat,
            onSelectChat: hookState.handleSelectChat,
            onDeleteChat:
                onDeleteChat && removeDraft
                    ? async (chat: ChatType) => {
                          await onDeleteChat(chat);
                          removeDraft(chat.id);
                      }
                    : onDeleteChat,
            open: hookState.isHistoryOpen,
            onOpenChange: (open: boolean) => {
                historyProps.onOpenChange?.(open);
                hookState.handleHistoryOpenChange(open);
            },
            anchorElement: hookState.historyButtonRef.current,
            emptyPlaceholder:
                texts.historyEmptyPlaceholder ??
                historyProps.emptyPlaceholder ??
                t('history-empty'),
            emptyFilteredPlaceholder:
                texts.historyEmptyFilteredPlaceholder ??
                historyProps.emptyFilteredPlaceholder ??
                t('history-empty-filtered'),
            searchPlaceholder: texts.historySearchPlaceholder ?? historyProps.searchPlaceholder,
        }),
        [
            chats,
            props.chatActivity?.store,
            hookState.activeChat,
            hookState.handleSelectChat,
            onDeleteChat,
            removeDraft,
            hookState.isHistoryOpen,
            hookState.handleHistoryOpenChange,
            hookState.historyButtonRef,
            historyProps,
            qaMap,
            texts.historyEmptyPlaceholder,
            texts.historyEmptyFilteredPlaceholder,
            texts.historySearchPlaceholder,
            t,
        ],
    );

    const previousScreen = useRef('chat');
    const returnFocus = useRef<HTMLElement | null>(null);
    const screenHeadingRef = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const previous = previousScreen.current;
        previousScreen.current = navigation.current;
        if (previous === navigation.current) {
            return;
        }
        if (!isChatVisible) {
            screenHeadingRef.current?.focus({preventScroll: true});
        } else {
            const target = returnFocus.current;
            const fallback = headerRef.current?.querySelector<HTMLElement>('button');
            (target?.isConnected && target.getClientRects().length ? target : fallback)?.focus({
                preventScroll: true,
            });
        }
    }, [navigation.current, isChatVisible]);
    useEffect(() => {
        if (!isChatVisible) {
            hookState.handleHistoryOpenChange(false);
            chatExport.dialogProps.onClose();
        }
    }, [isChatVisible]);
    useEffect(() => {
        if (isHistorySidebarLayout && finalHistoryProps.open) {
            finalHistoryProps.onOpenChange(false);
        }
    }, [isHistorySidebarLayout, finalHistoryProps]);

    const screenMenuItems = (props.screens ?? []).flatMap((screen) => {
        if (screen.enabled === false || !screen.menu) {
            return [];
        }
        return [
            {
                id: `aikit-screen:${screen.id}`,
                label: screen.menu.label,
                icon: screen.menu.icon,
                disabled: navigation.context.pending,
                onClick: () => navigation.context.open(screen.id),
            },
        ];
    });

    const sidebarWidth = resizeEnabled && showHistorySidebar ? resize.width : undefined;
    const rootStyle = useMemo<CSSProperties | undefined>(() => {
        if (
            sidebarWidth === undefined &&
            maxHeight === undefined &&
            promptInputMaxHeight === undefined &&
            isHeroFitting
        ) {
            return undefined;
        }

        return {
            ...(sidebarWidth === undefined
                ? undefined
                : {'--g-aikit-history-sidebar-width': `${sidebarWidth}px`}),
            ...(maxHeight === undefined ? undefined : {maxHeight}),
            ...(promptInputMaxHeight === undefined
                ? undefined
                : {
                      '--g-aikit-prompt-input-body-textarea-max-height': `${promptInputMaxHeight}px`,
                  }),
            ...(isHeroFitting
                ? undefined
                : {'--g-aikit-empty-container-hero-visibility': 'hidden'}),
        } as CSSProperties;
    }, [maxHeight, promptInputMaxHeight, isHeroFitting, sidebarWidth]);

    return (
        <MobileProvider mobile={isMobile}>
            <div
                ref={rootRef}
                onFocusCapture={(event) => {
                    if (isChatVisible && event.target instanceof HTMLElement) {
                        returnFocus.current = event.target.closest('button');
                    }
                }}
                className={b(
                    {
                        mobile: isMobile,
                        'keyboard-open': isKeyboardOpen,
                        'history-sidebar': showHistorySidebar,
                        'floating-header': floatingHeader && isChatVisible,
                    },
                    className,
                )}
                style={rootStyle}
                data-qa={resolveChatContainerRootQa(qaMap)}
            >
                {isKeyboardTracked && (
                    <div className={b('viewport-probe')} ref={viewportProbeRef} aria-hidden />
                )}
                <History
                    {...finalHistoryProps}
                    rename={isChatVisible ? historyProps.rename : undefined}
                    onStartChat={
                        showHistorySidebar &&
                        !finalPromptInputProps.disabled &&
                        !finalPromptInputProps.bodyProps?.disabledInput
                            ? focusPromptInput
                            : undefined
                    }
                    inline={showHistorySidebar}
                    onSidebarClose={() => {
                        hookState.historyButtonRef.current?.focus({preventScroll: true});
                        handleHistorySidebarToggle();
                    }}
                    sidebarAction={
                        moveNewChatToHistory && (
                            <Button
                                view="normal"
                                width="max"
                                size={historyProps.size ?? 'l'}
                                ref={newChatButtonRef}
                                disabled={navigation.context.pending}
                                onClick={hookState.handleNewChat}
                                qa={
                                    finalHeaderProps.actionQa?.[HeaderAction.NewChat] ??
                                    'header-action-newChat'
                                }
                            >
                                <Button.Icon>
                                    <Icon
                                        data={
                                            headerProps.actionIcons?.[HeaderAction.NewChat] ??
                                            CommentPlus
                                        }
                                        size={getControlIconSize(historyProps.size ?? 'l')}
                                    />
                                </Button.Icon>
                                {newChatLabel}
                            </Button>
                        )
                    }
                    open={isChatVisible && !isHistorySidebarLayout && finalHistoryProps.open}
                />
                {showHistorySidebar && resizeEnabled && (
                    <HistoryResizer {...resize} historyButtonRef={hookState.historyButtonRef} />
                )}
                <ChatViewActivityContext.Provider
                    value={{
                        active: isChatVisible,
                        conversationKey: hookState.chatExportKey,
                        trackScroll: trackScrollRef.current,
                    }}
                >
                    <ChatLayout
                        view={hookState.chatContentView}
                        hidden={!isChatVisible}
                        headerRef={headerRef}
                        footerRef={footerRef}
                        headerClassName={headerClassName}
                        contentClassName={contentClassName}
                        footerClassName={footerClassName}
                        header={
                            isChatVisible && (
                                <Header
                                    {...finalHeaderProps}
                                    handleClose={navigation.context.requestClose}
                                    actionsDisabled={navigation.context.pending}
                                    menuItems={[
                                        ...(finalHeaderProps.menuItems ?? []),
                                        ...screenMenuItems,
                                        ...chatExport.menuItems,
                                    ]}
                                />
                            )
                        }
                        content={<ChatContent {...finalContentProps} />}
                        footer={
                            <>
                                <PromptDraftContext.Provider value={draft}>
                                    <PromptInput key={promptKey} {...finalPromptInputProps} />
                                </PromptDraftContext.Provider>
                                <Disclaimer {...finalDisclaimerProps} />
                            </>
                        }
                    />
                </ChatViewActivityContext.Provider>
                {navigation.selected && (
                    <ChatLayout
                        key={navigation.selected.id}
                        view="screen"
                        headerClassName={headerClassName}
                        contentClassName={contentClassName}
                        footerClassName={footerClassName}
                        header={
                            <div
                                ref={screenHeadingRef}
                                tabIndex={-1}
                                role="region"
                                aria-label={navigation.selected.title}
                                className={b('screen-header')}
                            >
                                <Header
                                    title={navigation.selected.title}
                                    withIcon={false}
                                    baseActions={[...(props.showClose ? [HeaderAction.Close] : [])]}
                                    handleClose={navigation.context.requestClose}
                                    actionsDisabled={navigation.context.pending}
                                    additionalActions={[
                                        <ActionButton
                                            key="back"
                                            tooltipTitle={screenT('screen-back')}
                                            aria-label={screenT('screen-back')}
                                            view="flat"
                                            disabled={navigation.context.pending}
                                            onClick={navigation.context.back}
                                        >
                                            <Icon data={ArrowLeft} size={16} />
                                        </ActionButton>,
                                    ]}
                                    actionsPlacement={{additional: 'left'}}
                                    actionSize={headerProps.actionSize}
                                    actionTooltipTexts={headerProps.actionTooltipTexts}
                                />
                            </div>
                        }
                        content={navigation.selected.render(navigation.context)}
                        footer={navigation.selected.footer?.(navigation.context)}
                    />
                )}
                {isChatVisible && !chatExport.dialogProps.open && exportFeedback}
                {isChatVisible && props.chatExport && chatExport.dialogProps.open && (
                    <ChatExportDialog {...chatExport.dialogProps} feedback={exportFeedback} />
                )}
            </div>
        </MobileProvider>
    );
}
